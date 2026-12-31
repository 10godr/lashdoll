import uuid
from typing import Annotated

from pydantic import BaseModel, StringConstraints
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.contact import parse_contact
from app.errors import ApiError
from app.models import Customer


class CustomerIn(BaseModel):
    nombre: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    contacto: Annotated[str, StringConstraints(max_length=254)]


def create_customer(db: Session, data: CustomerIn) -> Customer:
    telefono, email = parse_contact(data.contacto)
    customer = Customer(id=uuid.uuid4(), nombre=data.nombre, telefono=telefono, email=email)
    db.add(customer)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ApiError(409, "already_registered") from error
    return customer


def search_customers(db: Session, query: str, limit: int = 50) -> list[Customer]:
    statement = select(Customer).order_by(Customer.updated_at.desc()).limit(limit)
    text = query.strip()
    if text:
        filters = [
            Customer.nombre.icontains(text, autoescape=True),
            Customer.email.icontains(text, autoescape=True),
        ]
        digits = "".join(c for c in text if c.isdigit())
        if digits:
            filters.append(Customer.telefono.contains(digits))
        statement = statement.where(or_(*filters))
    return list(db.scalars(statement))
