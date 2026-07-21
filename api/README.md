# Control Logístico K — API (backend)

Backend NestJS conectado a Supabase. Capa de operación e inteligencia sobre SAP.

## Requisitos
- Node.js 20+
- Un proyecto Supabase con el `schema.sql` y `seed.sql` ya cargados.

## Puesta en marcha
```bash
cd api
cp .env.example .env      # completa tus claves de Supabase
npm install
npm run start:dev
```
La API queda en `http://localhost:3000/api`.

## Verificar conexión
`GET http://localhost:3000/api/health` debe responder algo como:
```json
{ "status": "ok", "db": "ok", "productos": 200, "timestamp": "..." }
```
Si `productos` es 200, el backend está leyendo tu base real. ✅

## Variables de entorno (.env)
| Variable | Descripción |
|---|---|
| `PORT` | Puerto local (3000 por defecto) |
| `CORS_ORIGIN` | Origen del front permitido (ej. http://localhost:5173) |
| `SUPABASE_URL` | Project URL de Supabase |
| `SUPABASE_ANON_KEY` | Publishable / anon key (pública) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (**secreta**, solo backend) |

## Estructura
```
src/
├── main.ts                 arranque (prefijo /api, CORS, validación)
├── app.module.ts
├── supabase/               cliente Supabase (service-role y por-usuario)
├── health/                 endpoint de salud (cuenta productos)
└── auth/                   guards y decoradores de rol (para los módulos CRUD)
```

## Próximo paso (Fase 3.2)
Primer módulo CRUD real: **Productos** (listar, crear, editar, borrado lógico) con auth por rol.
