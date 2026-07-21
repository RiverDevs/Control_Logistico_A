'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api, fmtCLP, getUser } from '@/lib/api';

const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};

export default function SolicitudDetalle() {
  const params = useParams();
  const id = params.id as string;
  const [sol, setSol] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3200); };

  const load = useCallback(async () => {
    setLoading(true);
    try { setSol(await api<any>(`/solicitudes/${id}`)); } catch { setSol(null); } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function activar() {
    setBusy(true);
    try { await api(`/solicitudes/${id}/activar`, { method: 'POST' }); flash('RL activada para picking'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }
  async function procesar() {
    setBusy(true);
    try {
      const res = await api<any>(`/solicitudes/${id}/despachar`, { method: 'POST' });
      setConfirm(false); flash(res.mensaje); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  async function cambiarSerie(l: any) {
    const actual = Array.isArray(l.series_solicitadas) ? l.series_solicitadas.join(', ') : '';
    const val = window.prompt('Series solicitadas (separadas por coma):', actual);
    if (val == null) return;
    const series = val.split(',').map((x) => x.trim()).filter(Boolean);
    try { await api(`/solicitudes/${id}/serie`, { method: 'PATCH', body: JSON.stringify({ linea_id: l.id, series_solicitadas: series }) }); flash('Serie solicitada actualizada'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }

  async function eliminar() {
    if (!window.confirm('¿Enviar esta RL a la papelera? Podrás recuperarla desde Papelera.')) return;
    try { await api(`/solicitudes/${id}`, { method: 'DELETE' }); window.location.href = '/app/solicitudes'; }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }

  if (loading) return (<><div className="topbar"><h2>Solicitud</h2></div><div className="content"><p className="muted">Cargando…</p></div></>);
  if (!sol) return (<><div className="topbar"><h2>Solicitud</h2></div><div className="content"><p className="muted">No encontrada. <Link href="/app/solicitudes" className="btn">Volver</Link></p></div></>);

  const esDevolucion = sol.tipo_area === 'devolucion';
  const lineas = sol.lineas || [];
  const unidades = lineas.reduce((s: number, l: any) => s + Number(l.cantidad_pickeada), 0);
  const total = lineas.reduce((s: number, l: any) => s + Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp), 0);
  const finalizados = ['despachado', 'devuelto', 'entregado', 'cerrado'];

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Solicitud {sol.codigo_rl}</h2><div className="sub">{esDevolucion ? 'Inspección de devolución' : 'Inspección antes de despachar'}</div></div>
        <div className="row">
          {getUser()?.rol === 'administrador' && <button className="btn" style={{ color: '#991b1b' }} onClick={eliminar}>Eliminar</button>}
          <Link href="/app/solicitudes" className="btn">← Volver</Link>
        </div>
      </div>
      <div className="content">
        <div className="panel">
          <div className="row">
            <span className="pill">Área<b>{AREA[sol.tipo_area] ?? sol.tipo_area}</b></span>
            {sol.sucursal_destino?.nombre && <span className="pill">Destino<b>{sol.sucursal_destino.nombre}</b></span>}
            <span className="pill">Prioridad<b>{sol.prioridad}</b></span>
            <span className="pill">Estado<b>{sol.estado}</b></span>
            <span className="pill">Creada<b>{(sol.created_at || '').slice(0, 10)}</b></span>
            {sol.fecha_despacho && <span className="pill">{esDevolucion ? 'Devolución' : 'Despacho'}<b>{(sol.fecha_despacho || '').slice(0, 10)}</b></span>}
            {sol.envio_directo && <span className="pill" style={{ background: '#fef2f2', color: '#991b1b' }}>Envío<b>Directo (máquina)</b></span>}
          </div>
        </div>

        {sol.nota_bodega && (
          <div style={{ background: '#fef2f2', border: '2px solid #ef4444', color: '#991b1b', borderRadius: 10, padding: '13px 16px', marginBottom: 16, fontWeight: 800, fontSize: 15 }}>
            ⚠️ ¡{String(sol.nota_bodega).trim().replace(/^[¡!\s]+/, '').replace(/[!\s]+$/, '')}!
          </div>
        )}

        <div className="panel">
          <h3>{esDevolucion ? 'Productos a devolver (pickeados por bodega)' : 'Resumen del pedido (lo pickeado por bodega)'}</h3>
          <table style={{ marginTop: 10 }}>
            <thead><tr><th>SKU</th><th>Producto</th><th>Ubicación</th><th>Serie solic.</th><th className="num">Solic.</th><th className="num">Pickeado</th><th className="num">Pend.</th><th className="num">Subtotal</th></tr></thead>
            <tbody>
              {lineas.map((l: any) => {
                const pend = Number(l.pendiente ?? (Number(l.cantidad_solicitada) - Number(l.cantidad_pickeada)));
                return (
                <tr key={l.id}>
                  <td>{l.producto?.sku ?? '—'}</td>
                  <td>{l.producto?.nombre ?? '—'}{Array.isArray(l.series) && l.series.length > 0 && <div className="muted" style={{ fontSize: 11 }}>series: {l.series.join(', ')}</div>}</td>
                  <td className="muted">{l.ubicacion ?? '—'}</td>
                  <td className="muted">
                    {Array.isArray(l.series_solicitadas) && l.series_solicitadas.length ? l.series_solicitadas.join(', ') : '—'}
                    {l.producto?.requiere_serie && ['pendiente', 'en_picking'].includes(sol.estado) && (
                      <button className="btn" style={{ padding: '2px 6px', marginLeft: 6, fontSize: 11 }} onClick={() => cambiarSerie(l)}>editar</button>
                    )}
                  </td>
                  <td className="num">{l.cantidad_solicitada}</td>
                  <td className="num">{l.cantidad_pickeada}</td>
                  <td className="num" style={{ color: pend > 0 ? '#b45309' : '#16a34a', fontWeight: 700 }}>{pend}</td>
                  <td className="num">{fmtCLP(Number(l.cantidad_pickeada) * Number(l.precio_unitario_clp))}</td>
                </tr>
              );})}
              {!lineas.length && <tr><td colSpan={8} className="muted" style={{ padding: 16 }}>Sin productos.</td></tr>}
            </tbody>
          </table>
          <div className="tot"><span>{lineas.length} líneas · <b>{unidades} unidades</b> · total</span><span className="v">{fmtCLP(total)}</span></div>

          <div className="row" style={{ marginTop: 16 }}>
            {sol.estado === 'pendiente' && <button className="btn y" onClick={activar} disabled={busy}>Activar RL para picking</button>}
            {sol.estado === 'en_picking' && <span className="muted" style={{ fontSize: 12.5 }}>En picking por los bodegueros. Se procesa una vez confirmado el picking.</span>}
            {sol.estado === 'preparado' && (
              <button className="btn y" onClick={() => setConfirm(true)} disabled={busy}>
                {esDevolucion ? 'Confirmar devolución (retorna al inventario)' : 'Confirmar pedido y generar orden de envío'}
              </button>
            )}
            {finalizados.includes(sol.estado) && (
              <span className="muted" style={{ fontSize: 12.5 }}>
                {esDevolucion ? 'Devolución procesada · inventario reingresado.' : 'Orden de envío ya generada · inventario descontado.'}
              </span>
            )}
          </div>
        </div>
        {sol.bultos && sol.bultos.length > 0 && (
          <div className="panel">
            <h3>Bultos del envío (cajas / palets)</h3>
            <table style={{ marginTop: 10 }}>
              <thead><tr><th>Bulto</th><th className="num">Peso (kg)</th><th>Medidas L × A × A (cm)</th></tr></thead>
              <tbody>
                {sol.bultos.map((b: any) => (
                  <tr key={b.id}>
                    <td>#{b.numero}</td>
                    <td className="num">{b.peso_kg ?? '—'}</td>
                    <td>{[b.largo_cm, b.ancho_cm, b.alto_cm].map((x: any) => x ?? '—').join(' × ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="muted" style={{ marginTop: 8, fontSize: 12.5 }}>{sol.bultos.length} bultos · {sol.bultos.reduce((a: number, b: any) => a + (Number(b.peso_kg) || 0), 0).toFixed(1)} kg total</div>
          </div>
        )}
      </div>

      {confirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,30,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: 470, maxWidth: '92vw', padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
            <h3 style={{ fontSize: 17, marginBottom: 8 }}>{esDevolucion ? 'Confirmar devolución' : 'Generar orden de envío'}</h3>
            <p style={{ color: '#4b5563', fontSize: 13.5, marginBottom: 14 }}>
              {esDevolucion ? 'Vas a procesar la devolución de la RL ' : 'Vas a generar la orden de envío de la RL '}
              <b>{sol.codigo_rl}</b> ({unidades} unidades · {fmtCLP(total)}).
            </p>
            {esDevolucion ? (
              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', borderRadius: 8, padding: 11, fontSize: 12.5, marginBottom: 16 }}>
                ↩️ Al confirmar, estos productos se <b>retornarán al inventario</b> (se <b>suma</b> el stock). ¿Confirmas la devolución?
              </div>
            ) : (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 8, padding: 11, fontSize: 12.5, marginBottom: 16 }}>
                ⚠️ Al confirmar, estos productos se <b>descontarán del inventario</b>. ¿Estás seguro de generar el envío?
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setConfirm(false)} disabled={busy}>Cancelar</button>
              <button className="btn y" onClick={procesar} disabled={busy}>
                {busy ? 'Procesando…' : esDevolucion ? 'Sí, confirmar devolución' : 'Sí, generar envío'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
