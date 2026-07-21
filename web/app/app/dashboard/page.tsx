'use client';
import { useEffect, useState, useCallback } from 'react';
import { api, fmtCLP } from '@/lib/api';

const fmtM = (n: number) => '$' + Math.round((n || 0) / 1e6).toLocaleString('es-CL') + ' M';
const pct = (n: number) => (n >= 0 ? '+' : '') + (n * 100).toFixed(1).replace('.', ',') + '%';
const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};

function LineChart({ meses, m2025, m2026, proy }: { meses: string[]; m2025: number[]; m2026: number[]; proy: (number | null)[] }) {
  const W = 760, H = 250, padL = 44, padB = 24, padT = 10, padR = 12;
  const vals = [...m2025, ...m2026, ...proy.filter((v): v is number => v != null)].map((v) => v / 1e6);
  const max = Math.max(1, ...vals);
  const X = (i: number) => padL + (i * (W - padL - padR)) / 11;
  const Y = (vM: number) => H - padB - (vM / max) * (H - padB - padT);
  const poly = (arr: (number | null)[], pred: (v: number | null) => boolean) =>
    arr.map((v, i) => (pred(v) ? `${X(i).toFixed(1)},${Y((v as number) / 1e6).toFixed(1)}` : null)).filter(Boolean).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%' }}>
      {[0, 0.5, 1].map((f) => {
        const yv = H - padB - f * (H - padB - padT);
        return (<g key={f}><line x1={padL} y1={yv} x2={W - padR} y2={yv} stroke="#eef1f4" /><text x={padL - 6} y={yv + 3} fontSize="10" fill="#9aa1a9" textAnchor="end">{Math.round(max * f).toLocaleString('es-CL')}</text></g>);
      })}
      <polyline fill="none" stroke="#9aa1a9" strokeWidth="2" points={poly(m2025, (v) => (v ?? 0) > 0)} />
      <polyline fill="none" stroke="#22262b" strokeWidth="2" points={poly(m2026, (v) => (v ?? 0) > 0)} />
      <polyline fill="none" stroke="#FFCB05" strokeWidth="2.5" strokeDasharray="6 4" points={poly(proy, (v) => v != null)} />
      {meses.map((m, i) => (<text key={m} x={X(i)} y={H - 7} fontSize="10" fill="#9aa1a9" textAnchor="middle">{m}</text>))}
    </svg>
  );
}

function Barras({ data, color }: { data: { label: string; monto: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.monto));
  if (!data.length) return <p className="muted" style={{ fontSize: 12.5 }}>Sin datos aún.</p>;
  return (<div>{data.map((d) => (
    <div className="hbar-row" key={d.label}>
      <span className="lb">{d.label}</span>
      <span className="hbar-track"><span className="hbar-fill" style={{ width: `${(d.monto / max) * 100}%`, background: color }} /></span>
      <span className="vl" style={{ width: 140 }}>{fmtCLP(d.monto)}</span>
    </div>))}</div>);
}

const soft = { background: '#fffbeb', borderColor: '#fde68a' } as const;

