# -*- coding: utf-8 -*-
"""Regenera db/seed.sql (completo y robusto) desde db/data/productos.csv."""
import csv, os, random
random.seed(123)
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
prod=list(csv.DictReader(open(os.path.join(ROOT,"db/data/productos.csv"),encoding="utf-8")))
def esc(s): return str(s).replace("'","''")

SUC=[("SCL","Casa Matriz Santiago","central","Metropolitana"),
     ("CCP","Sucursal Concepción","region","Biobío"),
     ("ANF","Sucursal Antofagasta","region","Antofagasta"),
     ("VAP","Sucursal Viña del Mar","region","Valparaíso"),
     ("PMC","Sucursal Puerto Montt","region","Los Lagos"),
     ("IQQ","Sucursal Iquique","region","Tarapacá")]
cats=[]
for p in prod:
    if p["categoria"] not in cats: cats.append(p["categoria"])

L=["-- Seed de catálogo y referencia — Control Logístico K",
   "-- Ejecutar DESPUÉS de schema.sql. Es idempotente: se puede correr varias veces.",
   "begin;","","-- Categorías"]
for c in cats:
    L.append(f"insert into categorias (nombre) values ('{esc(c)}') on conflict (nombre) do nothing;")
L += ["","-- Proveedor (idempotente: limpia duplicados de intentos previos + restricción única)",
      "delete from proveedores a using proveedores b where a.ctid < b.ctid and a.nombre = b.nombre;",
      "do $$ begin",
      "  alter table proveedores add constraint proveedores_nombre_key unique (nombre);",
      "exception when duplicate_table then null; when duplicate_object then null; end $$;",
      "insert into proveedores (nombre, pais_origen, moneda) values ('AIRNOVA INDUSTRIAL SPA','Alemania','EUR') on conflict (nombre) do nothing;",
      "","-- Sucursales"]
for cod,nom,tipo,reg in SUC:
    L.append(f"insert into sucursales (codigo,nombre,tipo,region) values ('{cod}','{esc(nom)}','{tipo}','{esc(reg)}') on conflict (codigo) do nothing;")
L += ["","-- Bodega principal por sucursal"]
for cod,nom,tipo,reg in SUC:
    L.append(f"insert into bodegas (sucursal_id,codigo,nombre) select id,'BOD-{cod}','Bodega {esc(nom)}' from sucursales where codigo='{cod}' on conflict (sucursal_id,codigo) do nothing;")
L += ["",f"-- Productos ({len(prod)})"]
PROV="(select id from proveedores where nombre='AIRNOVA INDUSTRIAL SPA' limit 1)"
for p in prod:
    serie = "true" if p["requiere_serie"].strip().upper()=="SI" else "false"
    cat_sq=f"(select id from categorias where nombre='{esc(p['categoria'])}' limit 1)"
    L.append(
      "insert into productos (sku,codigo_barra,nombre,categoria_id,proveedor_id,unidad_medida,"
      "precio_venta_clp,costo_clp,moneda_compra,requiere_serie,stock_minimo,punto_reorden) select "
      f"'{esc(p['sku'])}','{esc(p['codigo_barra'])}','{esc(p['nombre'])}',{cat_sq},{PROV},"
      f"'{esc(p['unidad_medida'])}',{int(p['precio_venta_clp'])},{int(p['costo_clp'])},'EUR',{serie},"
      f"{random.randint(2,6)},{random.randint(6,14)} on conflict (sku) do nothing;")
L += ["","-- Inventario inicial: stock aleatorio en la bodega de Casa Matriz",
      "insert into inventario (producto_id,bodega_id,cantidad,ubicacion_fisica) "
      "select pr.id, b.id, (floor(random()*40)+5)::int, "
      "'P'||(floor(random()*20)+1)::text||'-R'||(floor(random()*8)+1)::text "
      "from productos pr cross join bodegas b where b.codigo='BOD-SCL' on conflict (producto_id,bodega_id) do nothing;",
      "","commit;"]
open(os.path.join(ROOT,"db/seed.sql"),"w",encoding="utf-8").write("\n".join(L)+"\n")
print("seed.sql regenerado:", len(prod), "productos")
