# Control Logístico K — Blueprint de Arquitectura y Modelo de Datos

> Capa de inteligencia y operación sobre SAP para el área de logística.
> **No reemplaza SAP**: lo complementa con pistoleo ágil, control por sucursal, márgenes, proyecciones y trazabilidad total.

**Versión:** 0.1 (blueprint inicial) · **Fecha:** 2026-07-13
**Stack objetivo:** Next.js (Vercel) · NestJS (Railway/Render) · Supabase (Postgres + Auth + Storage + Realtime) · Worker Python (proyecciones) · GitHub

---

## 1. Objetivo y alcance

SAP es la fuente de la verdad para el ingreso de mercadería y no se toca. El problema es que SAP no entrega bien:

- Análisis exhaustivo de flujos de venta.
- Control de inventario por sucursal.
- Márgenes y proyecciones.
- Un flujo de **pistoleo** ordenado y trazable.

Hoy eso se parcha con planillas Excel poco trabajadas. Este software reemplaza esas planillas con una aplicación web moderna, con roles, auditoría y dashboards en vivo, alimentada por el pistoleo de códigos RL y SKU.

**Principio rector:** todo dato que hoy vive en Excel debe entrar por escaneo o importación controlada, quedar validado, versionado y disponible para análisis inmediato.

---

## 2. Roles y permisos

| Rol | Cargo real | Alcance |
|-----|-----------|---------|
| `administrador` | Gerente de logística | Acceso total: CRUD de todo, gestión de usuarios, reportes, auditoría, papelera. |
| `jefe_bodega` | Jefe de bodega | Ingreso y gestión de solicitudes RL, pistoleo, inventario, despachos. No gestiona usuarios. Borrado solo con reconfirmación (soft-delete). |
| `ayudante_bodega` | Ayudante del jefe de bodega | Igual que jefe pero sin cerrar/anular solicitudes ni editar precios/costos. |

El control se implementa en **dos capas**: la app (guards de NestJS por rol) y la base de datos (**Row Level Security** de Supabase). La segunda capa es la que garantiza que ni un bug ni un token filtrado permitan más de lo debido.

---

## 3. Arquitectura de capas

```
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND — Next.js en Vercel                                │
│  · Dashboard KPIs · Pistoleo RL+SKU · CRUD inventario        │
│  · Reportes/proyecciones · Auditoría · Paleta amarillo/gris  │
└───────────────┬─────────────────────────────┬───────────────┘
                │ REST/HTTPS                   │ Realtime (WS)
                ▼                              ▼
┌─────────────────────────────┐   ┌───────────────────────────┐
│  API — NestJS en Railway    │   │  Supabase Realtime         │
│  · Auth guards por rol      │   │  · Push de stock y estados │
│  · Validación (class-valid) │   │    al dashboard en vivo    │
│  · Idempotencia de escaneo  │   └───────────────────────────┘
│  · Lógica de negocio        │
└───────┬──────────────┬──────┘
        │              │
        ▼              ▼
┌──────────────┐  ┌──────────────────────────────────────────┐
│ Supabase     │  │  WORKER Python (Railway cron/servicio)   │
│ Postgres +   │◄─┤  · Proyecciones (pandas + statsmodels)   │
│ Auth+Storage │  │  · Importación/reconciliación SAP (CSV)  │
└──────────────┘  └──────────────────────────────────────────┘
```

**Por qué esta separación (tu decisión confirmada):**

- **Next.js en Vercel** para el front: despliegue instantáneo, previews por rama, dominio provisorio gratis (`*.vercel.app`).
- **NestJS en Railway/Render** para la API: Vercel es serverless y penaliza procesos persistentes, colas y conexiones largas. Un host con proceso vivo te da WebSockets, jobs y pool de conexiones estable.
- **Supabase** aporta Postgres administrado, Auth (JWT), Storage (para el logo, guías de despacho, adjuntos) y Realtime. Menos infraestructura que mantener.
- **Worker Python** aislado para lo pesado y "batchable": el motor de proyecciones y la importación de exports de SAP. No debe vivir dentro de la API web.

