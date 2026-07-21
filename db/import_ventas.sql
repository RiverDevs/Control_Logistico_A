-- =====================================================================
-- Carga de ventas históricas (2025 + 2026 YTD) en la tabla `ventas`
-- Requiere: schema.sql y seed.sql ya ejecutados.
--
-- PASO 1 (en Supabase): Table Editor -> "Import data from CSV" ->
--   sube ventas_diarias.csv y crea la tabla `stg_ventas`
--   (deja que Supabase infiera las columnas: fecha, anio, mes, sucursal,
--    tipo_area, monto_clp, es_devolucion).
--
-- PASO 2: ejecuta este script en el SQL Editor.
-- =====================================================================

begin;

insert into ventas (fecha, sucursal_id, tipo_area, monto_total_clp, es_devolucion)
select
    s.fecha::date,
    suc.id,
    s.tipo_area::tipo_area,
    s.monto_clp::numeric,
    (lower(s.es_devolucion::text) in ('true','t','1'))
from stg_ventas s
join sucursales suc on suc.codigo = s.sucursal;

-- Verificación rápida: neto 2025 debe ser ~ $29.970.000.000
-- select extract(year from fecha) anio,
--        sum(monto_total_clp) neto
-- from ventas group by 1 order by 1;

-- Limpieza opcional de la tabla de staging:
-- drop table stg_ventas;

commit;
