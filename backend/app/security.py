import hashlib
import hmac
from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Cookie, Depends, Request, Response
from pwdlib import PasswordHash
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.errors import ApiError
from app.models import Admin, Attempt

SESSION_COOKIE = "ld_admin"
passwords = PasswordHash.recommended()
# Se compara también cuando el correo no existe, para que ambos casos tarden lo mismo.
DUMMY_HASH = passwords.hash("lashdoll")

Db = Annotated[Session, Depends(get_db)]


def server_secret() -> str:
    secret = get_settings().jwt_secret
    if not secret or len(secret) < 32:
        raise RuntimeError("JWT_SECRET no está definida o es demasiado corta")
    return secret


def set_cookie(response: Response, name: str, value: str) -> None:
    settings = get_settings()
    response.set_cookie(
        name,
        value,
        max_age=settings.session_days * 86400,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


def start_session(response: Response, admin: Admin) -> None:
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": str(admin.id),
            "ver": admin.token_version,
            "iat": now,
            "exp": now + timedelta(days=get_settings().session_days),
        },
        server_secret(),
        algorithm="HS256",
    )
    set_cookie(response, SESSION_COOKIE, token)


def require_admin(db: Db, ld_admin: Annotated[str | None, Cookie()] = None) -> Admin:
    try:
        claims = jwt.decode(
            ld_admin or "",
            server_secret(),
            algorithms=["HS256"],
            options={"require": ["exp", "sub"]},
        )
        admin = db.get(Admin, int(claims["sub"]))
    except (jwt.InvalidTokenError, ValueError):
        admin = None
    if admin is None or claims.get("ver") != admin.token_version:
        raise ApiError(401, "not_authenticated")
    return admin


CurrentAdmin = Annotated[Admin, Depends(require_admin)]


def client_ip(request: Request) -> str:
    # Vercel fija x-real-ip con la IP real del visitante.
    return request.headers.get("x-real-ip") or (request.client.host if request.client else "?")


def limit_attempts(
    db: Session, request: Request | None, action: str, limit: int, minutes: int
) -> None:
    """Registra un intento y corta con 429 al pasar de `limit` en la ventana.

    Cuenta por IP; sin `request`, cuenta los de todo el mundo juntos.
    """
    who = client_ip(request) if request else "*"
    clave = hmac.new(
        server_secret().encode(), f"{action}:{who}".encode(), hashlib.sha256
    ).hexdigest()
    now = datetime.now(UTC)
    db.execute(delete(Attempt).where(Attempt.created_at < now - timedelta(days=1)))
    recent = db.scalar(
        select(func.count())
        .select_from(Attempt)
        .where(Attempt.clave == clave, Attempt.created_at > now - timedelta(minutes=minutes))
    )
    if recent >= limit:
        raise ApiError(429, "too_many_attempts")
    db.add(Attempt(clave=clave))
    db.commit()
