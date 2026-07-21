-- =====================================================================
-- Control Logístico K — Esquema de base de datos (Supabase / PostgreSQL)
-- Versión 0.2 — idempotente (se puede ejecutar varias veces sin error).
-- Ejecutar en el SQL Editor de Supabase.
-- =====================================================================

create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- =====================================================================
-- 1. TIPOS ENUMERADOS  (idempotentes)
-- =====================================================================
do $$ begin create type rol_usuario      as enum ('administrador','jefe_bodega','ayudante_bodega','bodeguero'); exception when duplicate_object then null; end $$;
do $$ begin create type tipo_sucursal    as enum ('central','region'); exception when duplicate_object then null; end $$;
do $$ begin create type unidad_medida    as enum ('unidad','caja','litro','kg','par','metro'); exception when duplicate_object then null; end $$;
do $$ begin create type estado_producto  as enum ('activo','descontinuado'); exception when duplicate_object then null; end $$;
do $$ begin create type moneda           as enum ('CLP','USD','EUR'); exception when duplicate_object then null; end $$;
do $$ begin create type tipo_cliente     as enum ('cliente_directo','sucursal_airnova','interno'); exception when duplicate_object then null; end $$;
do $$ begin create type tipo_area        as enum ('venta_directa','agente_region','devolucion','aereo','mantencion'); exception when duplicate_object then null; end $$;
do $$ begin create type prioridad_rl     as enum ('normal','alta','urgente'); exception when duplicate_object then null; end $$;
do $$ begin create type estado_rl        as enum ('pendiente','en_picking','preparado','despachado','devuelto','entregado','cerrado','anulado'); exception when duplicate_object then null; end $$;
do $$ begin create type tipo_escaneo     as enum ('rl','producto'); exception when duplicate_object then null; end $$;
do $$ begin create type accion_auditoria as enum ('insert','update','delete'); exception when duplicate_object then null; end $$;

-- =====================================================================
-- 2. USUARIOS  (perfil enlazado a auth.users de Supabase)
-- =====================================================================
create table if not exists usuarios (
    id          uuid primary key references auth.users (id) on delete cascade,
    nombre      text not null,
    email       text not null unique,
    rol         rol_usuario not null default 'ayudante_bodega',
    activo      boolean not null default true,
    created_at  timestamptz not null default now()
);

-- =====================================================================
-- 3. ESTRUCTURA FÍSICA:  sucursales -> bodegas
-- =====================================================================
create table if not exists sucursales (
    id         uuid primary key default gen_random_uuid(),
    codigo     text not null unique,
    nombre     text not null,
    tipo       tipo_sucursal not null default 'region',
    region     text,
    direccion  text,
    activo     boolean not null default true
);

create table if not exists bodegas (
    id           uuid primary key default gen_random_uuid(),
    sucursal_id  uuid not null references sucursales (id),
    codigo       text not null,
    nombre       text not null,
    activo       boolean not null default true,
    unique (sucursal_id, codigo)
);

-- =====================================================================
-- 4. CATÁLOGO:  categorias, proveedores, productos
-- =====================================================================
create table if not exists categorias (
    id          uuid primary key default gen_random_uuid(),
    nombre      text not null unique,
    descripcion text
);

create table if not exists proveedores (
    id           uuid primary key default gen_random_uuid(),
    nombre       text not null unique,          -- único: evita duplicados en el seed
    pais_origen  text,
    moneda       moneda not null default 'USD',
    contacto     text
);

create table if not exists productos (
    id                   uuid primary key default gen_random_uuid(),
    sku                  text not null unique,
    codigo_barra         text unique,               -- EAN que lee la pistola
    codigo_sap           text,                      -- para reconciliar contra SAP
    nombre               text not null,
    descripcion          text,
    categoria_id         uuid references categorias (id),
    proveedor_id         uuid references proveedores (id),
    unidad_medida        unidad_medida not null default 'unidad',
    precio_venta_clp     numeric(14,2) not null default 0,
    costo_clp            numeric(14,2) not null default 0,   -- necesario para márgenes
    moneda_compra        moneda not null default 'USD',
    costo_moneda_origen  numeric(14,2),
    iva                  numeric(5,2) not null default 19,
    peso_kg              numeric(10,3),
    largo_cm             numeric(10,2),
    ancho_cm             numeric(10,2),
    alto_cm              numeric(10,2),
    requiere_serie       boolean not null default false,
    stock_minimo         integer not null default 0,
    punto_reorden        integer not null default 0,
    stock_seguridad      integer not null default 0,
    estado               estado_producto not null default 'activo',
    created_at           timestamptz not null default now(),
    updated_at           timestamptz not null default now(),
    deleted_at           timestamptz                          -- soft-delete
);

