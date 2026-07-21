-- 015_fix_signo_devoluciones.sql
-- PROBLEMA: el seed guardó las devoluciones con monto NEGATIVO y además es_devolucion=true,
-- y las vistas volvían a negarlo => las devoluciones SUMABAN en vez de restar (neto inflado).
-- SOLUCIÓN: monto_total_clp pasa a ser siempre una MAGNITUD POSITIVA y el signo lo da es_devolucion.

-- 1) Normalizar los datos históricos
update ventas set monto_total_clp = -monto_total_clp
where es_devolucion and monto_total_clp < 0;

-- 2) Vistas coherentes con esa convención
drop view if exists vw_ventas_mensual;
create view vw_ventas_mensual as
select extract(year from fecha)::int as anio, extract(month from fecha)::int as mes,
  sum(case when es_devolucion then -monto_total_clp else monto_total_clp end)::numeric as neto
from ventas group by 1, 2;

drop view if exists vw_ventas_area;
create view vw_ventas_area as
select extract(year from fecha)::int as anio, tipo_area::text as tipo_area,
  sum(case when es_devolucion then 0 else monto_total_clp end)::numeric as bruto,
  sum(case when es_devolucion then monto_total_clp else 0 end)::numeric as devoluciones
from ventas group by 1, 2;

drop view if exists vw_ventas_sucursal;
create view vw_ventas_sucursal as
select extract(year from fecha)::int as anio, sucursal_id,
  sum(case when es_devolucion then 0 else monto_total_clp end)::numeric as bruto,
  sum(case when es_devolucion then monto_total_clp else 0 end)::numeric as devoluciones
from ventas group by 1, 2;

grant select on vw_ventas_mensual  to service_role, authenticated, anon;
grant select on vw_ventas_area     to service_role, authenticated, anon;
grant select on vw_ventas_sucursal to service_role, authenticated, anon;

-- Verificación: neto 2025 ≈ 29.969.689.096 · neto 2026 ≈ 16.163.929.801 (+ lo operativo)
-- select anio, sum(neto) from vw_ventas_mensual group by 1 order by 1;
