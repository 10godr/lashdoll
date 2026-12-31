import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.errors import ApiError
from app.models import Admin, Customer, VisitLog


def _lock_customer(db: Session, customer_id: uuid.UUID) -> Customer:
    # El bloqueo de fila impide que dos escaneos simultáneos sumen dos veces.
    customer = db.scalar(
        select(Customer)
        .where(Customer.id == customer_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if customer is None:
        raise ApiError(404, "customer_not_found")
    return customer


def add_visit(
    db: Session, admin: Admin, customer_id: uuid.UUID, metodo: str
) -> tuple[Customer, VisitLog]:
    customer = _lock_customer(db, customer_id)
    now = datetime.now(UTC)
    last = db.scalar(
        select(VisitLog.timestamp)
        .where(VisitLog.customer_id == customer_id, VisitLog.anulada_at.is_(None))
        .order_by(VisitLog.timestamp.desc())
        .limit(1)
    )
    if last is not None:
        wait = last + timedelta(seconds=get_settings().visit_cooldown_seconds) - now
        if wait > timedelta(0):
            raise ApiError(
                409,
                "visit_too_soon",
                nombre=customer.nombre,
                retry_after_seconds=int(wait.total_seconds()) + 1,
            )
    visit = VisitLog(customer_id=customer_id, admin_id=admin.id, metodo=metodo, timestamp=now)
    customer.visitas_actuales += 1
    db.add(visit)
    db.commit()
    return customer, visit


def undo_visit(db: Session, visit_id: int) -> Customer:
    visit = db.get(VisitLog, visit_id)
    if visit is None:
        raise ApiError(404, "visit_not_found")
    customer = _lock_customer(db, visit.customer_id)
    db.refresh(visit)
    if visit.anulada_at is None:
        visit.anulada_at = datetime.now(UTC)
        customer.visitas_actuales = max(0, customer.visitas_actuales - 1)
    db.commit()
    return customer
