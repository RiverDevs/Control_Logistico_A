# Control Logístico K — Front (web)

Front en **Next.js** (App Router + TypeScript) que consume la API NestJS. Estilo institucional.

## Requisitos
- La API corriendo en `http://localhost:3000` (carpeta `../api`).
- En la API, el `.env` debe tener **`CORS_ORIGIN=http://localhost:3001`** (y reiniciarla).

## Puesta en marcha
```bash
cd web
npm install
npm run dev
```
Abre **http://localhost:3001** → login → te lleva a `/app/pistoleo`.

(Opcional: `copy .env.local.example .env.local` para cambiar la URL de la API; por defecto apunta a `http://localhost:3000/api`.)

## Usuarios de prueba
Creados con `npm run seed:users` en la carpeta `api/`. La contraseña inicial se define en la variable de entorno `SEED_PASSWORD`.
- `gerente.logistica@empresademo.cl` — administrador
- `jefe.bodega@empresademo.cl` — jefe_bodega
- `ayudante.bodega@empresademo.cl` — ayudante_bodega

## Páginas
| Ruta | Descripción |
|---|---|
| `/login` | Ingreso (Supabase Auth vía la API) |
| `/app/pistoleo` | Escanear RL + productos + confirmar ingreso |
| `/app/solicitudes` | Listado de solicitudes (RL) con estado y área |
| `/app/productos` | Catálogo con búsqueda y paginación |