---

## 4. Integración con SAP (sin tocar SAP)

Aunque hoy digitan/pistolean a mano, deja la puerta abierta desde el día 1:

- **Entrada:** un importador que lee el export estándar de SAP (Excel/CSV) y reconcilia productos y stock contra la base. Esto elimina digitación y errores.
- **Identidad de producto:** guarda el `codigo_sap` en la tabla `productos` para poder cruzar sin ambigüedad.
- **Dirección del flujo:** por ahora **SAP → Control Logístico K** (solo lectura). No escribimos a SAP. Si en el futuro se quiere, se añade una capa de integración, pero no es parte del MVP.

---

## 5. Modelo de datos

### 5.1 Diagrama de entidades (resumen)

```
usuarios ──< auditoria
sucursales ──< bodegas ──< inventario >── productos >── categorias
                                   productos >── proveedores
clientes ──< solicitudes(RL) ──< solicitud_lineas >── productos
solicitudes ──< escaneos
ventas ──< venta_lineas >── productos
proyecciones
```

### 5.2 Entidades y campos clave

**usuarios** (enlazado a `auth.users` de Supabase)
`id`, `nombre`, `email`, `rol` (administrador/jefe_bodega/ayudante_bodega), `activo`, `created_at`.

**sucursales**
`id`, `codigo`, `nombre`, `tipo` (central/region), `region`, `direccion`, `activo`.

**bodegas** (una sucursal puede tener varias ubicaciones)
`id`, `sucursal_id`, `codigo`, `nombre`, `activo`.

**categorias** (familias: compresores, repuestos, filtros, aceites, accesorios)
`id`, `nombre`, `descripcion`.

**proveedores** (los insumos llegan del extranjero)
`id`, `nombre`, `pais_origen`, `moneda` (USD/EUR/CLP), `contacto`.

**productos** — el corazón del inventario
`id`, `sku` (único), `codigo_barra` (EAN, único, lo que lee la pistola), `codigo_sap`, `nombre`, `descripcion`, `categoria_id`, `proveedor_id`, `unidad_medida` (unidad/caja/litro/kg/par), **`precio_venta_clp`**, **`costo_clp`** (imprescindible para márgenes), `moneda_compra`, `costo_moneda_origen`, `iva` (default 19), `peso_kg`, `largo_cm`, `ancho_cm`, `alto_cm`, `requiere_serie` (bool), `stock_minimo`, `punto_reorden`, `stock_seguridad`, `estado` (activo/descontinuado), `created_at`, `updated_at`, `deleted_at`.

**inventario** (stock por producto y bodega)
`id`, `producto_id`, `bodega_id`, `cantidad`, `ubicacion_fisica` (pasillo/rack/nivel), `updated_at`. Único por (`producto_id`, `bodega_id`).

**clientes**
`id`, `rut`, `nombre`, `tipo` (cliente_directo/sucursal_airnova/interno), `contacto`, `sucursal_id`.

**solicitudes** (la **RL** — cabecera)
`id`, **`codigo_rl`** (varchar único, 15 dígitos), `prefijo` (140/180/200/220/240), `tipo_area` (derivado del prefijo), `prioridad` (normal/alta/urgente), **`estado`** (pendiente/en_picking/preparado/despachado/entregado/cerrado/anulado), `cliente_id`, `sucursal_origen_id`, `sucursal_destino_id`, `responsable_bodega_id`, `fecha_solicitud`, `fecha_comprometida` (SLA), `fecha_despacho`, `fecha_entrega`, `transportista`, `guia_despacho`, `tracking`, `motivo` (clave en devoluciones), `observaciones`, `created_by`, `created_at`, `updated_at`, `deleted_at`.