create index if not exists idx_productos_sku          on productos (sku);
create index if not exists idx_productos_codigo_barra on productos (codigo_barra);
create index if not exists idx_productos_categoria    on productos (categoria_id);

-- =====================================================================
-- 5. INVENTARIO  (stock por producto y bodega)
-- =====================================================================
create table if not exists inventario (
    id               uuid primary key default gen_random_uuid(),
    producto_id      uuid not null references productos (id),
    bodega_id        uuid not null references bodegas (id),
    cantidad         integer not null default 0,
    ubicacion_fisica text,                          -- pasillo / rack / nivel
    updated_at       timestamptz not null default now(),
    unique (producto_id, bodega_id)
);

create index if not exists idx_inventario_producto on inventario (producto_id);
create index if not exists idx_inventario_bodega   on inventario (bodega_id);

-- =====================================================================
-- 6. CLIENTES
-- =====================================================================
create table if not exists clientes (
    id           uuid primary key default gen_random_uuid(),
    rut          text unique,
    nombre       text not null,
    tipo         tipo_cliente not null default 'cliente_directo',
    contacto     text,
    sucursal_id  uuid references sucursales (id)
);

-- =====================================================================
-- 7. SOLICITUDES (RL) + líneas
-- =====================================================================
create table if not exists solicitudes (
    id                   uuid primary key default gen_random_uuid(),
    codigo_rl            text not null unique,              -- 15 dígitos
    prefijo              text,                              -- derivado por trigger
    tipo_area            tipo_area,                         -- derivado por trigger
    prioridad            prioridad_rl not null default 'normal',
    estado               estado_rl not null default 'pendiente',
    cliente_id           uuid references clientes (id),
    sucursal_origen_id   uuid references sucursales (id),
    sucursal_destino_id  uuid references sucursales (id),
    responsable_bodega_id uuid references usuarios (id),
    fecha_solicitud      timestamptz not null default now(),
    fecha_comprometida   timestamptz,                       -- SLA
    fecha_despacho       timestamptz,
    activado_por         uuid references usuarios (id),
    fecha_activacion     timestamptz,
    despachado_por       uuid references usuarios (id),
    pickeado_por         uuid references usuarios (id),
    fecha_pickeo         timestamptz,
    fecha_entrega        timestamptz,
    transportista        text,
    guia_despacho        text,
    tracking             text,
    motivo               text,                              -- clave en devoluciones
    observaciones        text,
    created_by           uuid references usuarios (id),
    created_at           timestamptz not null default now(),
    updated_at           timestamptz not null default now(),
    deleted_at           timestamptz
);

create index if not exists idx_solicitudes_codigo_rl on solicitudes (codigo_rl);
create index if not exists idx_solicitudes_tipo_area on solicitudes (tipo_area);
create index if not exists idx_solicitudes_estado    on solicitudes (estado);

create table if not exists solicitud_lineas (
    id                   uuid primary key default gen_random_uuid(),
    solicitud_id         uuid not null references solicitudes (id) on delete cascade,
    producto_id          uuid not null references productos (id),
    cantidad_solicitada  integer not null default 1,
    cantidad_pickeada    integer not null default 0,
    precio_unitario_clp  numeric(14,2) not null default 0,  -- snapshot
    costo_unitario_clp   numeric(14,2) not null default 0,  -- snapshot
    numero_serie         text,
    lote                 text,
    escaneado_por        uuid references usuarios (id),
    escaneado_at         timestamptz,
    estado_linea         text not null default 'pendiente',
    series               jsonb not null default '[]'::jsonb,
    series_solicitadas   jsonb not null default '[]'::jsonb
);

create index if not exists idx_lineas_solicitud on solicitud_lineas (solicitud_id);
create index if not exists idx_lineas_producto  on solicitud_lineas (producto_id);

