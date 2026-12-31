"""Rutas del panel. Todas exigen la sesión de un administrador."""

import uuid
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select

from app.customers import CustomerIn, create_customer, search_customers
from app.errors import ApiError
from app.models import Customer, PaymentMethod, VisitLog
from app.security import CurrentAdmin, Db, require_admin
from app.visits import add_visit, undo_visit

router = APIRouter(prefix="/api", dependencies=[Depends(require_admin)])

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]


class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    nombre: str
    telefono: str | None
    email: str | None
    visitas_actuales: int
    created_at: datetime


class VisitIn(BaseModel):
    customer_id: uuid.UUID
    metodo: Literal["qr_scan", "manual"]


class VisitResult(BaseModel):
    visit_id: int
    customer: CustomerOut


class VisitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    metodo: str
    timestamp: datetime
    anulada_at: datetime | None


class PaymentMethodIn(BaseModel):
    nombre: Text
    tipo: Literal["cash_app", "venmo", "paypal", "zelle", "stripe", "other"]
    valor_o_url: Text
    orden: int = Field(default=0, ge=0, le=1000)
    activo: bool = True


class PaymentMethodOut(PaymentMethodIn):
    model_config = ConfigDict(from_attributes=True)

    id: int


def clean_value(data: PaymentMethodIn) -> str:
    value = data.valor_o_url
    is_link = value.lower().startswith("https://")
    # Solo https: un enlace javascript: o http: acabaría en la página pública.
    if not is_link and (data.tipo == "stripe" or ":" in value):
        raise ApiError(422, "invalid_payment_link")
    if data.tipo == "cash_app" and not is_link:
        return "$" + value.lstrip("$")
    return value


@router.post("/visits", status_code=201)
def create_visit(data: VisitIn, admin: CurrentAdmin, db: Db) -> VisitResult:
    customer, visit = add_visit(db, admin, data.customer_id, data.metodo)
    return VisitResult(visit_id=visit.id, customer=CustomerOut.model_validate(customer))


@router.post("/visits/{visit_id}/undo", response_model=CustomerOut)
def undo(visit_id: int, db: Db):
    return undo_visit(db, visit_id)


@router.get("/admin/customers", response_model=list[CustomerOut])
def list_customers(db: Db, q: str = ""):
    return search_customers(db, q)


@router.post("/admin/customers", status_code=201, response_model=CustomerOut)
def add_customer(data: CustomerIn, db: Db):
    return create_customer(db, data)


@router.get("/admin/customers/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: uuid.UUID, db: Db):
    customer = db.get(Customer, customer_id)
    if customer is None:
        raise ApiError(404, "customer_not_found")
    return customer


@router.get("/admin/customers/{customer_id}/visits", response_model=list[VisitOut])
def customer_visits(customer_id: uuid.UUID, db: Db):
    if db.get(Customer, customer_id) is None:
        raise ApiError(404, "customer_not_found")
    return db.scalars(
        select(VisitLog)
        .where(VisitLog.customer_id == customer_id)
        .order_by(VisitLog.timestamp.desc())
        .limit(200)
    )


@router.get("/admin/payment-methods", response_model=list[PaymentMethodOut])
def list_payment_methods(db: Db):
    return db.scalars(select(PaymentMethod).order_by(PaymentMethod.orden, PaymentMethod.id))


@router.post("/admin/payment-methods", status_code=201, response_model=PaymentMethodOut)
def add_payment_method(data: PaymentMethodIn, db: Db):
    method = PaymentMethod(**data.model_dump() | {"valor_o_url": clean_value(data)})
    db.add(method)
    db.commit()
    return method


@router.put("/admin/payment-methods/{method_id}", response_model=PaymentMethodOut)
def edit_payment_method(method_id: int, data: PaymentMethodIn, db: Db):
    method = db.get(PaymentMethod, method_id)
    if method is None:
        raise ApiError(404, "payment_method_not_found")
    for field, value in (data.model_dump() | {"valor_o_url": clean_value(data)}).items():
        setattr(method, field, value)
    db.commit()
    return method
