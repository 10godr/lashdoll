import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.config import get_settings

log = logging.getLogger(__name__)


def send_to_owner(subject: str, body: str) -> bool:
    """Envía un correo a ADMIN_EMAIL. Devuelve False si no se pudo enviar."""
    settings = get_settings()
    if not (settings.smtp_host and settings.smtp_user and settings.smtp_password):
        # Sin correo configurado, en local se muestra en la consola; en producción, nunca.
        if not settings.cookie_secure:
            print(f"\n--- {subject} ---\n{body}---", flush=True)
            return True
        log.error("Correo no enviado: falta configurar SMTP")
        return False
    if not (settings.mail_from and settings.admin_email):
        log.error("Correo no enviado: faltan MAIL_FROM o ADMIN_EMAIL")
        return False
    message = EmailMessage()
    message["From"] = f"LashDoll <{settings.mail_from}>"
    message["To"] = settings.admin_email
    message["Subject"] = subject
    message.set_content(body)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=8) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(message)
    except (OSError, smtplib.SMTPException):
        log.exception("No se pudo enviar el correo")
        return False
    return True
