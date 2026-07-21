# -*- coding: utf-8 -*-
"""Construye el workbook de revisión Control Logístico K a partir de los CSV."""
import csv, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.chart import LineChart, BarChart, Reference

OUT = os.path.dirname(os.path.abspath(__file__))
def rd(name):
    with open(os.path.join(OUT,name),encoding="utf-8") as f:
        return list(csv.reader(f))

prod = rd("productos.csv")
resumen = rd("resumen_mensual.csv")
proy = rd("proyeccion_2026.csv")
mix = rd("ventas_por_producto.csv")

# ---- estilos ----
YEL = "FFCB05"; GREY = "3F3F3F"; LGREY = "F2F2F2"
F = "Arial"
hfont = Font(name=F, bold=True, color="1A1A1A", size=11)
hfill = PatternFill("solid", fgColor=YEL)
title = Font(name=F, bold=True, size=16, color="1A1A1A")
sub   = Font(name=F, size=10, color="595959")
kpi_lbl = Font(name=F, size=10, color="595959")
kpi_val = Font(name=F, bold=True, size=14, color="1A1A1A")
thin = Side(style="thin", color="D9D9D9")
border = Border(left=thin,right=thin,top=thin,bottom=thin)
CLP = '$#,##0'
MESES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"]

wb = Workbook()

def styleheader(ws, row, ncols):
    for c in range(1,ncols+1):
        cell = ws.cell(row=row, column=c)
        cell.font = hfont; cell.fill = hfill; cell.border = border
        cell.alignment = Alignment(horizontal="center", vertical="center")

# ============================================================ RESUMEN
ws = wb.active; ws.title = "Resumen"
ws.sheet_view.showGridLines = False
ws["A1"] = "CONTROL LOGÍSTICO K"; ws["A1"].font = title
ws["A2"] = "Resumen de ventas y proyección · datos de demostración (CLP)"; ws["A2"].font = sub

# tabla mensual 2025 vs 2026
r25 = {int(m):int(v) for _,m,v in resumen[1:] if _=="2025" }
r26 = {int(m):int(v) for a,m,v in resumen[1:] if a=="2026" }
ws["A4"] = "Ventas netas por mes"; ws["A4"].font = Font(name=F,bold=True,size=12)
hdr_row = 5
for j,h in enumerate(["Mes","2025","2026"]):
    ws.cell(row=hdr_row,column=1+j,value=h)
styleheader(ws, hdr_row, 3)
for i in range(12):
    rr = hdr_row+1+i
    ws.cell(row=rr,column=1,value=MESES[i]).font = Font(name=F)
    c25 = ws.cell(row=rr,column=2,value=r25.get(i+1,0)); c25.number_format=CLP; c25.font=Font(name=F)
    v26 = r26.get(i+1,None)
    c26 = ws.cell(row=rr,column=3,value=(v26 if v26 is not None else None)); c26.number_format=CLP; c26.font=Font(name=F)
    for c in range(1,4): ws.cell(row=rr,column=c).border=border
# totales (fórmulas)
tr = hdr_row+13
ws.cell(row=tr,column=1,value="TOTAL").font=Font(name=F,bold=True)
t25 = ws.cell(row=tr,column=2,value=f"=SUM(B{hdr_row+1}:B{hdr_row+12})"); t25.number_format=CLP; t25.font=Font(name=F,bold=True)
t26 = ws.cell(row=tr,column=3,value=f"=SUM(C{hdr_row+1}:C{hdr_row+12})"); t26.number_format=CLP; t26.font=Font(name=F,bold=True)
for c in range(1,4):
    ws.cell(row=tr,column=c).fill=PatternFill("solid",fgColor=LGREY); ws.cell(row=tr,column=c).border=border

# KPIs (a la derecha)
gross25 = 31550861662; dev25 = 1581172566; net25 = 29969689096
net26ytd = 16163929801; full26 = 32067581624
kpis = [("Ventas brutas 2025",gross25),("Devoluciones 2025",-dev25),
        ("Ventas NETAS 2025",net25),("Ventas netas 2026 (YTD 13-jul)",net26ytd),
        ("Proyección NETA 2026 (año)",full26),("Crecimiento 2026 vs 2025","=E14/E10-1")]
ws["E4"]="Indicadores"; ws["E4"].font=Font(name=F,bold=True,size=12)
for i,(lbl,val) in enumerate(kpis):
    rr=5+i*2
    ws.cell(row=rr,column=5,value=lbl).font=kpi_lbl
    vc=ws.cell(row=rr+1,column=5,value=val)
    if isinstance(val,str): vc.number_format='0.0%'
    else: vc.number_format=CLP
    vc.font=kpi_val
ws.cell(row=5+2, column=5)  # noop
# nota
ws.cell(row=22,column=5,value="Nota: 2026 hasta 13-jul es real; ago–dic es proyección estacional.").font=sub

# gráfico línea 2025 vs 2026
chart = LineChart(); chart.title="Ventas netas mensuales: 2025 vs 2026"
chart.height=7.5; chart.width=16
data = Reference(ws, min_col=2, max_col=3, min_row=hdr_row, max_row=hdr_row+12)
cats = Reference(ws, min_col=1, min_row=hdr_row+1, max_row=hdr_row+12)
chart.add_data(data, titles_from_data=True); chart.set_categories(cats)
chart.y_axis.numFmt='#,##0'; chart.y_axis.majorGridlines=None
ws.add_chart(chart,"A20")

ws.column_dimensions["A"].width=8
for col in "BC": ws.column_dimensions[col].width=18
ws.column_dimensions["D"].width=3
ws.column_dimensions["E"].width=30

