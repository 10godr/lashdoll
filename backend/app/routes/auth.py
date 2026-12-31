import uuid
from typing import Annotated

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import select

from app.alerts import send_login_alert
from app.contact import parse_contact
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
from app.signup import confirm_code, request_code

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


class SignupIn(BaseModel):
    nombre: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    email: str = Field(max_length=254)
    password: str = Field(min_length=10, max_length=200)


class SignupOut(BaseModel):
    signup_id: uuid.UUID


class ConfirmIn(SignupOut):
    code: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\d{6}$")]


@router.post("/signup", status_code=202)
def signup(data: SignupIn, request: Request, db: Db) -> SignupOut:
    """Crea una cuenta, o cambia la contraseña si el correo ya la tiene."""
    _, email = parse_contact(data.email)
    if email is None:
        raise ApiError(422, "invalid_email")
    limit_attempts(db, request, "signup", limit=5, minutes=15)
    # Tope general, para que nadie llene de correos la bandeja del responsable.
    limit_attempts(db, None, "signup", limit=15, minutes=60)
    return SignupOut(signup_id=request_code(db, request, data.nombre, email, data.password))


@router.post("/signup/confirm")
def confirm_signup(data: ConfirmIn, response: Response, db: Db) -> AdminOut:
    admin = confirm_code(db, data.signup_id, data.code)
    start_session(response, admin)
    return AdminOut(nombre=admin.nombre, email=admin.email)


@router.get("/me")
def me(admin: CurrentAdmin, response: Response) -> AdminOut:
    # Cada visita al panel renueva la sesión, así no caduca mientras se use.
    start_session(response, admin)
    return AdminOut(nombre=admin.nombre, email=admin.email)


@router.post("/logout", status_code=204)
def logout(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, path="/")
