-- =====================================================================
-- Migración 005 — Rol 'bodeguero'
-- Ejecutar en el SQL Editor de Supabase.
-- =====================================================================
alter type rol_usuario add value if not exists 'bodeguero';
