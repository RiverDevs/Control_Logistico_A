# -*- coding: utf-8 -*-
"""Calcula los agregados del dashboard a partir de los CSV del seed -> agg.json"""
import csv, os, json, random
random.seed(7)
OUT=os.path.dirname(os.path.abspath(__file__))
def rd(n):
    with open(os.path.join(OUT,n),encoding="utf-8") as f: return list(csv.DictReader(f))

productos=rd("productos.csv")
ventas=rd("ventas_diarias.csv")
mix=rd("ventas_por_producto.csv")

SUC={"SCL":"Casa Matriz Santiago","CCP":"Concepción","ANF":"Antofagasta",
     "VAP":"Viña del Mar","PMC":"Puerto Montt","IQQ":"Iquique"}
AREA={"venta_directa":"Venta directa (140)","agente_region":"Agentes región (180)",
      "mantencion":"Mantención (240)","aereo":"Aéreo urgente (220)","devolucion":"Devoluciones (200)"}
MESES=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"]

def num(x): return int(x)

# ---- series mensuales netas ----
m2025=[0]*12; m2026=[0]*12
por_suc={k:0 for k in SUC}; por_area={k:0 for k in AREA}; devol_suc={k:0 for k in SUC}
for r in ventas:
    y=int(r["anio"]); mo=int(r["mes"])-1; amt=num(r["monto_clp"])
    if y==2025:
        m2025[mo]+=amt
        por_suc[r["sucursal"]]+=amt
        por_area[r["tipo_area"]]+=amt
        if r["es_devolucion"]=="True": devol_suc[r["sucursal"]]+= -amt
    elif y==2026:
        m2026[mo]+=amt

# ---- proyección ----
proy=rd("proyeccion_2026.csv")
preal=[0]*12; pproj=[0]*12
for r in proy:
    mo=int(r["mes"])-1
    if r["tipo"]=="real": preal[mo]+=num(r["monto_neto_clp"])
    else: pproj[mo]+=num(r["monto_neto_clp"])

# ---- KPIs ----
net2025=sum(m2025); net2026=sum(m2026)
gross2025=sum(num(r["monto_clp"]) for r in ventas if r["anio"]=="2025" and r["es_devolucion"]=="False")
devol2025=gross2025-net2025
full2026=sum(preal)+sum(pproj)
growth=full2026/net2025-1

# ---- margen por categoría (ponderado por ventas 2025) ----
costo={p["sku"]:int(p["costo_clp"]) for p in productos}
precio={p["sku"]:int(p["precio_venta_clp"]) for p in productos}
cat_rev={}; cat_cost={}
for r in mix:
    if r["anio"]!="2025": continue
    u=int(r["unidades"]); sku=r["sku"]; cat=r["categoria"]
    cat_rev[cat]=cat_rev.get(cat,0)+u*precio[sku]
    cat_cost[cat]=cat_cost.get(cat,0)+u*costo[sku]
margen_cat=[]
tot_rev=sum(cat_rev.values()); tot_cost=sum(cat_cost.values())
for cat in sorted(cat_rev,key=lambda c:cat_rev[c],reverse=True):
    margen_cat.append({"categoria":cat,"ventas":cat_rev[cat],
                       "margen_pct":round((cat_rev[cat]-cat_cost[cat])/cat_rev[cat]*100,1)})
margen_prom=round((tot_rev-tot_cost)/tot_rev*100,1)

# ---- top productos 2025 ----
m25=[r for r in mix if r["anio"]=="2025"]
m25.sort(key=lambda r:int(r["monto_clp"]),reverse=True)
top=[{"sku":r["sku"],"nombre":r["nombre"],"cat":r["categoria"],
      "unidades":int(r["unidades"]),"monto":int(r["monto_clp"])} for r in m25[:10]]

# ---- stock crítico (simulado: algunos productos bajo mínimo) ----
crit=[]
for p in random.sample(productos,7):
    mn=random.randint(4,8); st=random.randint(0,mn-1)
    crit.append({"sku":p["sku"],"nombre":p["nombre"],"stock":st,"minimo":mn,
                 "bodega":"BOD-SCL"})
crit.sort(key=lambda x:x["stock"])

# ---- solicitudes RL de ejemplo ----
ESTADOS=["pendiente","en_picking","preparado","despachado","entregado","cerrado"]
PREF={"140":"venta_directa","180":"agente_region","200":"devolucion","220":"aereo","240":"mantencion"}
rls=[]
random.seed(11)
for i in range(14):
    pref=random.choice(list(PREF))
    code=pref+"".join(str(random.randint(0,9)) for _ in range(12))
    est=random.choice(ESTADOS)
    prio="urgente" if pref=="220" else random.choice(["normal","normal","alta"])
    suc=random.choice(list(SUC))
    nlin=random.randint(1,5)
    monto=random.randint(1,40)*1_000_000
    rls.append({"rl":code,"prefijo":pref,"area":AREA[PREF[pref]],"estado":est,
                "prioridad":prio,"sucursal":SUC[suc],"lineas":nlin,"monto":monto,
                "fecha":f"2026-07-{random.randint(1,13):02d}"})

# ---- catálogo (para inventario/pistoleo) ----
cat_list=[{"sku":p["sku"],"barra":p["codigo_barra"],"nombre":p["nombre"],
           "categoria":p["categoria"],"precio":int(p["precio_venta_clp"]),
           "costo":int(p["costo_clp"]),"serie":p["requiere_serie"],
           "stock":random.randint(0,60)} for p in productos]

agg=dict(
  kpi=dict(net2025=net2025,gross2025=gross2025,devol2025=devol2025,net2026=net2026,
           full2026=full2026,growth=round(growth,4),margen=margen_prom,
           nprod=len(productos),ncritico=len(crit)),
  meses=MESES, m2025=m2025, m2026=m2026, preal=preal, pproj=pproj,
  por_suc=[{"cod":k,"nombre":SUC[k],"monto":por_suc[k]} for k in sorted(por_suc,key=lambda k:por_suc[k],reverse=True)],
  por_area=[{"area":AREA[k],"monto":por_area[k]} for k in por_area if k!="devolucion"],
  devol_suc=[{"nombre":SUC[k],"monto":devol_suc[k]} for k in sorted(devol_suc,key=lambda k:devol_suc[k],reverse=True)],
  margen_cat=margen_cat, top=top, critico=crit, rls=rls, catalogo=cat_list
)
with open(os.path.join(OUT,"agg.json"),"w",encoding="utf-8") as f:
    json.dump(agg,f,ensure_ascii=False)

print("net2025 =",f"{net2025:,}")
print("net2026ytd =",f"{net2026:,}")
print("full2026 =",f"{full2026:,}  growth={growth:.1%}")
print("margen_prom =",margen_prom,"%")
print("por_area suma =",f"{sum(por_area[k] for k in por_area if k!='devolucion'):,}")
print("agg.json bytes =", os.path.getsize(os.path.join(OUT,'agg.json')))
