import logging
import smtplib
from datetime import UTC, datetime
from email.message import EmailMessage
from urllib.parse import unquote

from fastapi import Request

from app.config import get_settings
from app.models import Admin
from app.security import client_ip

log = logging.getLogger(__name__)


def send_login_alert(admin: Admin, request: Request) -> None:
    """Avisa por correo de un inicio de sesión. Si el correo falla, el inicio sigue adelante."""
    settings = get_settings()
    if not (settings.smtp_user and settings.smtp_app_password and settings.login_alert_to):
        log.warning("Aviso de inicio de sesión no enviado: falta configurar el correo")
        return
    city = unquote(request.headers.get("x-vercel-ip-city", "desconocida"))
    message = EmailMessage()
    message["From"] = f"LashDoll <{settings.smtp_user}>"
    message["To"] = settings.login_alert_to
    message["Subject"] = "LashDoll: nuevo inicio de sesión en el panel"
    message.set_content(
        f"Cuenta: {admin.nombre} ({admin.email})\n"
        f"Fecha: {datetime.now(UTC):%d/%m/%Y %H:%M} UTC\n"
        f"Ciudad aproximada: {city}\n"
        f"IP: {client_ip(request)}\n"
        f"Dispositivo: {request.headers.get('user-agent', 'desconocido')}\n\n"
        "Si no lo reconoces, cambia la contraseña de esa cuenta: cierra todas sus sesiones.\n"
    )
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=8) as smtp:
            smtp.starttls()
            smtp.login(settings.smtp_user, settings.smtp_app_password)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        log.exception("No se pudo enviar el aviso de inicio de sesión")
