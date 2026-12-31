# LashDoll

Tarjeta de visitas y cobro rápido para el negocio de Karla.

- `frontend/`: React + TypeScript + Tailwind (Vite)
- `public/`: archivos estáticos (logo, iconos)
- `backend/`: FastAPI + PostgreSQL (Supabase)
- `api/index.py`: entrada del backend en Vercel

## Los 3 códigos QR

| QR | Abre | Quién lo escanea | Para qué |
|---|---|---|---|
| Mostrador (impreso) | `/` | El cliente | Registrarse y obtener su tarjeta |
| Personal del cliente | `/c/:uuid` | Karla, desde `/admin` | Sumar una visita |
| Cobro | `/pagar` | El cliente | Ver los métodos de pago |

Escanear el QR personal con una cámara normal solo abre la tarjeta. Sumar visitas exige la sesión de Karla.

## Desarrollo local (PowerShell)

Backend, en http://localhost:8000:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\python -m pip install -r ..\requirements-dev.txt
Copy-Item .env.example .env   # y completar los valores
.venv\Scripts\python -m alembic upgrade head
.venv\Scripts\python -m uvicorn app.main:app --reload
```

Frontend, en http://localhost:5173 (reenvía `/api` al backend):

```powershell
cd frontend
npm ci
npm run dev
```

## Cuentas del panel

Crea una cuenta o cambia su contraseña. Cambiarla cierra todas sus sesiones, útil si se pierde un teléfono:

```powershell
cd backend
.venv\Scripts\python -m app.manage_admin correo@ejemplo.com "Nombre"
```

## Comprobaciones

Los tests de la API necesitan `TEST_DATABASE_URL`: una base desechable, porque la vacían en cada prueba.

```powershell
cd backend; .venv\Scripts\python -m pytest; .venv\Scripts\python -m ruff check .
cd frontend; npm run lint; npm run build
```
