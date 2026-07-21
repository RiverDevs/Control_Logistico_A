-- =====================================================================
-- Migración 001 — Trazabilidad del ciclo (Control de envíos)
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
alter table solicitudes add column if not exists activado_por     uuid references usuarios (id);
alter table solicitudes add column if not exists fecha_activacion timestamptz;
alter table solicitudes add column if not exists despachado_por   uuid references usuarios (id);
