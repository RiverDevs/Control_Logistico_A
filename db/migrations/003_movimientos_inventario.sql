-- =====================================================================
-- Migración 003 — Kardex de movimientos de inventario
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
create table if not exists movimientos_inventario (
    id            uuid primary key default gen_random_uuid(),
    producto_id   uuid not null references productos (id),
    bodega_id     uuid references bodegas (id),
    tipo          text not null,               -- despacho | devolucion | ingreso | ajuste
    cantidad      integer not null,            -- delta (negativo=salida, positivo=entrada)
    saldo         integer,                     -- stock resultante en esa bodega
    solicitud_id  uuid references solicitudes (id),
    usuario_id    uuid references usuarios (id),
    created_at    timestamptz not null default now()
);
create index if not exists idx_mov_producto on movimientos_inventario (producto_id, created_at desc);

grant all on movimientos_inventario to service_role;
grant select, insert on movimientos_inventario to authenticated;
