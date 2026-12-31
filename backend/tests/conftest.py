from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_engine
from app.main import app
from app.manage_admin import save_admin

PASSWORD = "clave-de-prueba"


@pytest.fixture(scope="session")
def engine():
    """Solo usa TEST_DATABASE_URL, que se vacía en cada test."""
    settings = get_settings()
    if not settings.test_database_url:
        pytest.skip("TEST_DATABASE_URL no definida")
    settings.database_url = settings.database_url_direct = settings.test_database_url
    settings.jwt_secret = "x" * 40
    settings.cookie_secure = False
    settings.smtp_host = None
    command.upgrade(Config(Path(__file__).parent.parent / "alembic.ini"), "head")
    get_engine.cache_clear()
    return get_engine()


@pytest.fixture
def db(engine):
    with Session(engine) as session:
        session.execute(
            text(
                "TRUNCATE admins, customers, visits_log, payment_methods, attempts, admin_signups "
                "RESTART IDENTITY CASCADE"
            )
        )
        session.commit()
        save_admin(session, "karla@example.com", "Karla", PASSWORD)
        yield session


@pytest.fixture
def client(db):
    return TestClient(app)


@pytest.fixture
def admin(db):
    client = TestClient(app)
    response = client.post(
        "/api/auth/login", json={"email": "Karla@example.com", "password": PASSWORD}
    )
    assert response.status_code == 200
    return client
