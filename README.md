# Control Logístico K

Capa de inteligencia y operación logística **sobre SAP** para Airnova Chile. No reemplaza SAP:
lo complementa con pistoleo ágil de solicitudes (RL) y productos (SKU), control de inventario por
sucursal, márgenes, proyecciones y trazabilidad total, con roles y auditoría.

**Stack objetivo:** Next.js (Vercel) · NestJS (Railway/Render) · Supabase (Postgres + Auth + Storage + Realtime) · Worker Python (proyecciones).

## Estructura del repositorio

```
Control_Logistico_K/
├── docs/
│   ├── ARCHITECTURE.md        Blueprint: arquitectura, modelo de datos, roles, roadmap
│   └── GUIA_DESPLIEGUE.md     Cómo cargar todo en Supabase, paso a paso
├── db/
│   ├── schema.sql             Estructura de la base (tablas, enums, RLS, triggers)  ← ya ejecutado
│   ├── seed.sql               Catálogo: 200 productos, sucursales, bodegas, inventario
│   ├── import_ventas.sql      Carga de ventas históricas desde el CSV
│   └── data/                  Datos del seed (CSV) + agg.json (intermedio del dashboard)
├── api/                       Backend NestJS + Supabase (Fase 3) — ver api/README.md
│   └── src/                   supabase/, health/, auth/, productos/, solicitudes/ (pistoleo)
├── web/                       Front Next.js (App Router, TS) — ver web/README.md
│   └── app/                   login + /app/pistoleo, /app/solicitudes, /app/productos
├── prototype/
│   └── prototipo_control_logistico_k.html   Demo visual (Fase 2) — abrir con doble clic
├── reports/
│   └── Control_Logistico_K_datos.xlsx       Revisión de productos, ventas y proyección
├── scripts/                   Reproducibilidad (Python): generan el seed, el Excel y el prototipo
└── _scratch/                  Archivos temporales de sesión — puedes eliminarlo sin problema
```

## Orden de carga en Supabase

1. `db/schema.sql` — estructura (tablas, enums, RLS, triggers).
2. `db/grants.sql` — permisos de los roles de Supabase sobre las tablas (necesario al crear por SQL directo).
3. `db/seed.sql` — catálogo, sucursales, bodegas, 200 productos, inventario inicial.
4. Ventas: importar `db/data/ventas_diarias.csv` (Table Editor → Import CSV → crea `stg_ventas`) y luego ejecutar `db/import_ventas.sql`.
5. Verificar: neto 2025 ≈ **$29.970.000.000**.

Detalle completo en `docs/GUIA_DESPLIEGUE.md`.

## Estado del proyecto

| Fase | Descripción | Estado |
|------|-------------|--------|
| 0 | Arquitectura + modelo de datos | ✅ Completa |
| 1 | Base de datos + seed (200 productos, ventas 2025/2026, proyección) | ✅ Completa |
| 2 | Prototipo visual (dashboard admin, pistoleo, inventario, auditoría) | ✅ Completa |
| 3 | Backend NestJS + Auth Supabase + CRUD real | 🚧 En progreso — Auth + Productos + Solicitudes/pistoleo ✅ |
| 3b | Front Next.js conectado a la API (login, pistoleo, solicitudes, productos) | ✅ Completa |
| 4 | Pistoleo end-to-end conectado a la base | ⏳ Pendiente |
| 5 | Worker Python de proyecciones + importador SAP | ⏳ Pendiente |

## Datos de demostración

200 productos reales del catálogo Airnova · ventas netas 2025 ≈ $29.970 M · 2026 YTD (al 13-jul) ≈
$16.164 M · proyección de cierre 2026 ≈ $32.100 M (+7,1%) · margen bruto ponderado ≈ 33%.
# Control_Logistico_K
