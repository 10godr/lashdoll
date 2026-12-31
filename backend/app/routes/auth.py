from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.alerts import send_login_alert
from app.errors import ApiError
from app.models import Admin
from app.security import (
    DUMMY_HASH,
    SESSION_COOKIE,
    CurrentAdmin,
    Db,
    limit_attempts,
    passwords,
    start_session,
)

router = APIRouter(prefix="/api/auth")


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=200)


class AdminOut(BaseModel):
    nombre: str
    email: str


@router.post("/login")
def login(data: LoginIn, request: Request, response: Response, db: Db) -> AdminOut:
    limit_attempts(db, request, "login", limit=10, minutes=15)
    admin = db.scalar(select(Admin).where(Admin.email == data.email.strip().lower()))
    valid = passwords.verify(data.password, admin.password_hash if admin else DUMMY_HASH)
    if admin is None or not valid:
        raise ApiError(401, "invalid_credentials")
    start_session(response, admin)
    send_login_alert(admin, request)
    return AdminOut(nombre=admin.nombre, email=admin.email)


@router.get("/me")
def me(admin: CurrentAdmin, response: Response) -> AdminOut:
    # Cada visita al panel renueva la sesión, así no caduca mientras se use.
    start_session(response, admin)
    return AdminOut(nombre=admin.nombre, email=admin.email)


@router.post("/logout", status_code=204)
def logout(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, path="/")
