# Fintech Core App

Aplicación fintech full stack construida con **Clean Architecture**:

| Capa | Tecnología |
|------|-----------|
| Backend (`backend/`) | Node.js 24, TypeScript, Express 5, Prisma 7 (adapter `pg`), JWT + bcrypt, Zod |
| Base de datos | PostgreSQL 18 |
| Frontend (`frontend/`) | React 19, Vite, React Router 7, TypeScript |
| Infra | Docker multi-stage (pnpm), Nginx, Docker Compose |

Funciones: registro de usuarios, inicio de sesión (JWT), crear cuentas, depósitos, retiros, transferencias entre cuentas (por número de cuenta), historial de movimientos, congelar/descongelar cuentas.

```
backend/   API (src/domain, src/use-cases, src/infrastructure, src/presentation) + prisma/ + Dockerfile
frontend/  SPA React + nginx.conf + Dockerfile
docker-compose.yml   PostgreSQL 18 + backend + frontend (con healthchecks y volumen persistente)
scripts/smoke-test.sh   prueba del flujo registro -> login -> transacciones contra la API
```

## Ejecutar con Docker Compose

Requisitos: Docker con Compose v2.

```bash
cp .env.example .env        # opcional: todo tiene valores por defecto. Cambia JWT_SECRET y la contraseña si lo vas a exponer
docker compose up --build
```

- Frontend: http://localhost:8080
- API: http://localhost:3000 — health check: http://localhost:3000/health
- PostgreSQL (solo desde tu máquina): `localhost:5433`

Qué pasa al levantar:
1. `postgres` arranca y queda *healthy* (`pg_isready`). Los datos viven en el volumen `postgres_data` (sobreviven a `docker compose down`; para borrarlos usa `down -v`).
2. `backend` espera a Postgres sano, ejecuta **`prisma migrate deploy`** (entrypoint) y arranca la API.
3. `frontend` espera al backend sano y sirve la SPA con Nginx (las rutas de React Router caen a `index.html`).

Prueba rápida de la API: `./scripts/smoke-test.sh`

> `VITE_API_URL` (URL del backend **como la ve el navegador**) se incrusta en el JS durante el *build* del frontend. Si la cambias, reconstruye: `docker compose up --build`.

## Desarrollo local (sin Docker para la app)

```bash
# 1) Base de datos
docker compose up -d postgres
# 2) Backend
cd backend && cp .env.example .env
pnpm install
pnpm exec prisma migrate deploy && pnpm exec prisma generate
pnpm dev                       # http://localhost:3000
# 3) Frontend
cd ../frontend && cp .env.example .env
pnpm install && pnpm dev       # http://localhost:5173
```

## API

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/health` | no | Estado de la API y la BD (200/503) |
| POST | `/api/auth/register` | no | `{name, email, password}` |
| POST | `/api/auth/login` | no | `{email, password}` → `{token, user}` |
| GET/POST | `/api/accounts` | Bearer | Listar mis cuentas / crear (`{initialBalance?}`) |
| GET | `/api/accounts/:id` | Bearer | Saldo de una cuenta propia |
| GET | `/api/accounts/:id/transactions` | Bearer | Movimientos |
| POST | `/api/accounts/:id/freeze` · `/unfreeze` | Bearer | Congelar / descongelar |
| POST | `/api/transactions/deposit` | Bearer | `{accountId, amount}` |
| POST | `/api/transactions/withdraw` | Bearer | `{accountId, amount}` |
| POST | `/api/transactions/transfer` | Bearer | `{sourceAccountId, destinationAccountNumber \| destinationAccountId, amount}` |

## Despliegue en la nube (Neon + Render + Vercel)

Opción usada para la entrega: **Neon** (PostgreSQL 17) + **Render** (backend con Docker, plan free) + **Vercel** (frontend). El archivo `render.yaml` es el Blueprint del backend.

1. **Base de datos (Neon):** proyecto `fintech-core-app` en `aws-us-east-1`.
   - `DATABASE_URL`: cadena **agrupada** (el host lleva `-pooler`). La usa la API en runtime (`@prisma/adapter-pg` + `node-pg`).
   - `DIRECT_URL`: cadena **directa** (sin `-pooler`). La usa `prisma migrate deploy` (el entrypoint del contenedor y `prisma.config.ts` la prefieren si existe).
   - Ambas deben incluir `sslmode=require`.
2. **Backend (Render):** Web Service Docker, **Root Directory** `backend`, health check `/health`.
   - Variables: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL de Vercel), `NODE_ENV=production`, `PORT=3000`.
   - Las migraciones se aplican solas en cada arranque (`prisma migrate deploy`).
3. **Frontend (Vercel):** Root Directory `frontend`, framework Vite, variable de *build* `VITE_API_URL=https://<tu-backend>.onrender.com`. `frontend/vercel.json` ya hace el fallback de React Router.
4. Tras el primer deploy del frontend, actualiza `CORS_ORIGIN` en Render y vuelve a desplegar.
5. Entregables: link de GitHub, URL del frontend, `https://<tu-backend>.onrender.com/health`, y el video de 5 minutos.

Nota: en el plan gratuito de Render el backend se "duerme" tras inactividad; abre `/health` un minuto antes de grabar el video.

## Notas técnicas

- Los montos se manejan con `Decimal` (`decimal.js` / `Decimal(19,4)` en BD), nunca con floats.
- El cliente de Prisma se genera en `backend/src/generated/prisma` (no se versiona) con `moduleFormat = "cjs"`; el Dockerfile lo genera en el build.
- `docker-compose.yml` monta el volumen en `/var/lib/postgresql` (PostgreSQL 18 usa `/var/lib/postgresql/18/docker`).
