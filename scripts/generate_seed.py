# -*- coding: utf-8 -*-
"""
Control Logístico K — Generador de seed (productos + ventas + proyección)
Reproducible (seed fija). Genera CSVs, seed.sql (catálogo) y stats de verificación.
Todos los montos en CLP enteros (el peso chileno no usa decimales).
"""
import csv, random, math, datetime as dt, json, os

random.seed(42)
OUT = os.path.dirname(os.path.abspath(__file__))

# ----------------------------------------------------------------------
# 1) CATÁLOGO DE PRODUCTOS  (nombres reales de familias Airnova)
# ----------------------------------------------------------------------
# (codigo_cat, nombre_categoria, cost_ratio, precio_min, precio_max, [modelos])
CAT = []

def cat(code, nombre, cost_ratio, pmin, pmax, prefix, modelos):
    CAT.append(dict(code=code, nombre=nombre, cost_ratio=cost_ratio,
                    pmin=pmin, pmax=pmax, prefix=prefix, modelos=modelos))

cat("CT", "Compresores de Tornillo", 0.70, 3_000_000, 165_000_000, "Compresor de tornillo AIRNOVA",
    ["SX 3","SX 4","SX 6","SM 8","SM 10","SM 13","SM 15","SK 22","SK 25","SK 26",
     "ASK 28","ASK 34","ASK 40","ASD 40","ASD 50","ASD 60","BSD 65","BSD 75","BSD 83",
     "CSD 85","CSD 105","CSD 125","CSDX 140","CSDX 165","DSD 175","DSD 205","DSD 240",
     "DSDX 305","ESD 350","ESD 445","FSD 475","FSD 575","HSD 660","HSD 782","HSD 855",
     "ASD 50 SFC","BSD 75 SFC","CSD 105 SFC","DSD 205 SFC","FSD 575 SFC",
     "SM 10 T","SK 22 T","ASK 34 T","ASD 50 T"])

cat("CP", "Compresores de Pistón", 0.68, 900_000, 12_000_000, "Compresor de pistón AIRNOVA",
    ["Premium 250/24W","Premium 350/40W","Premium 450/90D","Premium 660/90D",
     "NOVACOMP EPC 340","NOVACOMP EPC 440","NOVACOMP EPC 550-100","NOVACOMP EPC 750-350",
     "KCT 230","KCT 420"])

cat("CM", "Compresores Portátiles", 0.72, 14_000_000, 95_000_000, "Compresor portátil AIRNOVA NOVAMOVIL",
    ["M13","M17","M27","M31","M50","M57","M59","M82","M100","M114","M125","M171","M235","M255"])

cat("SF", "Secadores Frigoríficos", 0.66, 1_800_000, 26_000_000, "Secador frigorífico AIRNOVA NOVADRY",
    ["TA 5","TA 8","TA 11","TB 19","TB 26","TC 36","TC 44","TD 61","TE 91","TF 174","TF 230",
     "TG 340","TG 420","TG 520","TG 730"])

cat("SA", "Secadores por Adsorción", 0.66, 3_500_000, 32_000_000, "Secador por adsorción AIRNOVA",
    ["DC 12","DC 17","DC 25","DC 33","DC 46","KAD 40","KAD 70","KAD 110","KED 240","i.HOC 250"])

cat("SO", "Sopladores", 0.70, 5_500_000, 90_000_000, "Soplador AIRNOVA",
    ["NOVABLOW 11","NOVABLOW 21","NOVABLOW 31","NOVABLOW 42","NOVABLOW 51","NOVABLOW 61","NOVABLOW 71",
     "COMPACT 100","COMPACT 200","COMPACT 300","CBS 121","DBS 221","EBS 410","FBS 620",
     "FBS 720","HBS 1600"])

cat("FT", "Filtros y Tratamiento de Aire", 0.55, 180_000, 2_400_000, "",
    ["Filtro KE 34 KB","Filtro KE 34 KC","Filtro KE 68 KB","Filtro KE 68 KC","Filtro KE 91 KD",
     "Filtro KE 142 KE","Filtro KE 201 KOR","Filtro KE 251 KOX","Filtro KE 351 KOC",
     "Filtro KE 451 KB","Prefiltro KA 68","Microfiltro KD 142","Filtro de carbón activado KOC 201",
     "Filtro estéril KES 91","Separador ciclónico ZK 47","Purificador de aire KP 200"])

