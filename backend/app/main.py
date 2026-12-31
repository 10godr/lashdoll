from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.errors import ApiError
from app.routes import admin, auth, public

app = FastAPI(title="LashDoll API", docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(public.router)
app.include_router(auth.router)
app.include_router(admin.router)


@app.exception_handler(ApiError)
def api_error(_: Request, error: ApiError) -> JSONResponse:
    return JSONResponse({"code": error.code, **error.extra}, status_code=error.status)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
