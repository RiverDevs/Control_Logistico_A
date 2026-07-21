# Control Logístico K — Cómo proceder con los archivos

Todos los archivos que generamos quedan **guardados en tu carpeta** (no se pierden). Esta guía dice
qué es cada uno, dónde ponerlo en tu repo de GitHub y en qué orden usarlo.

## 1. Estructura sugerida del repositorio

```
control-logistico-k/
├── docs/
│   ├── ARCHITECTURE.md          ← blueprint (arquitectura + modelo de datos)
│   └── GUIA_DESPLIEGUE.md        ← este archivo
├── db/
│   ├── schema.sql               ← estructura de la base (tablas, RLS, triggers)
│   ├── seed.sql                 ← catálogo: 200 productos, sucursales, inventario
│   ├── import_ventas.sql        ← carga de ventas desde el CSV
│   └── data/
│       ├── productos.csv
│       ├── ventas_diarias.csv
│       ├── ventas_por_producto.csv
│       ├── resumen_mensual.csv
│       └── proyeccion_2026.csv
├── prototype/
│   └── prototipo_control_logistico_k.html   ← demo visual (Fase 2)
└── scripts/                     ← reproducibilidad (opcional)
    ├── generate_seed.py
    ├── aggregate.py
    ├── build_xlsx.py
    └── build_prototype.py
```

## 2. Orden de carga en Supabase

1. **`schema.sql`** — ya lo ejecutaste. ✅ (crea tablas, enums, RLS, triggers y la vista `vw_ventas_diarias`)
2. **`seed.sql`** — ejecútalo en el SQL Editor. Deja cargados: categorías, proveedor,
   6 sucursales, sus bodegas, los **200 productos** y el inventario inicial de Casa Matriz.
3. **Ventas** — dos pasos:
   - En **Table Editor → Import data from CSV**, sube `ventas_diarias.csv`. Supabase crea la tabla `stg_ventas`.
   - Ejecuta **`import_ventas.sql`**, que traspasa esos datos a la tabla `ventas` (mapeando el código de sucursal a su `id`).
4. Verifica: `select extract(year from fecha) as anio, sum(monto_total_clp) from ventas group by 1;`
   → 2025 debe dar ≈ **$29.970.000.000** neto.

Los CSV `ventas_por_producto`, `resumen_mensual` y `proyeccion_2026` son **derivados** (para reportes
y para el prototipo). No necesitas cargarlos a la base; el dashboard los calcula desde `ventas`.

## 3. El Excel y el prototipo

- **`Control_Logistico_K_datos.xlsx`** — para revisar/ajustar precios y ver los totales. Es de trabajo,
  no va a la base; si cambias precios ahí, avísame y regenero el `seed.sql`.
- **`prototipo_control_logistico_k.html`** — ábrelo con doble clic en tu navegador. No necesita servidor.
  Es la maqueta visual de la Fase 2 (login por rol, dashboard, pistoleo, inventario, auditoría).

## 4. Qué NO está en la base todavía (por diseño)

- `venta_lineas` (detalle producto por transacción) se llena en operación, con el pistoleo. Para la demo
  usamos el resumen por producto/año (`ventas_por_producto.csv`), que basta para "top productos" y márgenes.
- Usuarios y auditoría reales se activan en la Fase 3 (backend + Auth de Supabase).

## 5. Próximos pasos

- **Fase 3:** backend NestJS + Auth de Supabase (login real por rol) + RLS afinada + CRUD real de inventario y RL.
- **Fase 4:** pistoleo end-to-end conectado a la base (idempotencia).
- **Fase 5:** worker Python de proyecciones + importador de exports de SAP.
