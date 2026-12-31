import re
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, text, update

from app.config import Settings
from app.contact import parse_contact
from app.errors import ApiError
from app.main import app
from app.manage_admin import save_admin
from app.models import AdminSignup, Customer, VisitLog
from tests.conftest import PASSWORD


def register(client, contacto="(305) 555-0101", nombre="Ana Pérez"):
    return client.post("/api/customers", json={"nombre": nombre, "contacto": contacto})


def visit(client, customer_id, metodo="qr_scan"):
    return client.post("/api/visits", json={"customer_id": customer_id, "metodo": metodo})


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("(305) 555-0101", ("+13055550101", None)),
        ("1 305 555 0101", ("+13055550101", None)),
        ("+1 809 555 0101", ("+18095550101", None)),
        (" Ana@Mail.com ", (None, "ana@mail.com")),
    ],
)
def test_contact(raw, expected):
    assert parse_contact(raw) == expected


@pytest.mark.parametrize("raw", ["", "123", "ana@", "ana", "305555010a"])
def test_invalid_contact(raw):
    with pytest.raises(ApiError):
        parse_contact(raw)


def test_register_and_card(client):
    response = register(client)
    assert response.status_code == 201
    card_id = response.json()["id"]
    assert client.get(f"/api/cards/{card_id}").json() == {
        "id": card_id,
        "nombre": "Ana",
        "visitas": 0,
    }
    assert client.get("/api/cards/me").json() == {"id": card_id}


def test_duplicate_does_not_reveal_card(client):
    register(client)
    response = register(client, "305-555-0101", "Otra")
    assert response.status_code == 409
    assert response.json() == {"code": "already_registered"}


def test_register_limit(client):
    codes = [register(client, f"305555{n:04}").status_code for n in range(21)]
    assert codes == [201] * 20 + [429]


def test_unknown_card(client):
    assert client.get(f"/api/cards/{uuid.uuid4()}").status_code == 404
    assert client.get("/api/cards/me").status_code == 404


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/api/visits"),
        ("post", "/api/visits/1/undo"),
        ("get", "/api/admin/customers"),
        ("post", "/api/admin/customers"),
        ("get", f"/api/admin/customers/{uuid.uuid4()}"),
        ("get", f"/api/admin/customers/{uuid.uuid4()}/visits"),
        ("get", "/api/admin/payment-methods"),
        ("post", "/api/admin/payment-methods"),
        ("put", "/api/admin/payment-methods/1"),
        ("get", "/api/auth/me"),
    ],
)
def test_admin_routes_need_session(client, method, path):
    assert client.request(method, path).status_code == 401
    client.cookies.set("ld_admin", "falso")
    assert client.request(method, path).status_code == 401


def test_customer_cannot_add_visit(client, db):
    card_id = register(client).json()["id"]
    assert visit(client, card_id).status_code == 401
    assert db.scalar(select(Customer.visitas_actuales)) == 0


def test_visit_cooldown_and_undo(admin, db):
    card_id = register(admin).json()["id"]
    first = visit(admin, card_id)
    assert first.status_code == 201
    assert first.json()["customer"]["visitas_actuales"] == 1

    repeated = visit(admin, card_id, "manual")
    assert repeated.status_code == 409
    assert repeated.json()["code"] == "visit_too_soon"
    assert 590 < repeated.json()["retry_after_seconds"] <= 600

    undo = f"/api/visits/{first.json()['visit_id']}/undo"
    assert admin.post(undo).json()["visitas_actuales"] == 0
    assert admin.post(undo).json()["visitas_actuales"] == 0
    assert visit(admin, card_id, "manual").status_code == 201

    db.execute(update(VisitLog).values(timestamp=VisitLog.timestamp - timedelta(minutes=10)))
    db.commit()
    assert visit(admin, card_id).json()["customer"]["visitas_actuales"] == 2
    assert admin.get(f"/api/admin/customers/{card_id}").json()["visitas_actuales"] == 2
    history = admin.get(f"/api/admin/customers/{card_id}/visits").json()
    assert [v["metodo"] for v in history] == ["qr_scan", "manual", "qr_scan"]
    assert history[2]["anulada_at"] is not None


def test_simultaneous_scans_count_once(admin):
    card_id = register(admin).json()["id"]
    with ThreadPoolExecutor(5) as pool:
        codes = list(pool.map(lambda _: visit(admin, card_id).status_code, range(5)))
    assert sorted(codes) == [201, 409, 409, 409, 409]


def test_search(admin):
    register(admin)
    register(admin, "bea@mail.com", "Bea 100%")
    for query, expected in [("ana", 1), ("555-01", 1), ("bea@", 1), ("%", 1), ("", 2), ("zz", 0)]:
        found = admin.get("/api/admin/customers", params={"q": query}).json()
        assert len(found) == expected, query


def test_admin_opening_card_is_not_remembered(admin, client):
    card_id = register(client).json()["id"]
    admin.get(f"/api/cards/{card_id}")
    assert admin.get("/api/cards/me").status_code == 404


