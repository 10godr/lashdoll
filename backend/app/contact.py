import re

from app.errors import ApiError

EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]{2,}")


def parse_contact(raw: str) -> tuple[str | None, str | None]:
    """Devuelve (telefono, email) normalizados. Un número sin prefijo se toma como de EE. UU."""
    value = raw.strip()
    if "@" in value:
        if len(value) <= 254 and EMAIL.fullmatch(value):
            return None, value.lower()
        raise ApiError(422, "invalid_contact")
    if re.search(r"[^\d\s().+-]", value):
        raise ApiError(422, "invalid_contact")
    digits = re.sub(r"\D", "", value)
    if value.startswith("+"):
        if 8 <= len(digits) <= 15:
            return f"+{digits}", None
    elif len(digits) == 10:
        return f"+1{digits}", None
    elif len(digits) == 11 and digits.startswith("1"):
        return f"+{digits}", None
    raise ApiError(422, "invalid_contact")
