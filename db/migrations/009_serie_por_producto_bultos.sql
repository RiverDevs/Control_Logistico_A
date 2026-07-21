-- =====================================================================
-- Migración 009 — Serie única POR producto + Bultos (cajas/palets)
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================

-- Serie única dentro de cada producto (no global): distintos productos pueden repetir serie.
alter table unidades drop constraint if exists unidades_numero_serie_key;
create unique index if not exists uq_unidades_prod_serie on unidades (producto_id, numero_serie);

-- Bultos del despacho (cajas/palets) con peso y medidas para el transportista.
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

grant all on bultos to service_role;
grant select, insert, update, delete on bultos to authenticated;
