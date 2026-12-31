class ApiError(Exception):
    """Error con un código estable; el frontend lo traduce."""

    def __init__(self, status: int, code: str, **extra: object) -> None:
        super().__init__(code)
        self.status = status
        self.code = code
        self.extra = extra
