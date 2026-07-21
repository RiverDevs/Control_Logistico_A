-- Ventas del sábado 2026-07-25
-- Convención: monto_total_clp SIEMPRE positivo; es_devolucion marca el signo.
-- Requiere haber corrido antes la migración 015.

-- Para re-ejecutar sin duplicar, descomenta la línea siguiente:
-- delete from ventas where fecha between '2026-07-25' and '2026-07-25';

insert into ventas (fecha, sucursal_id, tipo_area, monto_total_clp, es_devolucion)
select v.f::date, s.id, v.a::tipo_area, v.m::numeric, v.d
from (values
  ('2026-07-25','SCL','venta_directa',8020292,false),
  ('2026-07-25','SCL','agente_region',5140108,false),
  ('2026-07-25','SCL','mantencion',2674978,false),
  ('2026-07-25','SCL','aereo',2340272,false),
  ('2026-07-25','SCL','devolucion',748431,true),
  ('2026-07-25','CCP','venta_directa',2948934,false),
  ('2026-07-25','CCP','agente_region',1843235,false),
  ('2026-07-25','CCP','mantencion',931898,false),
  ('2026-07-25','CCP','aereo',836887,false),
  ('2026-07-25','CCP','devolucion',329778,true),
  ('2026-07-25','ANF','venta_directa',2827377,false),
  ('2026-07-25','ANF','agente_region',1651082,false),
  ('2026-07-25','ANF','mantencion',970975,false),
  ('2026-07-25','ANF','aereo',784890,false),
  ('2026-07-25','ANF','devolucion',319220,true),
  ('2026-07-25','VAP','venta_directa',2707639,false),
  ('2026-07-25','VAP','agente_region',1576578,false),
  ('2026-07-25','VAP','mantencion',804973,false),
  ('2026-07-25','VAP','aereo',712844,false),
  ('2026-07-25','VAP','devolucion',307888,true),
  ('2026-07-25','PMC','venta_directa',2251509,false),
  ('2026-07-25','PMC','agente_region',1383391,false),
  ('2026-07-25','PMC','mantencion',677919,false),
  ('2026-07-25','PMC','aereo',533812,false),
  ('2026-07-25','PMC','devolucion',176613,true),
  ('2026-07-25','IQQ','venta_directa',1946436,false),
  ('2026-07-25','IQQ','agente_region',1160639,false),
  ('2026-07-25','IQQ','mantencion',640472,false),
  ('2026-07-25','IQQ','aereo',495773,false),
  ('2026-07-25','IQQ','devolucion',163777,true)
) as v(f, suc, a, m, d)
join sucursales s on s.codigo = v.suc;