-- =====================================================================
-- 8. ESCANEOS  (log crudo del pistoleo — idempotencia y trazabilidad)
-- =====================================================================
create table if not exists escaneos (
    id               uuid primary key default gen_random_uuid(),
    solicitud_id     uuid references solicitudes (id),
    producto_id      uuid references productos (id),
    codigo_escaneado text not null,
    tipo             tipo_escaneo not null,
    usuario_id       uuid references usuarios (id),
    dispositivo      text,
    created_at       timestamptz not null default now()
);

create index if not exists idx_escaneos_solicitud on escaneos (solicitud_id);
create index if not exists idx_escaneos_created_at on escaneos (created_at);

-- =====================================================================
-- 9. VENTAS + líneas  (histórico para proyecciones)
-- =====================================================================
create table if not exists ventas (
    id             uuid primary key default gen_random_uuid(),
    fecha          date not null,
    sucursal_id    uuid references sucursales (id),
    cliente_id     uuid references clientes (id),
    tipo_area      tipo_area,
    monto_total_clp numeric(16,2) not null default 0,
    es_devolucion  boolean not null default false
);

create index if not exists idx_ventas_fecha    on ventas (fecha);
create index if not exists idx_ventas_sucursal on ventas (sucursal_id);

create table if not exists venta_lineas (
    id                  uuid primary key default gen_random_uuid(),
    venta_id            uuid not null references ventas (id) on delete cascade,
    producto_id         uuid not null references productos (id),
    cantidad            integer not null default 1,
    precio_unitario_clp numeric(14,2) not null default 0,
    costo_unitario_clp  numeric(14,2) not null default 0,
    subtotal_clp        numeric(16,2) not null default 0
);

create index if not exists idx_venta_lineas_venta    on venta_lineas (venta_id);
create index if not exists idx_venta_lineas_producto on venta_lineas (producto_id);

-- =====================================================================
-- 10. PROYECCIONES  (resultado del worker Python)
-- =====================================================================
create table if not exists proyecciones (
    id                   uuid primary key default gen_random_uuid(),
    periodo              date not null,                     -- primer día del mes proyectado
    nivel                text not null default 'global',    -- global / sucursal / familia
    referencia_id        uuid,                              -- sucursal_id o categoria_id según nivel
    monto_proyectado_clp numeric(16,2) not null default 0,
    metodo               text,                              -- 'estacional', 'sarima', etc.
    generado_at          timestamptz not null default now()
);

-- =====================================================================
-- 11. AUDITORÍA  (bitácora: quién, qué, cuándo, valor anterior/nuevo)
-- =====================================================================
create table if not exists auditoria (
    id                 uuid primary key default gen_random_uuid(),
    tabla              text not null,
    registro_id        uuid,
    accion             accion_auditoria not null,
    usuario_id         uuid references usuarios (id),
    valores_anteriores jsonb,
    valores_nuevos     jsonb,
    created_at         timestamptz not null default now()
);

create index if not exists idx_auditoria_tabla      on auditoria (tabla);
create index if not exists idx_auditoria_created_at on auditoria (created_at);

-- =====================================================================
-- 11b. MOVIMIENTOS DE INVENTARIO (kardex)
-- =====================================================================
create table if not exists movimientos_inventario (
    id            uuid primary key default gen_random_uuid(),
    producto_id   uuid not null references productos (id),
    bodega_id     uuid references bodegas (id),
    tipo          text not null,
    cantidad      integer not null,
    saldo         integer,
    solicitud_id  uuid references solicitudes (id),
    usuario_id    uuid references usuarios (id),
    created_at    timestamptz not null default now()
);
create index if not exists idx_mov_producto on movimientos_inventario (producto_id, created_at desc);

-- =====================================================================
-- 11c. UNIDADES CON SERIE (stock serial)
-- =====================================================================
create table if not exists unidades (
    id            uuid primary key default gen_random_uuid(),
    producto_id   uuid not null references productos (id),
    bodega_id     uuid references bodegas (id),
    numero_serie  text not null,
    estado        text not null default 'disponible',
    solicitud_id  uuid references solicitudes (id),
    created_at    timestamptz not null default now(),
    updated_at    timestamptz not null default now()
);
create index if not exists idx_unidades_producto on unidades (producto_id, estado);
create or replace view vw_series_disponibles as
  select producto_id, count(*)::int as disponibles from unidades where estado = 'disponible' group by producto_id;
create unique index if not exists uq_unidades_prod_serie on unidades (producto_id, numero_serie);