def test_login_errors_and_limit(client):
    bad = {"email": "karla@example.com", "password": "mal"}
    codes = [client.post("/api/auth/login", json=bad).status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


def test_password_change_closes_sessions(admin, db):
    assert admin.get("/api/auth/me").json()["nombre"] == "Karla"
    save_admin(db, "karla@example.com", "Karla", PASSWORD + "2")
    assert admin.get("/api/auth/me").status_code == 401


def test_logout(admin):
    assert admin.post("/api/auth/logout").status_code == 204
    assert admin.get("/api/auth/me").status_code == 401


def test_payment_methods(admin, client):
    base = {"nombre": "Cash App", "tipo": "cash_app", "valor_o_url": "karla"}
    created = admin.post("/api/admin/payment-methods", json=base).json()
    assert created["valor_o_url"] == "$karla"
    assert client.get("/api/payment-methods").json() == [
        {"id": created["id"], **base, "valor_o_url": "$karla"}
    ]
    path = f"/api/admin/payment-methods/{created['id']}"
    assert admin.put(path, json=base | {"activo": False}).status_code == 200
    assert client.get("/api/payment-methods").json() == []
    for tipo, value in [("stripe", "karla"), ("other", "javascript:alert(1)")]:
        bad = base | {"tipo": tipo, "valor_o_url": value}
        assert admin.post("/api/admin/payment-methods", json=bad).status_code == 422


def test_rls_enabled_on_every_table(db):
    open_tables = db.scalars(
        text(
            "SELECT relname FROM pg_class WHERE relkind = 'r' AND NOT relrowsecurity "
            "AND relnamespace = 'public'::regnamespace"
        )
    ).all()
    assert open_tables == []


@pytest.fixture
def inbox(monkeypatch):
    sent = []
    monkeypatch.setattr("app.signup.send_to_owner", lambda *mail: sent.append(mail) or True)
    return sent


def sign_up(client, email="nueva@example.com", password="otra-clave-larga"):
    data = {"nombre": "Nueva", "email": email, "password": password}
    return client.post("/api/auth/signup", json=data)


def confirm(client, signup_id, code):
    body = {"signup_id": signup_id, "code": code}
    return client.post("/api/auth/signup/confirm", json=body)


def code_in(mail):
    return re.search(r"Código: (\d{6})", mail[1])[1]


def test_signup_needs_the_emailed_code(client, inbox):
    signup_id = sign_up(client).json()["signup_id"]
    code = code_in(inbox[0])
    login = {"email": "nueva@example.com", "password": "otra-clave-larga"}
    assert client.post("/api/auth/login", json=login).status_code == 401
    wrong = "000000" if code != "000000" else "111111"
    assert confirm(client, signup_id, wrong).json()["code"] == "wrong_code"
    assert client.get("/api/auth/me").status_code == 401
    assert confirm(client, signup_id, code).status_code == 200
    assert client.get("/api/auth/me").json()["email"] == "nueva@example.com"
    assert confirm(client, signup_id, code).status_code == 410
    assert client.post("/api/auth/login", json=login).status_code == 200


def test_signup_code_dies_after_five_wrong_tries(client, inbox):
    signup_id = sign_up(client).json()["signup_id"]
    code = code_in(inbox[0])
    wrong = "000000" if code != "000000" else "111111"
    assert [confirm(client, signup_id, wrong).status_code for _ in range(5)] == [422] * 5
    assert confirm(client, signup_id, code).status_code == 410


def test_signup_code_expires(client, inbox, db):
    signup_id = sign_up(client).json()["signup_id"]
    db.execute(update(AdminSignup).values(expires_at=AdminSignup.expires_at - timedelta(hours=1)))
    db.commit()
    assert confirm(client, signup_id, code_in(inbox[0])).status_code == 410


def test_signup_resets_password_and_closes_sessions(admin, inbox):
    other = TestClient(app)
    signup_id = sign_up(other, "KARLA@example.com").json()["signup_id"]
    assert admin.get("/api/auth/me").status_code == 200
    assert confirm(other, signup_id, code_in(inbox[0])).status_code == 200
    assert admin.get("/api/auth/me").status_code == 401


def test_signup_limit_and_validation(client, inbox, monkeypatch):
    assert sign_up(client, password="corta").status_code == 422
    assert sign_up(client, email="3055550101").json()["code"] == "invalid_email"
    assert [sign_up(client).status_code for _ in range(6)] == [202] * 5 + [429]


def test_signup_reports_mail_failure(client, db, monkeypatch):
    monkeypatch.setattr("app.signup.send_to_owner", lambda *_: False)
    assert sign_up(client).json()["code"] == "email_failed"
    assert db.scalar(select(AdminSignup.id)) is None


def test_supabase_url_is_accepted_as_copied():
    settings = Settings(database_url="postgresql://u:p@host:6543/postgres", _env_file=None)
    assert settings.database_url == "postgresql+psycopg://u:p@host:6543/postgres"