cat("GC", "Gestión de Condensados", 0.58, 220_000, 3_200_000, "",
    ["ECO-DRAIN 31","ECO-DRAIN 32","ECO-DRAIN 33","ECO-DRAIN 34",
     "AQUAMAT CF 3","AQUAMAT CF 9","AQUAMAT CF 19","AQUAMAT CF 75"])

cat("CG", "Controladores y Gestión", 0.62, 900_000, 12_000_000, "",
    ["NOVA AIR MANAGER 4.0","NOVA CONTROL 2","NOVA CONTROL SMART","NOVA NETWORK",
     "AIRNOVA B8-Gateway"])

cat("EA", "Estanques de Aire", 0.64, 380_000, 6_500_000, "Estanque acumulador AIRNOVA",
    ["250 L 11 bar","500 L 11 bar","750 L 11 bar","1000 L 11 bar","1500 L 16 bar",
     "2000 L 11 bar","3000 L 16 bar","5000 L 11 bar","500 L inox 16 bar"])

cat("BV", "Bombas de Vacío", 0.70, 7_000_000, 62_000_000, "Bomba de vacío AIRNOVA",
    ["ASV 40","BSV 65","CSV 105","DSV 205","FSV 575","VE 100"])

cat("BO", "Boosters", 0.70, 9_000_000, 42_000_000, "Booster AIRNOVA",
    ["DN 2","N 351-G","N 502-G","CN C"])

cat("LU", "Lubricantes y Fluidos", 0.50, 45_000, 950_000, "",
    ["NOVA FLUID S-460 5 L","NOVA FLUID S-460 20 L","NOVA FLUID M-460 20 L",
     "NOVA FLUID M-460 208 L","NOVA FLUID MOL 20 L","NOVA FLUID FG-460 5 L",
     "NOVA FLUID FG-460 20 L","NOVA FLUID PLUS 20 L","Grasa NOVA 1 kg"])

RP_MODELOS = [
    "Elemento filtrante de aire ASD/BSD","Elemento filtrante de aire CSD/DSD","Elemento filtrante de aire SK/SM",
    "Cartucho separador de aceite ASD","Cartucho separador de aceite CSD","Cartucho separador de aceite DSD",
    "Filtro de aceite compresor","Kit de mantención 1000 h","Kit de mantención 3000 h","Kit de mantención 6000 h",
    "Kit de mantención 9000 h","Correa de transmisión Poly-V","Válvula de admisión","Kit válvula de admisión",
    "Válvula de presión mínima","Válvula de retención","Válvula termostática","Termostato de aceite",
    "Sensor de temperatura PT100","Sensor de presión","Transductor de presión","Manguera flexible de aire",
    "Acople rápido 1/2\"","Acople rápido 3/4\"","Regulador de presión","Manómetro glicerina 16 bar",
    "Enfriador de aceite (radiador)","Ventilador de refrigeración","Motor eléctrico repuesto","Contactor de potencia",
    "Relé térmico","Módulo NOVA CONTROL repuesto","Rodamiento de airend","Retén de eje","Kit de juntas airend",
    "Silenciador de admisión","Prefiltro de panel","Amortiguador antivibración","Correa dentada de distribución",
    "Polea motriz","Válvula solenoide","Kit de reparación de válvula","Bomba de condensado repuesto",
    "Elemento coalescente KB repuesto","Elemento coalescente KC repuesto","Elemento KOR repuesto",
    "Elemento KOX repuesto","Cartucho desecante","Aceite de engranajes soplador 5 L","Kit de correas soplador",
    "Filtro de succión soplador","Kit de sellos de vacío"]
cat("RP", "Repuestos y Kits de Servicio", 0.48, 18_000, 1_600_000, "", RP_MODELOS)

# --- construir productos hasta exactamente 200 ---
UMED = {"CT":"unidad","CP":"unidad","CM":"unidad","SF":"unidad","SA":"unidad","SO":"unidad",
        "FT":"unidad","GC":"unidad","CG":"unidad","EA":"unidad","BV":"unidad","BO":"unidad",
        "LU":"litro","RP":"unidad"}