**solicitud_lineas** (los productos de esa RL)
`id`, `solicitud_id`, `producto_id`, `cantidad_solicitada`, `cantidad_pickeada`, `precio_unitario_clp` (snapshot), `costo_unitario_clp` (snapshot), `numero_serie`, `lote`, `escaneado_por`, `escaneado_at`, `estado_linea`.

**escaneos** (log crudo del pistoleo — base de la idempotencia y la trazabilidad)
`id`, `solicitud_id`, `producto_id`, `codigo_escaneado`, `tipo` (rl/producto), `usuario_id`, `dispositivo`, `created_at`.

**ventas** + **venta_lineas** (para el seed histórico y las proyecciones)
Cabecera: `id`, `fecha`, `sucursal_id`, `tipo_area`, `cliente_id`, `monto_total_clp`, `es_devolucion`.
Detalle: `id`, `venta_id`, `producto_id`, `cantidad`, `precio_unitario_clp`, `costo_unitario_clp`, `subtotal_clp`.

**proyecciones** (resultado del worker)
`id`, `periodo`, `nivel` (global/sucursal/familia), `referencia_id`, `monto_proyectado_clp`, `metodo`, `generado_at`.

**auditoria** (bitácora completa)
`id`, `tabla`, `registro_id`, `accion` (insert/update/delete), `usuario_id`, `valores_anteriores` (jsonb), `valores_nuevos` (jsonb), `created_at`.

### 5.3 Qué agregué respecto a tus parámetros (y por qué)

- **Estados de la RL + fechas SLA** → un sistema logístico se mide por cumplimiento, no solo por ingreso. Sin `estado` no hay "en picking", "despachado", etc.
- **`costo_clp` y snapshots de costo** → sin costo no hay margen real, que es uno de tus objetivos explícitos.
- **`codigo_barra` separado del `sku`** → la pistola lee el barcode; el SKU es el identificador de negocio. Son cosas distintas.
- **`codigo_sap`** → para reconciliar contra SAP sin ambigüedad.
- **Multi-bodega en `inventario`** → habilita el control por sucursal que hoy no tienen.
- **`stock_minimo` / `punto_reorden`** → alertas de quiebre de stock en el dashboard.
- **`numero_serie` / `lote`** → los compresores llevan serie; trazabilidad de garantías.
- **`escaneos` como log crudo** → idempotencia (si pistolean dos veces, no se duplica) y auditoría fina del pistoleo.
- **`motivo` en devoluciones** → garantía / falla / error de despacho, para análisis de causa.
- **`auditoria` con valor anterior y nuevo** → cumple tu requisito de "quién hizo cada movimiento" y sirve de archivo para auditorías.

---

## 6. Lógica de prefijos RL

El prefijo (primeros 3 dígitos del `codigo_rl`) determina el área. Se calcula y valida en el backend y se refuerza con un trigger en la base:

| Prefijo | Área | Regla especial |
|---------|------|----------------|
| `140` | Venta directa a cliente — sucursal central | — |
| `180` | Agentes de venta, sucursales de regiones (Airnova) | — |
| `200` | Devoluciones | **Resta del total**; se re-suma al reenviar el producto (`es_devolucion = true`). |
| `220` | Aéreos — prioridad de salida (urgencias) | **LIFO** + `prioridad = urgente`. |
| `240` | Mantención — reparación/reacondicionamiento interno | — |

**Devoluciones:** se registran con `es_devolucion = true` y **restan** de los totales de venta en las vistas de análisis. Cuando el producto se reenvía, entra como una venta normal, recuperando el monto. Así el neto siempre cuadra.

---

## 7. CRUD, borrado seguro y auditoría

- Todo CRUD pasa por **popups de advertencia y reconfirmación** antes de borrar (requisito tuyo).
- El borrado es **soft-delete** (`deleted_at`), no físico: el registro sale de las vistas pero queda recuperable desde una **papelera** con retención configurable.
- Cada insert/update/delete escribe en `auditoria` con `valores_anteriores` y `valores_nuevos` en JSONB, más usuario, fecha y hora. Esto es el "archivo temporal por si acaso" que pediste, pero permanente y consultable.
- Solo el `administrador` vacía definitivamente la papelera.

