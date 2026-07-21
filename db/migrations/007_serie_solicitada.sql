-- =====================================================================
-- Migración 007 — Serie solicitada en la línea de la RL
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
alter table solicitud_lineas add column if not exists series_solicitadas jsonb not null default '[]'::jsonb;
