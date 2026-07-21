-- =====================================================================
-- Seed de unidades con serie — genera una serie por unidad en stock
-- de cada producto que requiere serie (bodega Casa Matriz).
-- Ejecutar DESPUÉS de 008. Idempotente (on conflict).
-- =====================================================================
insert into unidades (producto_id, bodega_id, numero_serie, estado)
select i.producto_id, i.bodega_id,
       'SN-' || p.sku || '-' || lpad(g.n::text, 4, '0') as numero_serie,
       'disponible'
from inventario i
join productos p on p.id = i.producto_id
cross join lateral generate_series(1, greatest(i.cantidad, 0)) as g(n)
where p.requiere_serie = true
on conflict (numero_serie) do nothing;