---

## 8. Proyecciones

El worker Python corre periódicamente sobre las ventas históricas:

1. Agrega ventas diarias netas (descontando devoluciones) desde la vista `vw_ventas_diarias`.
2. Calcula un modelo con **estacionalidad** (no lineal): media móvil + índice estacional mensual; a futuro, Prophet o SARIMA.
3. Proyecta lo que resta de 2026 a nivel global, por sucursal y por familia.
4. Guarda resultados en `proyecciones` para que el dashboard los lea sin recalcular.

Con el seed (≈ $30.000M CLP en 2025 y 2026 hasta julio) el dashboard podrá mostrar de inmediato la proyección de cierre de año, la brecha vs. 2025 y la tendencia por mes.

---

## 9. Identidad visual (tu decisión: logo propio + paleta Airnova)

- **Logo propio** (p. ej. "LogiK" / "Control Logístico K") para evitar usar la marca registrada de Airnova en el producto. Consigues presencia visual sin riesgo legal.
- **Paleta institucional:** amarillo Airnova + gris/carbón + blanco, sobre fondo limpio, tipografía sans-serif, sin distracciones. Estilo formal y preciso, pensado para operar rápido.
- El amarillo exacto y el gris los fijamos como variables de diseño (tokens) al construir el front, para consistencia total.

---

## 10. Seguridad y escalabilidad

- **Auth:** Supabase Auth (JWT). Sesiones con expiración; 2FA opcional para el administrador.
- **RLS:** políticas por rol en cada tabla sensible (ver `schema.sql`).
- **Idempotencia:** cada escaneo lleva una clave única (solicitud + código + ventana de tiempo) para no duplicar.
- **Índices:** en `sku`, `codigo_barra`, `codigo_rl`, `ventas.fecha` y claves foráneas de más uso.
- **Migraciones:** versionadas en el repo (Supabase migrations o Prisma). Nada de cambios manuales en producción.
- **Multi-empresa a futuro:** si esto se vende a otra empresa, se agrega `empresa_id` y RLS por empresa. El modelo ya queda preparado para ese salto.

---

## 11. Roadmap por fases

**Fase 0 — Fundaciones (este documento).** Arquitectura, modelo de datos, esquema SQL. ✅

**Fase 1 — Base de datos + seed.** Crear el esquema en Supabase, cargar 200 productos Airnova con precios CLP, y ventas ficticias 2025/2026 para habilitar proyecciones. *(Siguiente paso recomendado.)*

**Fase 2 — Prototipo visual.** Dashboard de KPIs + pantalla de pistoleo, con estilo Airnova, sobre datos reales del seed. Es lo que "impresiona" en la presentación.

**Fase 3 — Backend + Auth.** API NestJS, login por rol, RLS, CRUD de inventario y solicitudes, auditoría.

**Fase 4 — Pistoleo end-to-end.** Escaneo RL → detalle → escaneo de productos → ingreso completo y en vivo, con idempotencia.

**Fase 5 — Proyecciones + importador SAP.** Worker Python, proyecciones por estacionalidad, importación de exports de SAP.

**Fase 6 — Hardening.** Papelera, retención de auditoría, alertas de stock, despliegue con dominio provisorio y previews.

---

## 12. Decisiones abiertas para tu confirmación

1. **Nombre/logo del software** — ¿"LogiK", "Control Logístico K", u otro?
2. **Moneda de proyección** — ¿solo CLP, o mostramos también margen en % además de monto?
3. **Multi-empresa** — ¿lo dejamos preparado desde ya, o es 100% Airnova por ahora?
4. **Origen del seed de ventas** — reparto de los $30.000M: ¿proporcional a precio de producto, o con estacionalidad realista (peaks en ciertos meses)? Recomiendo estacional para que la proyección se vea creíble.