-- =====================================================================
-- 11d. BULTOS (cajas/palets del despacho)
-- =====================================================================
create table if not exists bultos (
    id            uuid primary key default gen_random_uuid(),
    solicitud_id  uuid not null references solicitudes (id) on delete cascade,
    numero        integer not null,
    peso_kg       numeric(10,2),
    largo_cm      numeric(10,2),
    ancho_cm      numeric(10,2),
    alto_cm       numeric(10,2),
    created_at    timestamptz not null default now()
);
create index if not exists idx_bultos_solicitud on bultos (solicitud_id);

-- =====================================================================
-- 12. TRIGGER: derivar prefijo, tipo_area y prioridad desde codigo_rl
-- =====================================================================
create or replace function fn_derivar_rl()
returns trigger
language plpgsql
as $$
begin
    new.prefijo := left(new.codigo_rl, 3);
    new.tipo_area := case new.prefijo
        when '140' then 'venta_directa'::tipo_area
        when '180' then 'agente_region'::tipo_area
        when '200' then 'devolucion'::tipo_area
        when '220' then 'aereo'::tipo_area
        when '240' then 'mantencion'::tipo_area
        else null
    end;
    if new.prefijo = '220' and new.prioridad = 'normal' then
        new.prioridad := 'urgente';   -- aéreos: urgentes por defecto
    end if;
    return new;
end;
$$;

drop trigger if exists trg_derivar_rl on solicitudes;
create trigger trg_derivar_rl
    before insert or update of codigo_rl on solicitudes
    for each row execute function fn_derivar_rl();

-- =====================================================================
-- 13. VISTA: ventas netas diarias (devoluciones restan) para proyección
-- =====================================================================
create or replace view vw_ventas_diarias as
select
    fecha,
    sucursal_id,
    tipo_area,
    sum(case when es_devolucion then -monto_total_clp else monto_total_clp end) as monto_neto_clp
from ventas
group by fecha, sucursal_id, tipo_area;

-- =====================================================================
-- 14. ROW LEVEL SECURITY  (control por rol en la propia base)
-- =====================================================================
create or replace function fn_rol_actual()
returns rol_usuario
language sql
stable
as $$
    select rol from usuarios where id = auth.uid();
$$;

alter table productos        enable row level security;
alter table inventario       enable row level security;
alter table solicitudes      enable row level security;
alter table solicitud_lineas enable row level security;
alter table ventas           enable row level security;
alter table auditoria        enable row level security;

-- Lectura: cualquier usuario autenticado.
drop policy if exists lectura_autenticados on productos;
create policy lectura_autenticados on productos        for select using (auth.uid() is not null);
drop policy if exists lectura_autenticados on inventario;
create policy lectura_autenticados on inventario       for select using (auth.uid() is not null);
drop policy if exists lectura_autenticados on solicitudes;
create policy lectura_autenticados on solicitudes      for select using (auth.uid() is not null);
drop policy if exists lectura_autenticados on solicitud_lineas;
create policy lectura_autenticados on solicitud_lineas for select using (auth.uid() is not null);
drop policy if exists lectura_autenticados on ventas;
create policy lectura_autenticados on ventas           for select using (auth.uid() is not null);

-- Escritura de solicitudes/pistoleo: jefe, ayudante y admin.
drop policy if exists escribe_bodega on solicitudes;
create policy escribe_bodega on solicitudes
    for insert with check (fn_rol_actual() in ('administrador','jefe_bodega','ayudante_bodega'));
drop policy if exists edita_bodega on solicitudes;
create policy edita_bodega on solicitudes
    for update using (fn_rol_actual() in ('administrador','jefe_bodega','ayudante_bodega'));

-- Borrado físico solo admin (el soft-delete se maneja en la app).
drop policy if exists borra_admin on solicitudes;
create policy borra_admin on solicitudes
    for delete using (fn_rol_actual() = 'administrador');

-- Precios/costos de producto y su borrado: solo administrador.
drop policy if exists admin_total_productos on productos;
create policy admin_total_productos on productos
    for all using (fn_rol_actual() = 'administrador')
    with check (fn_rol_actual() = 'administrador');

-- Auditoría: solo el administrador la lee.
drop policy if exists audita_lee_admin on auditoria;
create policy audita_lee_admin on auditoria
    for select using (fn_rol_actual() = 'administrador');

-- NOTA: políticas iniciales; se afinan en la Fase 3 (p. ej. el ayudante no cierra/anula RLs).