# ============================================================ PROYECCIÓN
ws2 = wb.create_sheet("Proyección 2026")
ws2.sheet_view.showGridLines=False
ws2["A1"]="Proyección 2026 — real vs proyección (CLP)"; ws2["A1"].font=title
real={} ; pj={}
for m,t,v in proy[1:]:
    if t=="real": real[int(m)]=real.get(int(m),0)+int(v)
    else: pj[int(m)]=pj.get(int(m),0)+int(v)
for j,h in enumerate(["Mes","Real","Proyección","Total mes"]):
    ws2.cell(row=3,column=1+j,value=h)
styleheader(ws2,3,4)
for i in range(12):
    rr=4+i
    ws2.cell(row=rr,column=1,value=MESES[i]).font=Font(name=F)
    a=ws2.cell(row=rr,column=2,value=real.get(i+1,0)); a.number_format=CLP; a.font=Font(name=F)
    b=ws2.cell(row=rr,column=3,value=pj.get(i+1,0)); b.number_format=CLP; b.font=Font(name=F)
    tot=ws2.cell(row=rr,column=4,value=f"=B{rr}+C{rr}"); tot.number_format=CLP; tot.font=Font(name=F,bold=True)
    for c in range(1,5): ws2.cell(row=rr,column=c).border=border
tr2=16
ws2.cell(row=tr2,column=1,value="TOTAL").font=Font(name=F,bold=True)
for col,letter in [(2,"B"),(3,"C"),(4,"D")]:
    cc=ws2.cell(row=tr2,column=col,value=f"=SUM({letter}4:{letter}15)"); cc.number_format=CLP; cc.font=Font(name=F,bold=True)
    cc.fill=PatternFill("solid",fgColor=LGREY); cc.border=border
ws2.cell(row=tr2,column=1).fill=PatternFill("solid",fgColor=LGREY); ws2.cell(row=tr2,column=1).border=border

bar=BarChart(); bar.type="col"; bar.grouping="stacked"; bar.overlap=100
bar.title="2026: real (ene–jul) + proyección (jul–dic)"; bar.height=8; bar.width=17
d=Reference(ws2,min_col=2,max_col=3,min_row=3,max_row=15)
ccat=Reference(ws2,min_col=1,min_row=4,max_row=15)
bar.add_data(d,titles_from_data=True); bar.set_categories(ccat)
bar.y_axis.numFmt='#,##0'
ws2.add_chart(bar,"F3")
ws2.column_dimensions["A"].width=8
for col in "BCD": ws2.column_dimensions[col].width=18

# ============================================================ PRODUCTOS
ws3 = wb.create_sheet("Productos")
ws3.sheet_view.showGridLines=False
hdrs = ["SKU","Código de barra","Nombre","Categoría","Unidad","Precio venta (CLP)","Costo (CLP)","Margen %","Serie","Proveedor","Origen"]
for j,h in enumerate(hdrs): ws3.cell(row=1,column=1+j,value=h)
styleheader(ws3,1,len(hdrs))
for i,row in enumerate(prod[1:],start=2):
    sku,ean,nombre,cate,um,precio,costo,margen,serie,prov,pais = row
    vals=[sku,ean,nombre,cate,um,int(precio),int(costo),None,serie,prov,pais]
    for j,v in enumerate(vals,start=1):
        c=ws3.cell(row=i,column=j,value=v); c.font=Font(name=F,size=10); c.border=border
    ws3.cell(row=i,column=6).number_format=CLP
    ws3.cell(row=i,column=7).number_format=CLP
    mc=ws3.cell(row=i,column=8,value=f"=(F{i}-G{i})/F{i}"); mc.number_format='0.0%'; mc.font=Font(name=F,size=10); mc.border=border
widths=[13,16,42,26,9,18,16,10,7,26,10]
for j,w in enumerate(widths,start=1): ws3.column_dimensions[get_column_letter(j)].width=w
ws3.freeze_panes="A2"; ws3.auto_filter.ref=f"A1:K{len(prod)}"

# ============================================================ TOP PRODUCTOS 2025
ws4 = wb.create_sheet("Top Productos 2025")
ws4.sheet_view.showGridLines=False
ws4["A1"]="Top 20 productos por ventas 2025 (CLP)"; ws4["A1"].font=title
m25=[r for r in mix[1:] if r[0]=="2025"]
m25.sort(key=lambda r:int(r[5]),reverse=True)
for j,h in enumerate(["#","SKU","Nombre","Categoría","Unidades","Ventas (CLP)"]):
    ws4.cell(row=3,column=1+j,value=h)
styleheader(ws4,3,6)
for i,r in enumerate(m25[:20],start=1):
    rr=3+i
    ws4.cell(row=rr,column=1,value=i).font=Font(name=F,size=10)
    ws4.cell(row=rr,column=2,value=r[1]).font=Font(name=F,size=10)
    ws4.cell(row=rr,column=3,value=r[2]).font=Font(name=F,size=10)
    ws4.cell(row=rr,column=4,value=r[3]).font=Font(name=F,size=10)
    ws4.cell(row=rr,column=5,value=int(r[4])).font=Font(name=F,size=10)
    vc=ws4.cell(row=rr,column=6,value=int(r[5])); vc.number_format=CLP; vc.font=Font(name=F,size=10)
    for c in range(1,7): ws4.cell(row=rr,column=c).border=border
for j,w in enumerate([5,13,42,26,12,18],start=1): ws4.column_dimensions[get_column_letter(j)].width=w

wb.save(os.path.join(OUT,"Control_Logistico_K_datos.xlsx"))
print("xlsx creado")