PROVEEDOR = "AIRNOVA INDUSTRIAL SPA"  # importados de Alemania

def ean13(n):
    """Genera EAN-13 chileno (prefijo 780) con dígito verificador válido."""
    base = "780" + f"{n:09d}"          # 12 dígitos
    s = sum((1 if i % 2 == 0 else 3) * int(d) for i, d in enumerate(base))
    check = (10 - s % 10) % 10
    return base + str(check)

productos = []
seq_global = 0
TARGET = 200
# repartir: todas las categorías completas salvo RP que se recorta para cerrar en 200
fixed = [c for c in CAT if c["code"] != "RP"]
n_fixed = sum(len(c["modelos"]) for c in fixed)          # 150
n_rp = TARGET - n_fixed                                   # 50
for c in CAT:
    modelos = c["modelos"] if c["code"] != "RP" else c["modelos"][:n_rp]
    m = len(modelos)
    for i, modelo in enumerate(modelos):
        seq_global += 1
        cseq = i + 1
        # precio: asciende dentro de la categoría (modelo chico -> barato) + ruido
        frac = (i / (m - 1)) if m > 1 else 0.5
        precio = c["pmin"] + (c["pmax"] - c["pmin"]) * (frac ** 1.15)
        precio *= random.uniform(0.93, 1.07)
        # redondeo comercial
        if precio >= 1_000_000: precio = round(precio / 10_000) * 10_000
        else: precio = round(precio / 500) * 500
        precio = int(precio)
        costo = int(round(precio * c["cost_ratio"] * random.uniform(0.96, 1.04)))
        nombre = (c["prefix"] + " " + modelo).strip() if c["prefix"] else modelo
        sku = f"ANV-{c['code']}-{cseq:03d}"
        productos.append(dict(
            sku=sku, codigo_barra=ean13(seq_global), nombre=nombre,
            categoria=c["nombre"], categoria_code=c["code"],
            unidad=UMED[c["code"]], precio=precio, costo=costo,
            requiere_serie=(c["code"] in ("CT","CP","CM","SO","BV","BO")),
            proveedor=PROVEEDOR, pais="Alemania"))

assert len(productos) == 200, len(productos)
sku_set = {p["sku"] for p in productos}
assert len(sku_set) == 200, "SKU duplicado"
assert len({p["codigo_barra"] for p in productos}) == 200, "EAN duplicado"

# ----------------------------------------------------------------------
# 2) SUCURSALES Y ÁREAS
# ----------------------------------------------------------------------
SUCURSALES = [  # (codigo, nombre, tipo, region, peso_ventas)
    ("SCL", "Casa Matriz Santiago", "central", "Metropolitana", 0.40),
    ("CCP", "Sucursal Concepción",  "region",  "Biobío",        0.15),
    ("ANF", "Sucursal Antofagasta", "region",  "Antofagasta",   0.14),
    ("VAP", "Sucursal Viña del Mar","region",  "Valparaíso",    0.12),
    ("PMC", "Sucursal Puerto Montt","region",  "Los Lagos",     0.10),
    ("IQQ", "Sucursal Iquique",     "region",  "Tarapacá",      0.09),
]
AREAS = [  # (tipo_area, peso)  -> devolucion se maneja aparte
    ("venta_directa", 0.46),
    ("agente_region", 0.28),
    ("mantencion",    0.14),
    ("aereo",         0.12),
]
DEVOL_RATE = 0.05        # 5% de las ventas brutas
GROWTH_2026 = 1.07       # +7% de run-rate vs 2025

# estacionalidad mensual (Ene..Dic) — verano/fiestas bajan, cierre de año sube
SEAS = [0.85,0.78,1.02,1.00,1.06,1.10,1.05,1.04,0.90,1.12,1.16,1.32]
seas_sum = sum(SEAS)
SEAS_N = [w/seas_sum for w in SEAS]          # normalizado, suma 1

