'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import BarcodeScanner from '@/components/BarcodeScanner';

type Prod = { id: string; sku: string; nombre: string; requiere_serie: boolean };
type Suc = { id: string; nombre: string; codigo: string };
type Rl = { id: string; codigo_rl: string; estado: string };

const OTRO = '__otro__';
const fmtDate = (s?: string | null) => (s ? String(s).slice(0, 10) : '—');

function estadoBadge(e: string) {
  const map: Record<string, [string, string, string]> = {
    reservada: ['#fef3c7', '#92400e', 'Reservada'],
    asignada: ['#dbeafe', '#1e40af', 'Asignada'],
    inactiva: ['#e5e7eb', '#374151', 'Inactiva'],
  };
  const [bg, c, txt] = map[e] ?? ['#eef1f4', '#4b5563', e];
  return <span style={{ background: bg, color: c, fontSize: 11, padding: '3px 9px', borderRadius: 20, fontWeight: 600 }}>{txt}</span>;
}

export default function ReservasPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [sucursales, setSucursales] = useState<Suc[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3200); };

  const [nueva, setNueva] = useState(false);
  const [cod, setCod] = useState('');
  const [prod, setProd] = useState<Prod | null>(null);
  const [libres, setLibres] = useState<string[]>([]);
  const [serie, setSerie] = useState('');
  const [sucSel, setSucSel] = useState('');
  const [sucTexto, setSucTexto] = useState('');
  const [vendedora, setVendedora] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [nota, setNota] = useState('');
  const [busy, setBusy] = useState(false);

  const [asignar, setAsignar] = useState<any | null>(null);
  const [rls, setRls] = useState<Rl[]>([]);
  const [rlSel, setRlSel] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([api<any>('/reservas'), api<any>('/reservas/sucursales')]);
      setRows(r.data || []); setSucursales(s.data || []);
    } catch { setRows([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function buscarProd(codeArg?: string) {
    const c = (codeArg ?? cod).trim();
    if (!c) return;
    try {
      const p = await api<any>(`/productos/buscar?codigo=${encodeURIComponent(c)}`);
      if (!p.requiere_serie) { flash('Solo se reservan productos con número de serie.', 'err'); return; }
      setProd({ id: p.id, sku: p.sku, nombre: p.nombre, requiere_serie: true });
      const u = await api<any>(`/unidades?producto_id=${p.id}`);
      const disp = (u.data || []).filter((x: any) => x.estado === 'disponible').map((x: any) => x.numero_serie);
      setLibres(disp); setSerie('');
      if (!disp.length) flash('Este producto no tiene series libres para reservar.', 'err');
    } catch (e) { flash(e instanceof Error ? e.message : 'Producto no encontrado', 'err'); }
  }

  async function crear() {
    if (!prod) return flash('Busca primero el producto', 'err');
    if (!serie) return flash('Elige la serie a reservar', 'err');
    if (!vendedora.trim()) return flash('Escribe el nombre de la vendedora', 'err');
    if (!sucSel) return flash('Elige la sucursal (u "Otro")', 'err');
    if (sucSel === OTRO && !sucTexto.trim()) return flash('Escribe el detalle de la reserva (Otro)', 'err');
    const body: any = { producto_id: prod.id, numero_serie: serie, vendedora: vendedora.trim() };
    if (sucSel === OTRO) body.sucursal_texto = sucTexto.trim(); else body.sucursal_id = sucSel;
    if (fechaLimite) body.fecha_limite = fechaLimite;
    if (nota.trim()) body.nota = nota.trim();
    setBusy(true);
    try {
      await api('/reservas', { method: 'POST', body: JSON.stringify(body) });
      flash('Serie reservada ✓');
      setNueva(false); setCod(''); setProd(null); setLibres([]); setSerie('');
      setSucSel(''); setSucTexto(''); setVendedora(''); setFechaLimite(''); setNota('');
      await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  async function desactivar(id: string) {
    if (!window.confirm('¿Desactivar la reserva? La serie vuelve al stock libre.')) return;
    try { await api(`/reservas/${id}/desactivar`, { method: 'POST' }); flash('Reserva desactivada'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }
  async function reactivar(id: string) {
    try { await api(`/reservas/${id}/reactivar`, { method: 'POST' }); flash('Reserva reactivada'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }

  async function abrirAsignar(r: any) {
    setAsignar(r); setRlSel('');
    try { const res = await api<any>('/reservas/rls-abiertas'); setRls(res.data || []); }
    catch { setRls([]); }
  }
  async function confirmarAsignar() {
    if (!asignar || !rlSel) return flash('Elige la RL', 'err');
    setBusy(true);
    try {
      const res = await api<any>(`/reservas/${asignar.id}/asignar`, { method: 'POST', body: JSON.stringify({ solicitud_id: rlSel }) });
      flash(res.mensaje || 'Serie asignada a la RL ✓');
      setAsignar(null); setRlSel(''); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Reservas de series</h2><div className="sub">Aparta una serie específica para una sucursal o vendedora</div></div>
        <button className="btn y" onClick={() => setNueva((v) => !v)}>{nueva ? 'Cerrar' : '+ Nueva reserva'}</button>
      </div>
      <div className="content">
        {nueva && (
          <div className="panel">
            <h3>Nueva reserva</h3>
            <div className="row" style={{ marginTop: 10 }}>
              <input placeholder="SKU o código de barra del producto" value={cod} onChange={(e) => setCod(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') buscarProd(); }} style={{ maxWidth: 320 }} />
              <button className="btn" onClick={() => buscarProd()}>Buscar producto</button>
              <BarcodeScanner onScan={(c) => { setCod(c); buscarProd(c); }} />
            </div>
            {prod && (
              <div style={{ marginTop: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 12 }}>
                <p style={{ fontSize: 12.5, color: '#92400e', marginBottom: 8 }}><b>{prod.nombre}</b> ({prod.sku}) — elige la serie libre a reservar:</p>
                <div className="row">
                  <select value={serie} onChange={(e) => setSerie(e.target.value)} style={{ maxWidth: 300 }}>
                    <option value="">— serie ({libres.length} libres) —</option>
                    {libres.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <select value={sucSel} onChange={(e) => setSucSel(e.target.value)} style={{ maxWidth: 260 }}>
                    <option value="">— sucursal —</option>
                    {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                    <option value={OTRO}>Otro (detallar)</option>
                  </select>
                  {sucSel === OTRO && (
                    <input placeholder="Detalle (área, cliente, motivo…)" value={sucTexto} onChange={(e) => setSucTexto(e.target.value)} style={{ maxWidth: 300 }} />
                  )}
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <input placeholder="Vendedora que reserva" value={vendedora} onChange={(e) => setVendedora(e.target.value)} style={{ maxWidth: 260 }} />
                  <label className="muted" style={{ fontSize: 12 }}>Fecha límite (opcional)
                    <input type="date" value={fechaLimite} onChange={(e) => setFechaLimite(e.target.value)} style={{ marginLeft: 8, maxWidth: 170 }} />
                  </label>
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <input placeholder="Nota (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} style={{ maxWidth: 460 }} />
                </div>
                <button className="btn y" style={{ marginTop: 14 }} onClick={crear} disabled={busy}>{busy ? 'Guardando…' : 'Reservar serie'}</button>
              </div>
            )}
          </div>
        )}

        <div className="panel">
          <div className="row" style={{ marginBottom: 12 }}><span className="muted">{loading ? 'Cargando…' : `${rows.length} reservas`}</span></div>
          <table>
            <thead><tr><th>Producto</th><th>Serie</th><th>Reservada para</th><th>Vendedora</th><th>Fecha límite</th><th>Estado</th><th>RL</th><th>Acción</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.producto?.sku ?? '—'}<div className="muted" style={{ fontSize: 11 }}>{r.producto?.nombre ?? ''}</div></td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{r.numero_serie}</td>
                  <td>{r.sucursal?.nombre ?? r.sucursal_texto ?? '—'}</td>
                  <td>{r.vendedora}</td>
                  <td className="muted">{fmtDate(r.fecha_limite)}</td>
                  <td>{estadoBadge(r.estado)}</td>
                  <td>{r.solicitud?.codigo_rl ? <Link href={`/app/solicitudes/${r.solicitud_id}`} className="btn" style={{ padding: '3px 8px', whiteSpace: 'nowrap' }}>{r.solicitud.codigo_rl}</Link> : '—'}</td>
                  <td>
                    {r.estado === 'reservada' && (
                      <div className="row" style={{ gap: 6 }}>
                        <button className="btn y" style={{ padding: '4px 10px', whiteSpace: 'nowrap' }} onClick={() => abrirAsignar(r)}>Asignar RL</button>
                        <button className="btn" style={{ padding: '4px 10px', color: '#991b1b' }} onClick={() => desactivar(r.id)}>Desactivar</button>
                      </div>
                    )}
                    {r.estado === 'asignada' && <span className="muted" style={{ fontSize: 12 }}>En RL</span>}
                    {r.estado === 'inactiva' && <button className="btn" style={{ padding: '4px 10px' }} onClick={() => reactivar(r.id)}>Reactivar</button>}
                  </td>
                </tr>
              ))}
              {!rows.length && !loading && (<tr><td colSpan={8} className="muted" style={{ padding: 20 }}>No hay reservas. Crea una con "+ Nueva reserva".</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>

      {asignar && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,30,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: 480, maxWidth: '92vw', padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,.3)' }}>
            <h3 style={{ fontSize: 17, marginBottom: 8 }}>Asignar serie a una RL</h3>
            <p style={{ color: '#4b5563', fontSize: 13, marginBottom: 14 }}>
              Serie <b>{asignar.numero_serie}</b> ({asignar.producto?.sku}) → se agregará como serie solicitada de la RL elegida.
            </p>
            <select value={rlSel} onChange={(e) => setRlSel(e.target.value)} style={{ width: '100%', marginBottom: 16 }}>
              <option value="">— elige una RL abierta ({rls.length}) —</option>
              {rls.map((r) => <option key={r.id} value={r.id}>{r.codigo_rl} · {r.estado}</option>)}
            </select>
            {!rls.length && <p className="muted" style={{ fontSize: 12, marginBottom: 12 }}>No hay RLs pendientes o en picking. Crea la RL primero desde Solicitudes.</p>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setAsignar(null)} disabled={busy}>Cancelar</button>
              <button className="btn y" onClick={confirmarAsignar} disabled={busy || !rlSel}>{busy ? 'Asignando…' : 'Asignar a la RL'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
