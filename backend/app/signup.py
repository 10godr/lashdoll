"""Alta de administradores con un código que llega al correo del responsable."""

import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import Request
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.alerts import describe_request
from app.errors import ApiError
from app.mail import send_to_owner
from app.models import Admin, AdminSignup
from app.security import passwords, server_secret

CODE_MINUTES = 15
MAX_TRIES = 5


def _hash_code(signup_id: uuid.UUID, code: str) -> str:
    return hmac.new(
        server_secret().encode(), f"{signup_id}:{code}".encode(), hashlib.sha256
    ).hexdigest()


def request_code(
    db: Session, request: Request, nombre: str, email: str, password: str
) -> uuid.UUID:
    now = datetime.now(UTC)
    code = f"{secrets.randbelow(1_000_000):06}"
    signup_id = uuid.uuid4()
    exists = db.scalar(select(Admin.id).where(Admin.email == email)) is not None
    db.execute(delete(AdminSignup).where(AdminSignup.expires_at < now))
    db.add(
        AdminSignup(
            id=signup_id,
            nombre=nombre,
            email=email,
            password_hash=passwords.hash(password),
            code_hash=_hash_code(signup_id, code),
            expires_at=now + timedelta(minutes=CODE_MINUTES),
        )
    )
    action = "cambiar la contraseña de una cuenta" if exists else "crear una cuenta"
    sent = send_to_owner(
        f"LashDoll: código para {action}",
        f"Código: {code}\n\n"
        f"Alguien quiere {action} de administrador:\n"
        f"Nombre: {nombre}\nCorreo: {email}\n{describe_request(request)}\n"
        f"Caduca en {CODE_MINUTES} minutos. Compártelo solo si sabes quién lo pide: "
        "da acceso completo al panel.\n",
    )
    if not sent:
        db.rollback()
        raise ApiError(503, "email_failed")
    db.commit()
    return signup_id


def confirm_code(db: Session, signup_id: uuid.UUID, code: str) -> Admin:
    # Con la fila bloqueada, varios intentos a la vez no saltan el máximo.
    signup = db.scalar(select(AdminSignup).where(AdminSignup.id == signup_id).with_for_update())
    if signup is None or signup.expires_at < datetime.now(UTC) or signup.tries >= MAX_TRIES:
        raise ApiError(410, "code_expired")
    if not hmac.compare_digest(signup.code_hash, _hash_code(signup_id, code)):
        signup.tries += 1
        db.commit()
        raise ApiError(422, "wrong_code")
    admin = db.scalar(select(Admin).where(Admin.email == signup.email).with_for_update())
    if admin is None:
        admin = Admin(email=signup.email, token_version=0)
        db.add(admin)
    else:
        admin.token_version += 1
    admin.nombre = signup.nombre
    admin.password_hash = signup.password_hash
    db.delete(signup)
    db.commit()
    return admin