def weekday_factor(d):
    wd = d.weekday()                          # 0=lunes
    if wd < 5: return random.uniform(0.9, 1.1)
    if wd == 5: return random.uniform(0.25, 0.45)   # sábado
    return random.uniform(0.02, 0.08)               # domingo

# ----------------------------------------------------------------------
# 3) VENTAS DIARIAS  (por día × sucursal × área)  con devoluciones
# ----------------------------------------------------------------------
NET_2025 = 30_000_000_000
GROSS_2025 = round(NET_2025 / (1 - DEVOL_RATE))     # bruto tal que neto=30.000M

def month_days(year, month):
    if month == 12: nxt = dt.date(year+1,1,1)
    else: nxt = dt.date(year, month+1, 1)
    return (nxt - dt.date(year, month, 1)).days

def gen_daily_weights(year, months):
    """Devuelve dict fecha->peso_bruto (no normalizado)."""
    w = {}
    for m in months:
        for day in range(1, month_days(year, m)+1):
            d = dt.date(year, m, day)
            w[d] = SEAS_N[m-1] / month_days(year, m) * weekday_factor(d)
    return w

ventas_rows = []   # fecha, año, mes, sucursal, tipo_area, monto_clp, es_devolucion

def emit_year(year, months, gross_target):
    w = gen_daily_weights(year, months)
    tot = sum(w.values())
    for d, wd in w.items():
        day_gross = gross_target * wd / tot
        if day_gross < 5000:   # podar ruido de fin de semana
            continue
        for scod, sname, stipo, sreg, sw in SUCURSALES:
            s_amount = day_gross * sw
            for area, aw in AREAS:
                amt = int(round(s_amount * aw * random.uniform(0.8, 1.2)))
                if amt < 1000: continue
                ventas_rows.append([d.isoformat(), year, d.month, scod, area, amt, False])
            # devolución del día/sucursal (negativa)
            dev = int(round(s_amount * DEVOL_RATE * random.uniform(0.6, 1.4)))
            if dev >= 1000:
                ventas_rows.append([d.isoformat(), year, d.month, scod, "devolucion", -dev, True])

# 2025 completo
emit_year(2025, range(1,13), GROSS_2025)

# 2026 hasta el 13 de julio (fecha actual), con crecimiento de run-rate
TODAY = dt.date(2026,7,13)
# fracción estacional del año transcurrida hasta hoy
frac_ytd = sum(SEAS_N[m-1] for m in range(1,7)) + SEAS_N[6]*(TODAY.day/month_days(2026,7))
GROSS_2026_FULL = round(GROSS_2025 * GROWTH_2026)
GROSS_2026_YTD = round(GROSS_2026_FULL * frac_ytd)

# generar 2026: enero-junio completos + julio parcial (1..13)
w2026 = gen_daily_weights(2026, range(1,7))
# julio parcial
for day in range(1, TODAY.day+1):
    d = dt.date(2026,7,day)
    w2026[d] = SEAS_N[6] / month_days(2026,7) * weekday_factor(d)
tot26 = sum(w2026.values())
for d, wd in w2026.items():
    day_gross = GROSS_2026_YTD * wd / tot26
    if day_gross < 5000: continue
    for scod, sname, stipo, sreg, sw in SUCURSALES:
        s_amount = day_gross * sw
        for area, aw in AREAS:
            amt = int(round(s_amount * aw * random.uniform(0.8,1.2)))
            if amt < 1000: continue
            ventas_rows.append([d.isoformat(), 2026, d.month, scod, area, amt, False])
        dev = int(round(s_amount * DEVOL_RATE * random.uniform(0.6,1.4)))
        if dev >= 1000:
            ventas_rows.append([d.isoformat(), 2026, d.month, scod, "devolucion", -dev, True])

# ----------------------------------------------------------------------
# 4) MIX POR PRODUCTO  (participación de ingresos por producto/año)
# ----------------------------------------------------------------------
CAT_REV_W = {"CT":0.34,"CM":0.12,"CP":0.05,"SF":0.09,"SA":0.05,"SO":0.10,"FT":0.04,
             "GC":0.02,"CG":0.03,"EA":0.03,"BV":0.05,"BO":0.02,"LU":0.02,"RP":0.04}
