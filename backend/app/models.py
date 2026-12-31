import uuid
from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Admin(Base):
    __tablename__ = "admins"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    nombre: Mapped[str]
    # Subirlo invalida todas las sesiones abiertas de la cuenta.
    token_version: Mapped[int] = mapped_column(server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class AdminSignup(Base):
    """Alta de administrador pendiente de confirmar con el código del correo."""

    __tablename__ = "admin_signups"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True)
    nombre: Mapped[str]
    email: Mapped[str]
    password_hash: Mapped[str]
    code_hash: Mapped[str]
    tries: Mapped[int] = mapped_column(server_default=text("0"))
    expires_at: Mapped[datetime]


class Customer(Base):
    __tablename__ = "customers"
    __table_args__ = (
        CheckConstraint("telefono IS NOT NULL OR email IS NOT NULL", name="customers_contacto"),
        CheckConstraint("visitas_actuales >= 0", name="customers_visitas"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    nombre: Mapped[str]
    telefono: Mapped[str | None] = mapped_column(unique=True)
    email: Mapped[str | None] = mapped_column(unique=True)
    visitas_actuales: Mapped[int] = mapped_column(server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())


class VisitLog(Base):
    __tablename__ = "visits_log"
    __table_args__ = (
        CheckConstraint("metodo IN ('qr_scan', 'manual')", name="visits_log_metodo"),
        Index("visits_log_customer_timestamp", "customer_id", "timestamp"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("customers.id"))
    admin_id: Mapped[int] = mapped_column(ForeignKey("admins.id"))
    metodo: Mapped[str]
    timestamp: Mapped[datetime] = mapped_column(server_default=func.now())
    # Deshacer no borra la fila: queda registrada como anulada.
    anulada_at: Mapped[datetime | None]


class PaymentMethod(Base):
    __tablename__ = "payment_methods"
    __table_args__ = (
        CheckConstraint(
            "tipo IN ('cash_app', 'venmo', 'paypal', 'zelle', 'stripe', 'other')",
            name="payment_methods_tipo",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str]
    tipo: Mapped[str]
    valor_o_url: Mapped[str]
    orden: Mapped[int] = mapped_column(server_default=text("0"))
    activo: Mapped[bool] = mapped_column(server_default=text("true"))


class Attempt(Base):
    """Intentos recientes por IP (cifrada), para frenar abusos en registro e inicio de sesión."""

    __tablename__ = "attempts"
    __table_args__ = (Index("attempts_clave_created", "clave", "created_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    clave: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
