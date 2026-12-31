"""Lo que puede usar cualquiera. Nada de aquí suma visitas."""

import uuid
from typing import Annotated

from fastapi import APIRouter, Cookie, Request, Response
from pydantic import BaseModel
from sqlalchemy import select

from app.customers import CustomerIn, create_customer
from app.errors import ApiError
from app.models import Customer, PaymentMethod
from app.security import SESSION_COOKIE, Db, limit_attempts, set_cookie

CARD_COOKIE = "ld_card"
router = APIRouter(prefix="/api")


class CardId(BaseModel):
    id: uuid.UUID


class CardOut(CardId):
    # Solo el primer nombre: la tarjeta la ve cualquiera que tenga el enlace.
    nombre: str
    visitas: int


class PublicPaymentMethod(BaseModel):
    id: int
    nombre: str
    tipo: str
    valor_o_url: str


@router.post("/customers", status_code=201)
def register(data: CustomerIn, request: Request, response: Response, db: Db) -> CardId:
    # Margen amplio: en el local varias clientas comparten la misma red.
    limit_attempts(db, request, "register", limit=20, minutes=10)
    customer = create_customer(db, data)
    set_cookie(response, CARD_COOKIE, str(customer.id))
    return CardId(id=customer.id)


@router.get("/cards/me")
def my_card(db: Db, ld_card: Annotated[str | None, Cookie()] = None) -> CardId:
    """La tarjeta que recuerda este teléfono, para no registrarse dos veces."""
    try:
        customer = db.get(Customer, uuid.UUID(ld_card or ""))
    except ValueError:
        customer = None
    if customer is None:
        raise ApiError(404, "customer_not_found")
    return CardId(id=customer.id)


@router.get("/cards/{customer_id}")
def card(customer_id: uuid.UUID, request: Request, response: Response, db: Db) -> CardOut:
    customer = db.get(Customer, customer_id)
    if customer is None:
        raise ApiError(404, "customer_not_found")
    # Karla abre tarjetas ajenas desde el panel: su teléfono no debe recordarlas.
    if SESSION_COOKIE not in request.cookies:
        set_cookie(response, CARD_COOKIE, str(customer.id))
    return CardOut(
        id=customer.id,
        nombre=customer.nombre.split()[0],
        visitas=customer.visitas_actuales,
    )


@router.get("/payment-methods", response_model=list[PublicPaymentMethod])
def active_payment_methods(db: Db):
    return db.scalars(
        select(PaymentMethod)
        .where(PaymentMethod.activo)
        .order_by(PaymentMethod.orden, PaymentMethod.id)
    )
