# -*- coding: utf-8 -*-
"""Genera el prototipo HTML embebiendo agg.json."""
import json, os
OUT=os.path.dirname(os.path.abspath(__file__))
DATA=open(os.path.join(OUT,"agg.json"),encoding="utf-8").read()

HTML = r"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Control Logístico K — Prototipo</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js"></script>
<style>
:root{
  --yellow:#FFCB05; --yellow-d:#E6B400; --ink:#22262b; --sidebar:#23282e;
  --sidebar-2:#2c323a; --bg:#eef1f4; --card:#fff; --muted:#6b7280; --line:#e6e8ec;
  --good:#16a34a; --warn:#f59e0b; --bad:#dc2626; --blue:#2563eb;
}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',Arial,Helvetica,sans-serif;background:var(--bg);color:var(--ink);font-size:14px}
button{font-family:inherit;cursor:pointer}
.hidden{display:none!important}

/* ---------- LOGIN ---------- */
#login{position:fixed;inset:0;background:linear-gradient(135deg,#23282e,#3a4048);
  display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:50}
#login .brand{display:flex;align-items:center;gap:12px;margin-bottom:6px}
#login h1{color:#fff;font-size:30px;font-weight:800;letter-spacing:.5px}
#login p{color:#c7ccd2;margin-bottom:28px}
.logo-badge{width:46px;height:46px;background:var(--yellow);border-radius:9px;
  display:flex;align-items:center;justify-content:center;font-weight:900;color:#22262b;font-size:22px}
.roles{display:flex;gap:18px;flex-wrap:wrap;justify-content:center}
.role-card{width:230px;background:#fff;border-radius:12px;padding:22px;text-align:center;
  border:3px solid transparent;transition:.15s;box-shadow:0 8px 30px rgba(0,0,0,.25)}
.role-card:hover{transform:translateY(-4px);border-color:var(--yellow)}
.role-card .ic{width:54px;height:54px;border-radius:50%;background:#fff5cc;margin:0 auto 12px;
  display:flex;align-items:center;justify-content:center;font-size:26px}
.role-card h3{font-size:17px;margin-bottom:4px}
.role-card small{color:var(--muted)}

/* ---------- LAYOUT ---------- */
#app{display:grid;grid-template-columns:230px 1fr;min-height:100vh}
.sidebar{background:var(--sidebar);color:#cdd2d8;display:flex;flex-direction:column;position:sticky;top:0;height:100vh}
.sidebar .brand{display:flex;align-items:center;gap:10px;padding:18px 18px 14px}
.sidebar .brand b{color:#fff;font-size:16px;font-weight:800}
.sidebar .brand span{display:block;color:#9aa1a9;font-size:10.5px;font-weight:400}
.nav{flex:1;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
.nav button{display:flex;align-items:center;gap:11px;width:100%;background:none;border:0;color:#cdd2d8;
  padding:10px 12px;border-radius:8px;font-size:13.5px;text-align:left}
.nav button .i{width:18px;text-align:center}
.nav button:hover{background:var(--sidebar-2);color:#fff}
.nav button.active{background:var(--yellow);color:#22262b;font-weight:700}
.who{padding:14px 16px;border-top:1px solid #363c44}
.who .r{font-weight:700;color:#fff}.who .e{color:#9aa1a9;font-size:11px}
.who button{margin-top:10px;background:#363c44;border:0;color:#cdd2d8;padding:7px 10px;border-radius:6px;width:100%}
.who button:hover{background:#434a53;color:#fff}

.main{min-width:0}
.topbar{background:#fff;border-bottom:1px solid var(--line);padding:13px 26px;
  display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:20}
.topbar h2{font-size:19px}
.topbar .sub{color:var(--muted);font-size:12px}
.topbar .tools{display:flex;gap:10px;align-items:center}
select,.btn{border:1px solid var(--line);border-radius:8px;padding:8px 12px;background:#fff;font-size:13px}
.btn.y{background:var(--yellow);border-color:var(--yellow-d);font-weight:700}
.btn.y:hover{background:var(--yellow-d)}
.btn.ghost:hover{background:#f6f7f9}
.content{padding:22px 26px 60px}

/* ---------- CARDS / KPIs ---------- */
.kgrid{display:grid;grid-template-columns:repeat(6,1fr);gap:14px;margin-bottom:16px}
.kgrid.small{grid-template-columns:repeat(4,1fr)}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:15px 16px;position:relative;
  cursor:pointer;transition:.12s}
.kpi:hover{box-shadow:0 6px 20px rgba(20,30,50,.08);transform:translateY(-2px)}
.kpi .lbl{color:var(--muted);font-size:12px;margin-bottom:7px;display:flex;justify-content:space-between}
.kpi .val{font-size:22px;font-weight:800;letter-spacing:.2px}
.kpi .delta{font-size:12px;margin-top:6px;font-weight:600}
.kpi .bar{height:4px;border-radius:3px;background:var(--yellow);margin-top:10px}
.up{color:var(--good)} .down{color:var(--bad)} .neutral{color:var(--muted)}
.chip{display:inline-block;font-size:10.5px;padding:2px 7px;border-radius:20px;background:#eef1f4;color:#4b5563}
.kpi .drill{position:absolute;right:12px;bottom:12px;color:#c2c7cf;font-size:12px}

.row{display:grid;gap:14px;margin-bottom:14px}
.row.c2{grid-template-columns:1.55fr 1fr}
.row.c2b{grid-template-columns:1fr 1fr}
.panel{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px}
.panel h3{font-size:14.5px;margin-bottom:2px}
.panel .ph{color:var(--muted);font-size:12px;margin-bottom:12px}
.panel .hd{display:flex;justify-content:space-between;align-items:flex-start}
.link{color:var(--blue);font-size:12px;background:none;border:0}
.link:hover{text-decoration:underline}
canvas{max-width:100%}

/* ---------- ALERTS ---------- */
.alert{display:flex;align-items:center;gap:10px;border:1px solid #fde68a;
  background:#fffbeb;border-radius:10px;padding:10px 14px;margin-bottom:16px;font-size:13px}
.alert .d{width:9px;height:9px;border-radius:50%;background:var(--warn)}
.alert b{color:#92400e}

/* ---------- TABLES ---------- */
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line)}
th{color:var(--muted);font-weight:600;font-size:11.5px;text-transform:uppercase;letter-spacing:.4px}
tr:hover td{background:#fafbfc}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}
.badge{font-size:11px;padding:3px 9px;border-radius:20px;font-weight:600;display:inline-block}
.b-pendiente{background:#fef3c7;color:#92400e}.b-en_picking{background:#dbeafe;color:#1e40af}
.b-preparado{background:#e0e7ff;color:#3730a3}.b-despachado{background:#cffafe;color:#155e75}
.b-entregado{background:#dcfce7;color:#166534}.b-cerrado{background:#e5e7eb;color:#374151}
.b-urgente{background:#fee2e2;color:#991b1b}.b-alta{background:#ffedd5;color:#9a3412}.b-normal{background:#eef1f4;color:#4b5563}
.iconbtn{border:1px solid var(--line);background:#fff;border-radius:6px;padding:4px 8px;font-size:12px;margin-right:5px}
.iconbtn:hover{background:#f6f7f9}.iconbtn.del:hover{background:#fee2e2;border-color:#fecaca;color:#991b1b}
.toolsrow{display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap}
input[type=text]{border:1px solid var(--line);border-radius:8px;padding:9px 12px;font-size:13px;font-family:inherit}

/* ---------- DRAWER ---------- */
#drawer{position:fixed;top:0;right:0;height:100vh;width:440px;max-width:92vw;background:#fff;
  box-shadow:-8px 0 40px rgba(0,0,0,.18);transform:translateX(100%);transition:.22s;z-index:40;display:flex;flex-direction:column}
#drawer.open{transform:none}
#drawer .dh{padding:16px 18px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}
#drawer .dh h3{font-size:16px}
#drawer .db{padding:16px 18px;overflow:auto}
#drawer .x{border:0;background:#f1f3f5;border-radius:6px;width:30px;height:30px;font-size:16px}
#overlay{position:fixed;inset:0;background:rgba(15,20,30,.35);z-index:35;opacity:0;pointer-events:none;transition:.2s}
#overlay.on{opacity:1;pointer-events:auto}

/* ---------- MODAL ---------- */
#modal{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:60}
#modal.on{display:flex}
.mbox{background:#fff;border-radius:14px;width:420px;max-width:92vw;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.mbox h3{font-size:17px;margin-bottom:6px}
.mbox p{color:#4b5563;margin-bottom:16px;font-size:13.5px}
.mbox .warnbox{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:8px;padding:10px 12px;font-size:12.5px;margin-bottom:16px}
.mact{display:flex;gap:10px;justify-content:flex-end}
.btn.danger{background:var(--bad);border-color:var(--bad);color:#fff;font-weight:700}
.mfield{margin-bottom:12px}.mfield label{display:block;font-size:12px;color:var(--muted);margin-bottom:5px}
.mfield input{width:100%}

/* ---------- PISTOLEO ---------- */
.scanwrap{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.scanbox{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px}
.scanbox.active{border-color:var(--yellow);box-shadow:0 0 0 3px #fff2b8}
.scaninput{display:flex;gap:8px;margin:10px 0}
.scaninput input{flex:1;font-size:15px;letter-spacing:1px}
.rlinfo{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.pill{background:#f3f4f6;border-radius:8px;padding:7px 11px;font-size:12px}
.pill b{display:block;font-size:13px;color:#111}
.samples{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.samples button{font-size:11px;background:#f3f4f6;border:1px solid var(--line);border-radius:6px;padding:4px 8px}
.tot{display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:2px solid var(--line)}
.tot .v{font-size:22px;font-weight:800}

/* ---------- TOAST ---------- */
#toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%) translateY(80px);
  background:#22262b;color:#fff;padding:12px 20px;border-radius:10px;font-size:13.5px;z-index:70;
  transition:.25s;opacity:0;box-shadow:0 10px 30px rgba(0,0,0,.3)}
#toast.on{transform:translateX(-50%);opacity:1}
#toast.ok{background:#166534}#toast.err{background:#991b1b}
.muted{color:var(--muted)} .demo{font-size:11px;color:#9aa1a9}
@media(max-width:1100px){.kgrid{grid-template-columns:repeat(3,1fr)}.row.c2,.row.c2b{grid-template-columns:1fr}}
</style>
</head>
<body>

<!-- LOGIN -->
<div id="login">
  <div class="brand"><div class="logo-badge">LK</div><h1>Control Logístico K</h1></div>
  <p>Selecciona tu rol para ingresar &middot; <span class="demo">prototipo de demostración</span></p>
  <div class="roles">
    <div class="role-card" onclick="login('administrador')">
      <div class="ic">📊</div><h3>Administrador</h3><small>Gerente de logística · acceso total y dashboard</small></div>
    <div class="role-card" onclick="login('jefe_bodega')">
      <div class="ic">🏷️</div><h3>Jefe de Bodega</h3><small>Pistoleo, solicitudes e inventario</small></div>
    <div class="role-card" onclick="login('ayudante_bodega')">
      <div class="ic">📦</div><h3>Ayudante de Bodega</h3><small>Pistoleo e ingreso (sin editar precios)</small></div>
  </div>
</div>

<!-- APP -->
<div id="app" class="hidden">
  <aside class="sidebar">
    <div class="brand"><div class="logo-badge">LK</div>
      <div><b>Control Logístico K</b><span>Airnova · Logística</span></div></div>
    <nav class="nav" id="nav"></nav>
    <div class="who"><div class="r" id="whoRole">—</div><div class="e" id="whoMail">—</div>
      <button onclick="logout()">Cerrar sesión</button></div>
  </aside>
  <div class="main">
    <div class="topbar">
      <div><h2 id="pgTitle">Dashboard</h2><div class="sub" id="pgSub">Resumen ejecutivo</div></div>
      <div class="tools" id="pgTools"></div>
    </div>
    <div class="content" id="view"></div>
  </div>
</div>

<!-- DRAWER / OVERLAY / MODAL / TOAST -->
<div id="overlay" onclick="closeDrawer()"></div>
<div id="drawer"><div class="dh"><h3 id="drTitle"></h3><button class="x" onclick="closeDrawer()">×</button></div>
  <div class="db" id="drBody"></div></div>
<div id="modal"><div class="mbox" id="mbox"></div></div>
<div id="toast"></div>

<script>
const DATA = __DATA__;
const K = DATA.kpi;
let state = {role:null, view:null, year:2025};
let auditLog = [
  {t:"2026-07-13 08:41", u:"Jefe de Bodega", a:"insert", d:"Ingreso RL 220455… (aéreo, 3 líneas)"},
  {t:"2026-07-12 17:22", u:"Administrador", a:"update", d:"Editó precio SKU ANV-CT-018"},
];
let charts = {};

/* ---------- helpers ---------- */
const CLP = n => new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
const M   = n => '$'+Math.round(n/1e6).toLocaleString('es-CL')+' M';   // millones
const pct = n => (n*100).toFixed(1)+'%';
function el(html){const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstChild;}
function toast(msg,type){const t=document.getElementById('toast');t.textContent=msg;t.className='on '+(type||'');
  setTimeout(()=>t.className=t.className.replace('on','').trim(),2200);}

/* ---------- nav / roles ---------- */
const NAV=[
 {v:'dashboard',  t:'Dashboard',   i:'📊', roles:['administrador']},
 {v:'solicitudes',t:'Solicitudes', i:'📄', roles:['administrador','jefe_bodega','ayudante_bodega']},
 {v:'pistoleo',   t:'Pistoleo',    i:'🔫', roles:['administrador','jefe_bodega','ayudante_bodega']},
 {v:'inventario', t:'Inventario',  i:'📦', roles:['administrador','jefe_bodega','ayudante_bodega']},
 {v:'reportes',   t:'Reportes',    i:'📈', roles:['administrador']},
 {v:'auditoria',  t:'Auditoría',   i:'🕓', roles:['administrador']},
 {v:'usuarios',   t:'Usuarios',    i:'👥', roles:['administrador']},
];
const ROLE_NAME={administrador:'Administrador',jefe_bodega:'Jefe de Bodega',ayudante_bodega:'Ayudante de Bodega'};
const ROLE_MAIL={administrador:'gerente.logistica@empresademo.cl',jefe_bodega:'jefe.bodega@empresademo.cl',ayudante_bodega:'ayudante.bodega@empresademo.cl'};

function login(role){
  state.role=role;
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  document.getElementById('whoRole').textContent=ROLE_NAME[role];
  document.getElementById('whoMail').textContent=ROLE_MAIL[role];
  const nav=document.getElementById('nav');nav.innerHTML='';
  NAV.filter(n=>n.roles.includes(role)).forEach(n=>{
    nav.appendChild(el(`<button data-v="${n.v}" onclick="go('${n.v}')"><span class="i">${n.i}</span>${n.t}</button>`));
  });
  go(role==='administrador'?'dashboard':'pistoleo');
}
function logout(){state={role:null,view:null,year:2025};
  document.getElementById('app').classList.add('hidden');
  document.getElementById('login').classList.remove('hidden');closeDrawer();}

function go(v){
  state.view=v;
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.v===v));
  Object.values(charts).forEach(c=>{try{c.destroy()}catch(e){}});charts={};
  ({dashboard:renderDashboard,solicitudes:renderSolicitudes,pistoleo:renderPistoleo,
    inventario:renderInventario,reportes:renderReportes,auditoria:renderAuditoria,
    usuarios:renderUsuarios}[v])();
}
function head(title,sub,tools){document.getElementById('pgTitle').textContent=title;
  document.getElementById('pgSub').textContent=sub;document.getElementById('pgTools').innerHTML=tools||'';}

/* ---------- DASHBOARD ---------- */
function renderDashboard(){
  head('Dashboard','Resumen ejecutivo · '+ROLE_NAME[state.role],
     `<select onchange="state.year=+this.value"><option>2025</option><option>2026</option></select>
      <button class="btn ghost" onclick="toast('Exportando resumen… (demo)')">Exportar</button>`);
  const g=K.growth;
  const v=document.getElementById('view');
  v.innerHTML=`
   <div class="alert"><span class="d"></span>
     <b>${K.ncritico} productos bajo stock mínimo</b>&nbsp;requieren reposición &middot;
     cumplimiento de despacho (SLA) <b>92%</b> este mes.
     <button class="link" style="margin-left:auto" onclick="drillStock()">Ver stock crítico →</button></div>

   <div class="kgrid">
     ${kpiCard('Ventas netas 2025','net2025',M(K.net2025),'Meta anual','+4,8% vs 2024','up')}
     ${kpiCard('Ventas netas 2026 (YTD)','net2026',M(K.net2026),'al 13-jul','+7,1% vs 2025','up')}
     ${kpiCard('Proyección cierre 2026','proy',M(K.full2026),'estacional','+'+pct(g).replace('.',',')+' vs 2025','up')}
     ${kpiCard('Margen bruto','margen',K.margen.toString().replace('.',',')+'%','ponderado','estable','neutral')}
     ${kpiCard('Devoluciones 2025','devol',M(K.devol2025),'5,0% ventas','se reintegran','neutral')}
     ${kpiCard('Stock crítico','stock',K.ncritico+' SKU','bajo mínimo','acción requerida','down')}
   </div>

   <div class="row c2">
     <div class="panel"><div class="hd"><div><h3>Ventas mensuales: 2025 · 2026 · proyección</h3>
       <div class="ph">Millones de CLP · líneas continuas = real, punteada = proyección</div></div></div>
       <canvas id="chLine" height="120"></canvas></div>
     <div class="panel"><div class="hd"><div><h3>Ventas por área (2025)</h3>
       <div class="ph">Según prefijo de la RL</div></div></div>
       <canvas id="chArea" height="150"></canvas></div>
   </div>

   <div class="row c2b">
     <div class="panel"><div class="hd"><div><h3>Top 10 productos (2025)</h3>
       <div class="ph">Por monto de ventas</div></div>
       <button class="link" onclick="go('reportes')">Ver todos →</button></div>
       <canvas id="chTop" height="200"></canvas></div>
     <div class="panel"><div class="hd"><div><h3>Ventas por sucursal (2025)</h3>
       <div class="ph">Click en una sucursal para ver su detalle</div></div></div>
       <canvas id="chSuc" height="200"></canvas></div>
   </div>`;
  drawLine();drawArea();drawTop();drawSuc();
}
function kpiCard(lbl,key,val,chip,delta,dir){
  return `<div class="kpi" onclick="drill('${key}')">
    <div class="lbl"><span>${lbl}</span><span class="chip">${chip}</span></div>
    <div class="val">${val}</div><div class="delta ${dir}">${delta}</div>
    <div class="bar"></div><div class="drill">detalle ›</div></div>`;
}
const YEL='#FFCB05',GRY='#9aa1a9',INK='#3a4048';
function drawLine(){
  charts.line=new Chart(chLine,{type:'line',data:{labels:DATA.meses,datasets:[
    {label:'2025',data:DATA.m2025.map(x=>x/1e6),borderColor:GRY,backgroundColor:GRY,tension:.3,pointRadius:2},
    {label:'2026 real',data:DATA.preal.map((x,i)=>x?x/1e6:null),borderColor:'#22262b',backgroundColor:'#22262b',tension:.3,pointRadius:2},
    {label:'2026 proyección',data:DATA.meses.map((_,i)=>{let r=DATA.preal[i],p=DATA.pproj[i];return (p? (r? (r+p):p):null)/1e6||null;}),
      borderColor:YEL,backgroundColor:YEL,borderDash:[6,4],tension:.3,pointRadius:2},
  ]},options:lineOpts()});
}
function lineOpts(){return {responsive:true,plugins:{legend:{position:'bottom',labels:{boxWidth:12,font:{size:11}}}},
  scales:{y:{ticks:{callback:v=>v.toLocaleString('es-CL')},grid:{color:'#eef1f4'}},x:{grid:{display:false}}}};}
function drawArea(){
  charts.area=new Chart(chArea,{type:'doughnut',data:{labels:DATA.por_area.map(a=>a.area),
    datasets:[{data:DATA.por_area.map(a=>a.monto/1e6),backgroundColor:['#FFCB05','#3a4048','#9aa1a9','#c9ced4']}]},
    options:{plugins:{legend:{position:'bottom',labels:{boxWidth:12,font:{size:10.5}}}}}});
}
function drawTop(){
  charts.top=new Chart(chTop,{type:'bar',data:{labels:DATA.top.map(t=>t.sku),
    datasets:[{data:DATA.top.map(t=>t.monto/1e6),backgroundColor:YEL,borderColor:'#e6b400',borderWidth:1}]},
    options:{indexAxis:'y',plugins:{legend:{display:false},tooltip:{callbacks:{
      title:it=>DATA.top[it[0].dataIndex].nombre,label:it=>'$'+Math.round(it.raw).toLocaleString('es-CL')+' M'}}},
    scales:{x:{ticks:{callback:v=>v.toLocaleString('es-CL')},grid:{color:'#eef1f4'}},y:{grid:{display:false}}}}});
}
function drawSuc(){
  charts.suc=new Chart(chSuc,{type:'bar',data:{labels:DATA.por_suc.map(s=>s.nombre),
    datasets:[{data:DATA.por_suc.map(s=>s.monto/1e6),backgroundColor:'#3a4048'}]},
    options:{indexAxis:'y',onClick:(e,els)=>{if(els.length)drillSuc(els[0].index);},
    plugins:{legend:{display:false}},scales:{x:{ticks:{callback:v=>v.toLocaleString('es-CL')},grid:{color:'#eef1f4'}},y:{grid:{display:false}}}}});
}

/* ---------- DRILL-DOWNS ---------- */
function openDrawer(title,html){document.getElementById('drTitle').textContent=title;
  document.getElementById('drBody').innerHTML=html;
  document.getElementById('drawer').classList.add('open');document.getElementById('overlay').classList.add('on');}
function closeDrawer(){document.getElementById('drawer').classList.remove('open');document.getElementById('overlay').classList.remove('on');}
function monthTable(arr,label){let rows=arr.map((x,i)=>`<tr><td>${DATA.meses[i]}</td><td class="num">${x?M(x):'—'}</td></tr>`).join('');
  return `<table><thead><tr><th>Mes</th><th class="num">${label}</th></tr></thead><tbody>${rows}</tbody></table>`;}
function drill(key){
  if(key==='net2025')openDrawer('Ventas netas 2025 · por mes',monthTable(DATA.m2025,'Neto CLP'));
  else if(key==='net2026')openDrawer('Ventas 2026 (YTD) · por mes',monthTable(DATA.m2026,'Neto CLP'));
  else if(key==='proy')openDrawer('Proyección 2026 · por mes',
     `<p class="muted" style="font-size:12.5px;margin-bottom:10px">Real ene–jul + proyección estacional ago–dic. Cierre estimado <b>${M(K.full2026)}</b>.</p>`+
     monthTable(DATA.meses.map((_,i)=>(DATA.preal[i]||0)+(DATA.pproj[i]||0)),'Total CLP'));
  else if(key==='margen')drillMargen();
  else if(key==='devol')drillDevol();
  else if(key==='stock')drillStock();
}
function drillMargen(){let rows=DATA.margen_cat.map(c=>`<tr><td>${c.categoria}</td><td class="num">${M(c.ventas)}</td>
   <td class="num">${c.margen_pct.toString().replace('.',',')}%</td></tr>`).join('');
  openDrawer('Margen bruto por categoría (2025)',
   `<table><thead><tr><th>Categoría</th><th class="num">Ventas</th><th class="num">Margen</th></tr></thead><tbody>${rows}</tbody></table>`);}
function drillDevol(){let rows=DATA.devol_suc.map(d=>`<tr><td>${d.nombre}</td><td class="num">${M(d.monto)}</td></tr>`).join('');
  openDrawer('Devoluciones 2025 · por sucursal',
   `<p class="muted" style="font-size:12.5px;margin-bottom:10px">Las devoluciones se restan del total y se reintegran al reenviar el producto.</p>
    <table><thead><tr><th>Sucursal</th><th class="num">Devoluciones</th></tr></thead><tbody>${rows}</tbody></table>`);}
function drillStock(){let rows=DATA.critico.map(c=>`<tr><td>${c.sku}</td><td>${c.nombre}</td>
   <td class="num" style="color:#dc2626;font-weight:700">${c.stock}</td><td class="num">${c.minimo}</td></tr>`).join('');
  openDrawer('Stock crítico · bajo mínimo',
   `<table><thead><tr><th>SKU</th><th>Producto</th><th class="num">Stock</th><th class="num">Mín</th></tr></thead><tbody>${rows}</tbody></table>
    <button class="btn y" style="margin-top:14px" onclick="toast('Orden de compra sugerida generada (demo)','ok')">Generar orden de compra sugerida</button>`);}
function drillSuc(i){const s=DATA.por_suc[i];
  openDrawer('Sucursal · '+s.nombre,`<div class="kpi" style="cursor:default"><div class="lbl"><span>Ventas 2025</span></div>
   <div class="val">${M(s.monto)}</div><div class="delta neutral">${pct(s.monto/K.gross2025)} del total bruto</div></div>
   <p class="muted" style="font-size:12.5px;margin-top:12px">Detalle por producto y área disponible en el módulo de Reportes.</p>`);}

/* ---------- SOLICITUDES ---------- */
function renderSolicitudes(){
  head('Solicitudes (RL)','Pedidos al área de logística',
    `<button class="btn y" onclick="toast('Nueva RL — usa el módulo Pistoleo para ingresar','')">+ Nueva RL</button>`);
  let rows=DATA.rls.map(r=>`<tr onclick="drillRL('${r.rl}')" style="cursor:pointer">
     <td style="font-variant-numeric:tabular-nums">${r.rl}</td><td>${r.area}</td>
     <td><span class="badge b-${r.estado}">${r.estado}</span></td>
     <td><span class="badge b-${r.prioridad}">${r.prioridad}</span></td>
     <td>${r.sucursal}</td><td class="num">${r.lineas}</td><td class="num">${M(r.monto)}</td><td>${r.fecha}</td></tr>`).join('');
  document.getElementById('view').innerHTML=`<div class="panel">
   <div class="toolsrow"><input type="text" placeholder="Buscar RL…" oninput="filterRows(this,'#tRL')" style="min-width:260px">
     <select onchange="filterSel(this,'#tRL',2)"><option value="">Todos los estados</option>
       <option>pendiente</option><option>en_picking</option><option>preparado</option><option>despachado</option><option>entregado</option><option>cerrado</option></select></div>
   <table id="tRL"><thead><tr><th>Código RL</th><th>Área</th><th>Estado</th><th>Prioridad</th><th>Sucursal</th><th class="num">Líneas</th><th class="num">Monto</th><th>Fecha</th></tr></thead>
   <tbody>${rows}</tbody></table></div>`;
}
function drillRL(rl){const r=DATA.rls.find(x=>x.rl===rl);
  let lines='';for(let i=0;i<r.lineas;i++){const p=DATA.catalogo[Math.floor(Math.random()*DATA.catalogo.length)];
    lines+=`<tr><td>${p.sku}</td><td>${p.nombre}</td><td class="num">${1+Math.floor(Math.random()*3)}</td></tr>`;}
  openDrawer('RL '+rl,`<div class="rlinfo"><span class="pill">Área<b>${r.area}</b></span>
    <span class="pill">Estado<b>${r.estado}</b></span><span class="pill">Prioridad<b>${r.prioridad}</b></span>
    <span class="pill">Sucursal<b>${r.sucursal}</b></span></div>
    <table style="margin-top:14px"><thead><tr><th>SKU</th><th>Producto</th><th class="num">Cant</th></tr></thead><tbody>${lines}</tbody></table>`);}

/* ---------- PISTOLEO ---------- */
const PREF={'140':'Venta directa · Sucursal central','180':'Agentes de venta · regiones',
  '200':'Devolución','220':'Aéreo · prioridad de salida (LIFO)','240':'Mantención interna'};
let scan={rl:null,area:null,lines:[]};
function renderPistoleo(){
  head('Pistoleo','Escaneo de RL y productos','');
  document.getElementById('view').innerHTML=`
   <div class="scanwrap">
    <div class="scanbox" id="rlBox"><h3>1 · Escanear solicitud (RL)</h3>
      <div class="ph muted" style="font-size:12px;margin:4px 0 6px">El prefijo (3 dígitos) define el área automáticamente.</div>
      <div class="scaninput"><input type="text" id="rlInput" placeholder="Escanea o escribe el código RL (15 dígitos)"
        onkeydown="if(event.key==='Enter')scanRL()"><button class="btn y" onclick="scanRL()">Escanear</button></div>
      <div class="samples">${Object.keys(PREF).map(p=>`<button onclick="document.getElementById('rlInput').value='${p}${randDigits(12)}';scanRL()">${p}…</button>`).join('')}</div>
      <div id="rlShown"></div></div>
    <div class="scanbox" id="prodBox"><h3>2 · Escanear productos</h3>
      <div class="ph muted" style="font-size:12px;margin:4px 0 6px">Escanea el SKU o el código de barra de cada producto de la RL.</div>
      <div class="scaninput"><input type="text" id="prodInput" placeholder="SKU (ANV-…) o código de barra" onkeydown="if(event.key==='Enter')scanProd()"><button class="btn y" onclick="scanProd()">Añadir</button></div>
      <div class="samples" id="prodSamples"></div>
      <div id="lineWrap"></div></div>
   </div>`;
  renderScan();
}
function randDigits(n){let s='';for(let i=0;i<n;i++)s+=Math.floor(Math.random()*10);return s;}
function scanRL(){const c=document.getElementById('rlInput').value.trim();
  if(c.length<3){toast('Código RL inválido','err');return;}
  const pref=c.slice(0,3);if(!PREF[pref]){toast('Prefijo '+pref+' no reconocido','err');return;}
  scan={rl:c,area:PREF[pref],pref:pref,lines:[]};document.getElementById('rlBox').classList.add('active');renderScan();
  const s=DATA.catalogo.slice(0,6).map(p=>`<button onclick="addLine('${p.sku}')">${p.sku}</button>`).join('');
  document.getElementById('prodSamples').innerHTML='<span class="muted" style="font-size:11px;align-self:center">Muestras:</span>'+s;}
function scanProd(){if(!scan.rl){toast('Primero escanea la RL','err');return;}
  const q=document.getElementById('prodInput').value.trim().toUpperCase();
  const p=DATA.catalogo.find(x=>x.sku.toUpperCase()===q||x.barra===q);
  if(!p){toast('Producto no encontrado','err');return;}addLine(p.sku);document.getElementById('prodInput').value='';}
function addLine(sku){if(!scan.rl){toast('Primero escanea la RL','err');return;}
  const p=DATA.catalogo.find(x=>x.sku===sku);const ex=scan.lines.find(l=>l.sku===sku);
  if(ex)ex.qty++;else scan.lines.push({sku:p.sku,nombre:p.nombre,precio:p.precio,qty:1});
  renderScan();}
function renderScan(){
  const rl=document.getElementById('rlShown');
  if(scan.rl){rl.innerHTML=`<div class="rlinfo"><span class="pill">RL<b>${scan.rl}</b></span>
     <span class="pill">Prefijo<b>${scan.pref}</b></span><span class="pill">Área<b>${scan.area}</b></span></div>`;}
  else rl.innerHTML='';
  const w=document.getElementById('lineWrap');if(!w)return;
  if(!scan.lines.length){w.innerHTML='<p class="muted" style="font-size:12.5px;margin-top:10px">Sin productos escaneados aún.</p>';return;}
  let tot=0;const rows=scan.lines.map((l,i)=>{const sub=l.precio*l.qty;tot+=sub;
    return `<tr><td>${l.sku}</td><td>${l.nombre}</td><td class="num">${l.qty}</td><td class="num">${CLP(sub)}</td>
      <td><button class="iconbtn del" onclick="scan.lines.splice(${i},1);renderScan()">✕</button></td></tr>`;}).join('');
  w.innerHTML=`<table style="margin-top:10px"><thead><tr><th>SKU</th><th>Producto</th><th class="num">Cant</th><th class="num">Subtotal</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <div class="tot"><span>${scan.lines.length} líneas · total</span><span class="v">${CLP(tot)}</span></div>
    <button class="btn y" style="width:100%;margin-top:12px" onclick="registrar()">Registrar ingreso</button>`;
}
function registrar(){if(!scan.lines.length)return;
  auditLog.unshift({t:new Date().toISOString().slice(0,16).replace('T',' '),u:ROLE_NAME[state.role],a:'insert',
    d:'Ingreso RL '+scan.rl+' ('+scan.area+', '+scan.lines.length+' líneas)'});
  toast('Ingreso registrado y auditado ✓','ok');scan={rl:null,area:null,lines:[]};
  document.getElementById('rlBox').classList.remove('active');document.getElementById('rlInput').value='';
  document.getElementById('prodSamples').innerHTML='';renderScan();}

/* ---------- INVENTARIO ---------- */
let inv=null;
function renderInventario(){
  if(!inv)inv=DATA.catalogo.map(p=>({...p}));
  head('Inventario','Catálogo de productos · CRUD',
    state.role!=='ayudante_bodega'?`<button class="btn y" onclick="toast('Formulario de nuevo producto (demo)')">+ Producto</button>`:'');
  document.getElementById('view').innerHTML=`<div class="panel">
   <div class="toolsrow"><input type="text" id="invSearch" placeholder="Buscar por SKU o nombre…" oninput="drawInv()" style="min-width:280px">
     <select id="invCat" onchange="drawInv()"><option value="">Todas las categorías</option>
       ${[...new Set(inv.map(p=>p.categoria))].map(c=>`<option>${c}</option>`).join('')}</select>
     <span class="muted" id="invCount" style="align-self:center"></span></div>
   <div id="invTbl"></div></div>`;
  drawInv();
}
function drawInv(){
  const q=(document.getElementById('invSearch').value||'').toLowerCase();
  const cat=document.getElementById('invCat').value;
  let rows=inv.filter(p=>!p.deleted && (p.sku.toLowerCase().includes(q)||p.nombre.toLowerCase().includes(q)) && (!cat||p.categoria===cat));
  document.getElementById('invCount').textContent=rows.length+' de '+inv.filter(p=>!p.deleted).length+' productos';
  const canEdit=state.role!=='ayudante_bodega';
  let body=rows.slice(0,60).map(p=>{const i=inv.indexOf(p);const low=p.stock<5;
    return `<tr><td>${p.sku}</td><td>${p.nombre}</td><td>${p.categoria}</td>
     <td class="num">${CLP(p.precio)}</td><td class="num" style="${low?'color:#dc2626;font-weight:700':''}">${p.stock}</td>
     <td>${canEdit?`<button class="iconbtn" onclick="editProd(${i})">Editar</button>
        <button class="iconbtn del" onclick="delProd(${i})">Eliminar</button>`:'<span class="muted" style="font-size:11px">solo lectura</span>'}</td></tr>`;}).join('');
  document.getElementById('invTbl').innerHTML=`<table><thead><tr><th>SKU</th><th>Producto</th><th>Categoría</th><th class="num">Precio</th><th class="num">Stock</th><th>Acciones</th></tr></thead><tbody>${body}</tbody></table>
   ${rows.length>60?'<p class="muted" style="margin-top:10px;font-size:12px">Mostrando 60 de '+rows.length+'. Afina la búsqueda.</p>':''}`;
}
function editProd(i){const p=inv[i];modal(`<h3>Editar producto</h3><p>${p.sku} · ${p.nombre}</p>
   <div class="mfield"><label>Precio venta (CLP)</label><input type="text" id="edP" value="${p.precio}"></div>
   <div class="mfield"><label>Stock (Casa Matriz)</label><input type="text" id="edS" value="${p.stock}"></div>
   <div class="mact"><button class="btn ghost" onclick="closeModal()">Cancelar</button>
     <button class="btn y" onclick="saveProd(${i})">Guardar</button></div>`);}
function saveProd(i){const p=inv[i];const np=+document.getElementById('edP').value,ns=+document.getElementById('edS').value;
  auditLog.unshift({t:now(),u:ROLE_NAME[state.role],a:'update',d:`Editó ${p.sku}: precio ${p.precio}→${np}, stock ${p.stock}→${ns}`});
  p.precio=np;p.stock=ns;closeModal();drawInv();toast('Cambios guardados y auditados ✓','ok');}
function delProd(i){const p=inv[i];
  if(state.role==='ayudante_bodega'){toast('Tu rol no puede eliminar productos','err');return;}
  modal(`<h3>Eliminar producto</h3><p>Vas a eliminar <b>${p.sku} · ${p.nombre}</b>.</p>
   <div class="warnbox">⚠️ Esta acción requiere reconfirmación. El registro <b>no se borra físicamente</b>: pasa a la papelera y queda en el archivo de auditoría por si necesitas recuperarlo.</div>
   <div class="mact"><button class="btn ghost" onclick="closeModal()">Cancelar</button>
     <button class="btn danger" onclick="confirmDel(${i})">Sí, enviar a papelera</button></div>`);}
function confirmDel(i){const p=inv[i];p.deleted=true;
  auditLog.unshift({t:now(),u:ROLE_NAME[state.role],a:'delete',d:`Envió a papelera ${p.sku} · ${p.nombre}`});
  closeModal();drawInv();toast('Producto enviado a papelera (auditado)','ok');}

/* ---------- REPORTES ---------- */
function renderReportes(){
  head('Reportes','Exportables y detalle',
    `<button class="btn ghost" onclick="toast('Generando Excel… (demo)')">Excel</button>
     <button class="btn ghost" onclick="toast('Generando PDF… (demo)')">PDF</button>`);
  let rows=DATA.top.map((t,i)=>`<tr><td>${i+1}</td><td>${t.sku}</td><td>${t.nombre}</td><td>${t.cat}</td>
     <td class="num">${t.unidades.toLocaleString('es-CL')}</td><td class="num">${M(t.monto)}</td></tr>`).join('');
  document.getElementById('view').innerHTML=`
   <div class="row c2b">
     <div class="panel"><h3>Comparativo anual</h3><div class="ph">Neto CLP</div>
       <table><tbody>
        <tr><td>Ventas netas 2025</td><td class="num">${M(K.net2025)}</td></tr>
        <tr><td>Ventas netas 2026 (YTD 13-jul)</td><td class="num">${M(K.net2026)}</td></tr>
        <tr><td>Proyección cierre 2026</td><td class="num"><b>${M(K.full2026)}</b></td></tr>
        <tr><td>Crecimiento proyectado</td><td class="num" style="color:#16a34a;font-weight:700">+${pct(K.growth).replace('.',',')}</td></tr>
        <tr><td>Margen bruto ponderado</td><td class="num">${K.margen.toString().replace('.',',')}%</td></tr>
       </tbody></table></div>
     <div class="panel"><h3>Margen por categoría</h3><div class="ph">2025</div>
       <table><thead><tr><th>Categoría</th><th class="num">Ventas</th><th class="num">Margen</th></tr></thead><tbody>
       ${DATA.margen_cat.slice(0,8).map(c=>`<tr><td>${c.categoria}</td><td class="num">${M(c.ventas)}</td><td class="num">${c.margen_pct.toString().replace('.',',')}%</td></tr>`).join('')}
       </tbody></table></div>
   </div>
   <div class="panel"><h3>Top 10 productos 2025</h3>
     <table><thead><tr><th>#</th><th>SKU</th><th>Producto</th><th>Categoría</th><th class="num">Unidades</th><th class="num">Ventas</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- AUDITORÍA ---------- */
function renderAuditoria(){
  head('Auditoría','Bitácora de movimientos · quién, qué y cuándo','');
  drawAudit();
}
function drawAudit(){let rows=auditLog.map(l=>`<tr><td>${l.t}</td><td>${l.u}</td>
   <td><span class="badge ${l.a==='delete'?'b-urgente':l.a==='update'?'b-en_picking':'b-entregado'}">${l.a}</span></td>
   <td>${l.d}</td></tr>`).join('');
  document.getElementById('view').innerHTML=`<div class="panel">
   <div class="ph">Cada creación, edición y borrado queda registrado con usuario, fecha y hora. Los borrados guardan copia en la papelera.</div>
   <table><thead><tr><th>Fecha/hora</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- USUARIOS ---------- */
function renderUsuarios(){
  head('Usuarios','Roles y accesos','');
  const us=[['Gerente de Logística','administrador','gerente.logistica@empresademo.cl','Acceso total'],
    ['Jefe de Bodega','jefe_bodega','jefe.bodega@empresademo.cl','Pistoleo, RL, inventario'],
    ['Ayudante de Bodega','ayudante_bodega','ayudante.bodega@empresademo.cl','Pistoleo e ingreso (sin editar precios)']];
  document.getElementById('view').innerHTML=`<div class="panel"><table>
   <thead><tr><th>Nombre</th><th>Rol</th><th>Email</th><th>Alcance</th><th>Estado</th></tr></thead><tbody>
   ${us.map(u=>`<tr><td>${u[0]}</td><td><span class="badge b-en_picking">${u[1]}</span></td><td>${u[2]}</td><td>${u[3]}</td><td><span class="badge b-entregado">activo</span></td></tr>`).join('')}
   </tbody></table></div>`;
}

/* ---------- MODAL / util ---------- */
function modal(html){document.getElementById('mbox').innerHTML=html;document.getElementById('modal').classList.add('on');}
function closeModal(){document.getElementById('modal').classList.remove('on');}
function now(){return new Date().toISOString().slice(0,16).replace('T',' ');}
function filterRows(inp,sel){const q=inp.value.toLowerCase();document.querySelectorAll(sel+' tbody tr').forEach(tr=>{
  tr.style.display=tr.textContent.toLowerCase().includes(q)?'':'none';});}
function filterSel(s,sel,col){const v=s.value.toLowerCase();document.querySelectorAll(sel+' tbody tr').forEach(tr=>{
  const c=tr.children[col];tr.style.display=(!v||c.textContent.toLowerCase().includes(v))?'':'none';});}
</script>
</body>
</html>"""

html = HTML.replace("__DATA__", DATA)
with open(os.path.join(OUT,"prototipo_control_logistico_k.html"),"w",encoding="utf-8") as f:
    f.write(html)
print("HTML bytes:", len(html))
