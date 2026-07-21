-- 014_dashboard_coherencia.sql
-- Vistas por área/sucursal con BRUTO y DEVOLUCIONES separados (para que ambos cortes cuadren),
-- y permiso de INSERT operacional en ventas (cada despacho/devolución alimenta el dashboard).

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

grant select on vw_ventas_area to service_role, authenticated, anon;
grant select on vw_ventas_sucursal to service_role, authenticated, anon;
grant all on ventas to service_role;
