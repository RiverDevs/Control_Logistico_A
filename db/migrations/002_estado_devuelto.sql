-- =====================================================================
-- Migración 002 — Estado 'devuelto' para devoluciones (reingreso a inventario)
-- Ejecutar en el SQL Editor de Supabase.
-- =====================================================================
alter type estado_rl add value if not exists 'devuelto';
