-- Ventas del domingo 2026-07-26
-- Convención: monto_total_clp SIEMPRE positivo; es_devolucion marca el signo.
-- Requiere haber corrido antes la migración 015.

-- Para re-ejecutar sin duplicar, descomenta la línea siguiente:
-- delete from ventas where fecha between '2026-07-26' and '2026-07-26';

insert into ventas (fecha, sucursal_id, tipo_area, monto_total_clp, es_devolucion)
select v.f::date, s.id, v.a::tipo_area, v.m::numeric, v.d
from (values
  ('2026-07-26','SCL','venta_directa',1418450,false),
  ('2026-07-26','SCL','agente_region',886755,false),
  ('2026-07-26','SCL','mantencion',452759,false),
  ('2026-07-26','SCL','aereo',344360,false),
  ('2026-07-26','SCL','devolucion',163738,true),
  ('2026-07-26','CCP','venta_directa',480855,false),
  ('2026-07-26','CCP','agente_region',302610,false),
  ('2026-07-26','CCP','mantencion',176197,false),
  ('2026-07-26','CCP','aereo',145776,false),
  ('2026-07-26','CCP','devolucion',79113,true),
  ('2026-07-26','ANF','venta_directa',474847,false),
  ('2026-07-26','ANF','agente_region',268286,false),
  ('2026-07-26','ANF','mantencion',152905,false),
  ('2026-07-26','ANF','aereo',119021,false),
  ('2026-07-26','ANF','devolucion',72519,true),
  ('2026-07-26','VAP','venta_directa',397064,false),
  ('2026-07-26','VAP','agente_region',238134,false),
  ('2026-07-26','VAP','mantencion',126215,false),
  ('2026-07-26','VAP','aereo',115498,false),
  ('2026-07-26','VAP','devolucion',45880,true),
  ('2026-07-26','PMC','venta_directa',347068,false),
  ('2026-07-26','PMC','agente_region',215535,false),
  ('2026-07-26','PMC','mantencion',105853,false),
  ('2026-07-26','PMC','aereo',95704,false),
  ('2026-07-26','PMC','devolucion',39755,true),
  ('2026-07-26','IQQ','venta_directa',305233,false),
  ('2026-07-26','IQQ','agente_region',170784,false),
  ('2026-07-26','IQQ','mantencion',99066,false),
  ('2026-07-26','IQQ','aereo',81534,false),
  ('2026-07-26','IQQ','devolucion',40068,true)
) as v(f, suc, a, m, d)
join sucursales s on s.codigo = v.suc;