sw = sum(CAT_REV_W.values())
CAT_REV_W = {k:v/sw for k,v in CAT_REV_W.items()}

# atractivo por producto (lognormal) dentro de su categoría
for p in productos:
    p["_attr"] = random.lognormvariate(0, 0.5)

def product_mix(year, gross_year):
    # monto objetivo por categoría
    by_cat = {}
    for p in productos:
        by_cat.setdefault(p["categoria_code"], []).append(p)
    rows = []
    for code, plist in by_cat.items():
        cat_target = gross_year * CAT_REV_W[code]
        tot_attr = sum(p["_attr"] for p in plist)
        for p in plist:
            monto = cat_target * p["_attr"] / tot_attr
            unidades = max(1, round(monto / p["precio"]))
            monto_real = unidades * p["precio"]
            rows.append([year, p["sku"], p["nombre"], p["categoria"], unidades, monto_real])
    return rows

mix_rows = product_mix(2025, GROSS_2025) + product_mix(2026, GROSS_2026_YTD)

# ----------------------------------------------------------------------
# 5) PROYECCIÓN resto de 2026  (modelo estacional)
# ----------------------------------------------------------------------
net_2026_ytd = sum(r[5] for r in ventas_rows if r[1]==2026)
full_2026_net = round(net_2026_ytd / frac_ytd)
proj_rows = []   # mes, tipo(real/proyeccion), monto_neto_clp
# reales por mes 2026
real_by_month = {}
for r in ventas_rows:
    if r[1]==2026:
        real_by_month[r[2]] = real_by_month.get(r[2],0) + r[5]
for m in range(1,13):
    if m < 7:
        proj_rows.append([m, "real", real_by_month.get(m,0)])
    elif m == 7:
        real_jul = real_by_month.get(7,0)
        # proyectar el resto de julio (14..31)
        full_jul = full_2026_net * SEAS_N[6]
        proj_rows.append([7, "real", real_jul])
        proj_rows.append([7, "proyeccion", max(0, round(full_jul - real_jul))])
    else:
        proj_rows.append([m, "proyeccion", round(full_2026_net * SEAS_N[m-1])])

