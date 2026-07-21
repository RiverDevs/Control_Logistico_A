-- =====================================================================
-- Migración 006 — Picking contra lo solicitado + trazabilidad del bodeguero
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
alter table solicitud_lineas add column if not exists series jsonb not null default '[]'::jsonb;
alter table solicitudes add column if not exists pickeado_por uuid references usuarios (id);
alter table solicitudes add column if not exists fecha_pickeo timestamptz;