export default function DashboardPage() {
  const [d, setD] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [dia, setDia] = useState<any | null>(null);
  const [sel, setSel] = useState<any | null>(null);
  const [cargando, setCargando] = useState(false);

  const [actualizado, setActualizado] = useState<Date | null>(null);
  const cargar = useCallback(async () => {
    setLoading(true);
    try { setD(await api<any>('/dashboard')); setActualizado(new Date()); }
    catch { setD(null); } finally { setLoading(false); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  async function abrirHoy() {
    setModal(true); setSel(null); setCargando(true);
    try { setDia(await api<any>('/dashboard/hoy')); } catch { setDia(null); } finally { setCargando(false); }
  }
  async function verRl(id: string) {
    setCargando(true);
    try { setSel(await api<any>(`/solicitudes/${id}`)); } catch { setSel(null); } finally { setCargando(false); }
  }

  if (loading && !d) return (<><div className="topbar"><h2>Dashboard</h2></div><div className="content"><p className="muted">Cargando…</p></div></>);
  if (!d) return (<><div className="topbar"><h2>Dashboard</h2></div><div className="content"><p className="muted">No disponible.</p></div></>);

  const suc25 = d.por_sucursal.map((s: any) => ({ label: s.nombre, monto: s.monto }));
  const suc26 = d.por_sucursal_2026.map((s: any) => ({ label: s.nombre, monto: s.monto }));
  const area25 = d.por_area.map((a: any) => ({ label: a.area, monto: a.monto }));
  const area26 = d.por_area_2026.map((a: any) => ({ label: a.area, monto: a.monto }));

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Dashboard</h2><div className="sub">Resumen ejecutivo · Logística{actualizado ? ` · datos al ${actualizado.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}` : ''}</div></div>
        <button className="btn" onClick={cargar} disabled={loading}>{loading ? 'Actualizando…' : 'Actualizar'}</button>
      </div>
      <div className="content">
        <div className="kgrid">
          <div className="kpi" style={{ cursor: 'pointer' }} onClick={abrirHoy} title="Ver detalle del día">
            <div className="lbl"><span>Ventas de hoy</span><span className="chip">ver detalle ›</span></div>
            <div className="val">{fmtCLP(d.hoy_despacho)}</div>
            <div className="delta neutral">despacho confirmado</div><div className="bar" />
          </div>
          <div className="kpi">
            <div className="lbl"><span>Venta mes anterior</span><span className="chip">{d.mes_anterior.label}</span></div>
            <div className="val">{fmtM(d.mes_anterior.monto)}</div><div className="delta neutral">neto histórico</div><div className="bar" />
          </div>
          <div className="kpi">
            <div className="lbl"><span>Venta año anterior</span><span className="chip">2025</span></div>
            <div className="val">{fmtM(d.anio_anterior.monto)}</div><div className="delta neutral">YTD 2026: {fmtM(d.ytd_2026)}</div><div className="bar" />
          </div>
          <div className="kpi">
            <div className="lbl"><span>Proyección cierre 2026</span><span className="chip">estacional</span></div>
            <div className="val">{fmtM(d.proyeccion_2026)}</div>
            <div className={`delta ${d.crecimiento >= 0 ? 'up' : 'down'}`}>{pct(d.crecimiento)} vs 2025</div><div className="bar" />
          </div>
        </div>

        <div className="panel">
          <h3>Ventas mensuales (millones CLP)</h3>
          <div className="ph muted" style={{ fontSize: 12, marginBottom: 6 }}>2025 vs 2026 · proyección estacional</div>
          <LineChart meses={d.meses} m2025={d.m2025} m2026={d.m2026} proy={d.proy} />
          <div className="legend">
            <span><i style={{ background: '#9aa1a9' }} />2025</span>
            <span><i style={{ background: '#22262b' }} />2026 real</span>
            <span><i style={{ background: '#FFCB05' }} />2026 proyección</span>
          </div>
        </div>

        <div className="dgrid">
          <div className="panel" style={soft}><h3>Ventas por sucursal <span className="chip" style={{ background: '#fde68a', color: '#92400e' }}>2026 en curso</span></h3><div style={{ marginTop: 10 }}><Barras data={suc26} color="#FFCB05" /></div></div>
          <div className="panel" style={soft}><h3>Ventas por área <span className="chip" style={{ background: '#fde68a', color: '#92400e' }}>2026 en curso</span></h3><div style={{ marginTop: 10 }}><Barras data={area26} color="#FFCB05" /></div></div>
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: -4, marginBottom: 10 }}>
          Las barras muestran <b>ventas brutas</b>. Devoluciones 2026: <b>{fmtCLP(d.devol_2026 || 0)}</b> · Ventas netas 2026: <b>{fmtCLP(d.neto_2026 || 0)}</b>. Los KPI de arriba son netos.
        </div>
        <div className="dgrid">
          <div className="panel"><h3>Ventas por sucursal (2025)</h3><div style={{ marginTop: 10 }}><Barras data={suc25} color="#c9ced4" /></div></div>
          <div className="panel"><h3>Ventas por área (2025)</h3><div style={{ marginTop: 10 }}><Barras data={area25} color="#c9ced4" /></div></div>
        </div>
      </div>

      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,30,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(false)}>
          <div style={{ background: '#fff', borderRadius: 14, width: 680, maxWidth: '94vw', maxHeight: '86vh', overflow: 'auto', padding: 22, boxShadow: '0 20px 60px rgba(0,0,0,.3)' }} onClick={(e) => e.stopPropagation()}>
            {!sel ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ fontSize: 17 }}>Movimientos de hoy {dia?.fecha ? `· ${dia.fecha}` : ''}</h3>
                  <button className="btn" onClick={() => setModal(false)}>Cerrar</button>
                </div>
                {cargando ? <p className="muted">Cargando…</p> : (
                  <>
                    <table>
                      <thead><tr><th>RL</th><th>Tipo</th><th>Estado</th><th className="num">Monto</th></tr></thead>
                      <tbody>
                        {(dia?.items || []).map((it: any) => (
                          <tr key={it.id} style={{ cursor: 'pointer' }} onClick={() => verRl(it.id)}>
                            <td style={{ fontVariantNumeric: 'tabular-nums' }}>{it.codigo_rl}</td>
                            <td>{AREA[it.tipo_area] ?? it.tipo_area}{it.sucursal_nombre && <div className="muted" style={{ fontSize: 11 }}>{it.sucursal_nombre}</div>}</td>
                            <td><span className={`badge b-${it.estado}`}>{it.estado}</span></td>
                            <td className="num">{fmtCLP(it.monto)}</td>
                          </tr>
                        ))}
                        {!(dia?.items || []).length && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>Sin movimientos hoy.</td></tr>}
                      </tbody>
                    </table>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '2px solid var(--line)' }}>
                      <span className="muted">Devoluciones del día: {fmtCLP(dia?.total_devoluciones || 0)}</span>
                      <span style={{ fontSize: 18, fontWeight: 800 }}>Total ventas: {fmtCLP(dia?.total_ventas || 0)}</span>
                    </div>
                    <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Clic en una RL para ver el detalle de productos y series.</p>
                  </>
                )}
              </>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ fontSize: 17 }}>RL {sel.codigo_rl} · {AREA[sel.tipo_area] ?? sel.tipo_area}{sel.sucursal_destino?.nombre ? ` · ${sel.sucursal_destino.nombre}` : ''}</h3>
                  <button className="btn" onClick={() => setSel(null)}>← Volver</button>
                </div>
                <table>
                  <thead><tr><th>SKU</th><th>Producto</th><th>Series</th><th className="num">Cant.</th><th className="num">Precio</th><th className="num">Subtotal</th></tr></thead>
                  <tbody>
                    {(sel.lineas || []).map((l: any) => (
                      <tr key={l.id}>
                        <td>{l.producto?.sku ?? '—'}</td>
                        <td>{l.producto?.nombre ?? '—'}</td>
                        <td className="muted">{Array.isArray(l.series) && l.series.length ? l.series.join(', ') : '—'}</td>
                        <td className="num">{l.cantidad_pickeada}</td>
                        <td className="num">{fmtCLP(Number(l.precio_unitario_clp))}</td>
                        <td className="num">{fmtCLP(Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14, paddingTop: 12, borderTop: '2px solid var(--line)', fontSize: 18, fontWeight: 800 }}>
                  {fmtCLP((sel.lineas || []).reduce((a: number, l: any) => a + Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp), 0))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
