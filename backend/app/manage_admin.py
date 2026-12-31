"""Cuentas del panel: python -m app.manage_admin correo@ejemplo.com "Nombre"

Crea la cuenta o, si ya existe, le cambia la contraseña y cierra todas sus sesiones.
"""

import sys
from getpass import getpass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_engine
from app.models import Admin
from app.security import passwords

MIN_LENGTH = 10


def save_admin(db: Session, email: str, nombre: str, password: str) -> bool:
    """Devuelve True si la cuenta es nueva."""
    if len(password) < MIN_LENGTH:
        raise ValueError(f"La contraseña necesita al menos {MIN_LENGTH} caracteres")
    email = email.strip().lower()
    admin = db.scalar(select(Admin).where(Admin.email == email))
    created = admin is None
    if admin is None:
        db.add(Admin(email=email, nombre=nombre, password_hash=passwords.hash(password)))
    else:
        admin.nombre = nombre
        admin.password_hash = passwords.hash(password)
        admin.token_version += 1
    db.commit()
    return created


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    first = getpass("Contraseña: ")
    if first != getpass("Repítela: "):
        sys.exit("No coinciden")
    with Session(get_engine()) as session:
        try:
            created = save_admin(session, sys.argv[1], sys.argv[2], first)
        except ValueError as error:
            sys.exit(str(error))
    print("Cuenta creada" if created else "Contraseña cambiada y sesiones cerradas")
