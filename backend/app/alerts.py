from datetime import UTC, datetime
from urllib.parse import unquote

from fastapi import Request

from app.mail import send_to_owner
from app.models import Admin
from app.security import client_ip


def describe_request(request: Request) -> str:
    city = unquote(request.headers.get("x-vercel-ip-city", "desconocida"))
    return (
        f"Fecha: {datetime.now(UTC):%d/%m/%Y %H:%M} UTC\n"
        f"Ciudad aproximada: {city}\n"
        f"IP: {client_ip(request)}\n"
        f"Dispositivo: {request.headers.get('user-agent', 'desconocido')}\n"
    )


def send_login_alert(admin: Admin, request: Request) -> None:
    """Avisa de un inicio de sesión. Si el correo falla, el inicio sigue adelante."""
    send_to_owner(
        "LashDoll: nuevo inicio de sesión en el panel",
        f"Cuenta: {admin.nombre} ({admin.email})\n{describe_request(request)}\n"
        "Si no lo reconoces, cambia la contraseña de esa cuenta desde la pantalla de entrada "
        "del panel: cierra todas sus sesiones.\n",
    )
