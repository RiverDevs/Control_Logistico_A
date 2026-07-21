-- =====================================================================
-- Migración 010 — Vista de conteo de series disponibles por producto
-- Corrige el conteo de stock serial (evita el tope de filas al contar).
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
create or replace view vw_series_disponibles as
select producto_id, count(*)::int as disponibles
from unidades
where estado = 'disponible'
group by producto_id;

grant select on vw_series_disponibles to service_role, authenticated, anon;