# ----------------------------------------------------------------------
# 6) ESCRIBIR CSVs
# ----------------------------------------------------------------------
def wcsv(name, header, rows):
    with open(os.path.join(OUT,name),"w",newline="",encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(header); w.writerows(rows)

wcsv("productos.csv",
     ["sku","codigo_barra","nombre","categoria","unidad_medida","precio_venta_clp","costo_clp",
      "margen_pct","requiere_serie","proveedor","pais_origen"],
     [[p["sku"],p["codigo_barra"],p["nombre"],p["categoria"],p["unidad"],p["precio"],p["costo"],
       round((p["precio"]-p["costo"])/p["precio"]*100,1),
       "SI" if p["requiere_serie"] else "NO",p["proveedor"],p["pais"]] for p in productos])

wcsv("ventas_diarias.csv",
     ["fecha","anio","mes","sucursal","tipo_area","monto_clp","es_devolucion"], ventas_rows)

wcsv("ventas_por_producto.csv",
     ["anio","sku","nombre","categoria","unidades","monto_clp"], mix_rows)

# resumen mensual 2025 vs 2026
res = {}
for r in ventas_rows:
    res.setdefault((r[1],r[2]),0); res[(r[1],r[2])] += r[5]
resumen = [[y,m,res.get((y,m),0)] for y in (2025,2026) for m in range(1,13) if (y,m) in res]
wcsv("resumen_mensual.csv", ["anio","mes","monto_neto_clp"], resumen)

wcsv("proyeccion_2026.csv", ["mes","tipo","monto_neto_clp"], proj_rows)

# ----------------------------------------------------------------------
# 7) SEED.SQL  (catálogo + referencia)  — compatible con schema.sql
# ----------------------------------------------------------------------
def esc(s): return str(s).replace("'","''")
lines = ["-- Seed de catálogo y referencia — Control Logístico K",
         "-- Ejecutar DESPUÉS de schema.sql", "begin;", ""]
lines.append("-- Categorías")
for c in CAT:
    lines.append(f"insert into categorias (nombre) values ('{esc(c['nombre'])}') on conflict do nothing;")
lines.append("\n-- Proveedor")
lines.append("insert into proveedores (nombre, pais_origen, moneda) values "
             "('AIRNOVA INDUSTRIAL SPA','Alemania','EUR') on conflict do nothing;")
lines.append("\n-- Sucursales")
for scod,sname,stipo,sreg,_ in SUCURSALES:
    lines.append(f"insert into sucursales (codigo,nombre,tipo,region) values "
                 f"('{scod}','{esc(sname)}','{stipo}','{esc(sreg)}') on conflict (codigo) do nothing;")
lines.append("\n-- Bodega principal por sucursal")
for scod,sname,stipo,sreg,_ in SUCURSALES:
    lines.append(f"insert into bodegas (sucursal_id,codigo,nombre) select id,'BOD-{scod}','Bodega {esc(sname)}' "
                 f"from sucursales where codigo='{scod}' on conflict do nothing;")
lines.append("\n-- Productos (200)")
for p in productos:
    lines.append(
        "insert into productos (sku,codigo_barra,nombre,categoria_id,proveedor_id,unidad_medida,"
        "precio_venta_clp,costo_clp,moneda_compra,requiere_serie,stock_minimo,punto_reorden) "
        f"select '{p['sku']}','{p['codigo_barra']}','{esc(p['nombre'])}',"
        f"(select id from categorias where nombre='{esc(p['categoria'])}'),"
        "(select id from proveedores where nombre='AIRNOVA INDUSTRIAL SPA'),"
        f"'{p['unidad']}',{p['precio']},{p['costo']},'EUR',{str(p['requiere_serie']).lower()},"
        f"{random.randint(2,6)},{random.randint(6,14)} on conflict (sku) do nothing;")
lines.append("\n-- Inventario inicial: stock aleatorio del producto en la bodega de Casa Matriz")
lines.append(
    "insert into inventario (producto_id,bodega_id,cantidad,ubicacion_fisica) "
    "select pr.id, b.id, (floor(random()*40)+5)::int, "
    "'P'||(floor(random()*20)+1)::text||'-R'||(floor(random()*8)+1)::text "
    "from productos pr cross join bodegas b where b.codigo='BOD-SCL' on conflict do nothing;")
lines.append("\ncommit;")
with open(os.path.join(OUT,"seed.sql"),"w",encoding="utf-8") as f:
    f.write("\n".join(lines))

# ----------------------------------------------------------------------
# 8) VERIFICACIÓN
# ----------------------------------------------------------------------
net25 = sum(r[5] for r in ventas_rows if r[1]==2025)
gross25 = sum(r[5] for r in ventas_rows if r[1]==2025 and not r[6])
dev25 = -sum(r[5] for r in ventas_rows if r[1]==2025 and r[6])
net26 = sum(r[5] for r in ventas_rows if r[1]==2026)
proj_total = sum(r[2] for r in proj_rows)

stats = {
 "productos": len(productos),
 "sku_unicos": len(sku_set),
 "filas_ventas_diarias": len(ventas_rows),
 "filas_mix_producto": len(mix_rows),
 "VENTAS 2025 bruto": gross25,
 "VENTAS 2025 devoluciones": dev25,
 "VENTAS 2025 NETO": net25,
 "VENTAS 2026 YTD NETO (a jul-13)": net26,
 "2026 full-year proyectado NETO": full_2026_net,
 "crecimiento 2026 vs 2025": round(full_2026_net/net25,3),
 "proyeccion total 12 meses (check ~ full_year)": proj_total,
 "precio_min": min(p["precio"] for p in productos),
 "precio_max": max(p["precio"] for p in productos),
}
print(json.dumps(stats, indent=2, ensure_ascii=False))
print("\nProyección mensual 2026 (real vs proyección):")
by_m = {}
for m,t,v in proj_rows: by_m.setdefault(m,{})[t]=by_m.setdefault(m,{}).get(t,0)+v
for m in range(1,13):
    d = by_m.get(m,{})
    print(f"  {m:02d}  real={d.get('real',0):>14,}  proy={d.get('proyeccion',0):>14,}")
