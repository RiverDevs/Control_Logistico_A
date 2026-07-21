-- =====================================================================
-- Migración 004 — Vistas de agregación para el Dashboard
-- Ejecutar en el SQL Editor de Supabase. Idempotente.
-- =====================================================================
create or replace view vw_ventas_mensual as
select extract(year from fecha)::int as anio, extract(month from fecha)::int as mes,
  sum(case when es_devolucion then -monto_total_clp else monto_total_clp end)::numeric as neto
from ventas group by 1, 2;

create or replace view vw_ventas_area as
select extract(year from fecha)::int as anio, tipo_area::text as tipo_area,
  sum(case when es_devolucion then -monto_total_clp else monto_total_clp end)::numeric as neto
from ventas group by 1, 2;

create or replace view vw_ventas_sucursal as
select extract(year from fecha)::int as anio, sucursal_id,
  sum(case when es_devolucion then -monto_total_clp else monto_total_clp end)::numeric as neto
from ventas group by 1, 2;

grant select on vw_ventas_mensual  to service_role, authenticated, anon;
grant select on vw_ventas_area     to service_role, authenticated, anon;
grant select on vw_ventas_sucursal to service_role, authenticated, anon;
