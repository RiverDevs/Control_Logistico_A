-- =====================================================================
-- Migración 008 — Registro de unidades con número de serie (stock serial)
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
create table if not exists unidades (
    id            uuid primary key default gen_random_uuid(),
    producto_id   uuid not null references productos (id),
    bodega_id     uuid references bodegas (id),
    numero_serie  text not null unique,
    estado        text not null default 'disponible',   -- disponible | despachado | reparacion
    solicitud_id  uuid references solicitudes (id),
    created_at    timestamptz not null default now(),
    updated_at    timestamptz not null default now()
);
create index if not exists idx_unidades_producto on unidades (producto_id, estado);

grant all on unidades to service_role;
grant select on unidades to authenticated;
