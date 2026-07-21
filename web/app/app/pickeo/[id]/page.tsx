'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import BarcodeScanner from '@/components/BarcodeScanner';

const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};
type Bulto = { peso_kg: string; largo_cm: string; ancho_cm: string; alto_cm: string };

export default function PickeoDetalle() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [sol, setSol] = useState<any | null>(null);
  const [lineas, setLineas] = useState<any[]>([]);
  const [bultos, setBultos] = useState<Bulto[]>([]);
  const [savedBultos, setSavedBultos] = useState<Bulto[]>([]);
  const [savingB, setSavingB] = useState(false);
  const [envioDirecto, setEnvioDirecto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cod, setCod] = useState('');
  const [cant, setCant] = useState(1);
  const [serial, setSerial] = useState<{ codigo: string; producto: string } | null>(null);
  const [serialVal, setSerialVal] = useState('');
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await api<any>(`/solicitudes/${id}`);
      setSol(s); setLineas(s.lineas || []); setEnvioDirecto(!!s.envio_directo);
      const bs: Bulto[] = (s.bultos || []).map((b: any) => ({ peso_kg: b.peso_kg ?? '', largo_cm: b.largo_cm ?? '', ancho_cm: b.ancho_cm ?? '', alto_cm: b.alto_cm ?? '' }));
      setBultos(bs); setSavedBultos(bs.map((b) => ({ ...b })));
    } catch { setSol(null); } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  function upsert(linea: any, nombre: string, sku: string) {
    setLineas((prev) => prev.map((l) => l.producto_id === linea.producto_id ? { ...l, cantidad_pickeada: linea.cantidad_pickeada, pendiente: (Number(l.cantidad_solicitada) - Number(linea.cantidad_pickeada)), series: linea.series } : l));
  }
  async function scan(codeArg?: string) {
    const c = (codeArg ?? cod).trim();
    if (!c) return;
    setBusy(true);
    try {
      const res = await api<any>('/pistoleo/escanear-producto', { method: 'POST', body: JSON.stringify({ solicitud_id: id, codigo: c, cantidad: cant }) });
      if (res.requiere_serie) { setSerial({ codigo: c, producto: res.producto }); setSerialVal(''); setCant(1); flash('Producto con serie: ingresa el N° de serie (1 por unidad).', 'err'); }
      else { upsert(res.linea, res.producto, res.sku); setCod(''); setCant(1); flash(`${res.sku}: ${res.pickeado}/${res.solicitado}`); }
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }
  async function regSerie() {
    if (!serial || !serialVal.trim()) return;
    setBusy(true);
    try {
      const res = await api<any>('/pistoleo/escanear-producto', { method: 'POST', body: JSON.stringify({ solicitud_id: id, codigo: serial.codigo, numero_serie: serialVal.trim() }) });
      upsert(res.linea, res.producto, res.sku); flash(`Serie ${serialVal.trim()} ✓`);
      if (res.pendiente > 0) { setSerialVal(''); } else { setSerial(null); setSerialVal(''); setCod(''); }
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }
  async function guardarBultos() {
    const payload = bultos.map((b) => ({
      peso_kg: b.peso_kg === '' ? null : Number(b.peso_kg), largo_cm: b.largo_cm === '' ? null : Number(b.largo_cm),
      ancho_cm: b.ancho_cm === '' ? null : Number(b.ancho_cm), alto_cm: b.alto_cm === '' ? null : Number(b.alto_cm),
    }));
    setSavingB(true);
    try {
      await api(`/solicitudes/${id}/bultos`, { method: 'PUT', body: JSON.stringify({ bultos: payload }) });
      setSavedBultos(bultos.map((b) => ({ ...b })));
      flash(`${bultos.length} bulto${bultos.length === 1 ? '' : 's'} guardado${bultos.length === 1 ? '' : 's'} ✓`);
    }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); throw e; }
    finally { setSavingB(false); }
  }
  async function cerrar() {
    if (requiereEnvio && !envioDirecto && bultos.length === 0) { flash('Agrega al menos un bulto, o marca "envío directo" si es una máquina que va en camión.', 'err'); return; }
    setBusy(true);
    try { await guardarBultos(); await api('/pistoleo/confirmar', { method: 'POST', body: JSON.stringify({ solicitud_id: id, envio_directo: envioDirecto }) }); flash('Picking cerrado ✓'); setTimeout(() => router.replace('/app/pickeo'), 800); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); setBusy(false); }
  }
  const setB = (i: number, k: keyof Bulto, v: string) => setBultos((p) => p.map((b, j) => j === i ? { ...b, [k]: v } : b));

  if (loading) return (<><div className="topbar"><h2>Picking</h2></div><div className="content"><p className="muted">Cargando…</p></div></>);
  if (!sol) return (<><div className="topbar"><h2>Picking</h2></div><div className="content"><p className="muted">No encontrada. <Link href="/app/pickeo" className="btn">Volver</Link></p></div></>);

  const disponible = sol.estado === 'en_picking';
  const requiereEnvio = ['venta_directa', 'agente_region', 'aereo'].includes(sol.tipo_area);
  const totalPend = lineas.reduce((s, l) => s + Math.max(0, Number(l.pendiente ?? 0)), 0);
  const pesoTotal = bultos.reduce((s, b) => s + (Number(b.peso_kg) || 0), 0);
  const normB = (b: Bulto) => JSON.stringify([String(b.peso_kg ?? ''), String(b.largo_cm ?? ''), String(b.ancho_cm ?? ''), String(b.alto_cm ?? '')]);
  const rowSaved = (i: number) => i < savedBultos.length && normB(savedBultos[i]) === normB(bultos[i]);
  const allSaved = bultos.length > 0 && bultos.length === savedBultos.length && bultos.every((_, i) => rowSaved(i));

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Picking · RL {sol.codigo_rl}</h2><div className="sub">Busca, prepara y arma los bultos</div></div>
        <Link href="/app/pickeo" className="btn">← Volver a la cola</Link>
      </div>
      <div className="content">
        <div className="panel">
          <div className="row">
            <span className="pill">Área<b>{AREA[sol.tipo_area] ?? sol.tipo_area}</b></span>
            <span className="pill">Prioridad<b>{sol.prioridad}</b></span>
            <span className="pill">Estado<b>{sol.estado}</b></span>
            <span className="pill">Pendiente<b>{totalPend} unidades</b></span>
          </div>
        </div>

        {sol.nota_bodega && (
          <div style={{ background: '#fef2f2', border: '2px solid #ef4444', color: '#991b1b', borderRadius: 10, padding: '13px 16px', marginBottom: 16, fontWeight: 800, fontSize: 15 }}>
            ⚠️ ¡{String(sol.nota_bodega).trim().replace(/^[¡!\s]+/, '').replace(/[!\s]+$/, '')}!
          </div>
        )}

        {!disponible ? (
          <div className="panel"><p className="muted">Esta RL no está disponible para picking (estado: {sol.estado}).</p></div>
        ) : (
          <>
            <div className="panel">
              <h3>Productos a preparar</h3>
              <table style={{ marginTop: 10 }}>
                <thead><tr><th>SKU</th><th>Producto</th><th>Ubicación</th><th>Serie solicitada</th><th className="num">Solicitado</th><th className="num">Pickeado</th><th className="num">Pendiente</th></tr></thead>
                <tbody>
                  {lineas.map((l) => {
                    const pend = Number(l.pendiente ?? 0);
                    return (
                      <tr key={l.id}>
                        <td>{l.producto?.sku ?? '—'}</td><td>{l.producto?.nombre ?? '—'}</td>
                        <td className="muted">{l.ubicacion ?? '—'}</td>
                        <td className="muted">{Array.isArray(l.series_solicitadas) && l.series_solicitadas.length ? l.series_solicitadas.join(', ') : '—'}</td>
                        <td className="num">{l.cantidad_solicitada}</td><td className="num">{l.cantidad_pickeada}</td>
                        <td className="num" style={{ color: pend <= 0 ? '#16a34a' : '#b45309', fontWeight: 700 }}>{pend}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="panel">
              <h3>Escanear producto</h3>
              {!serial ? (
                <div className="row">
                  <input placeholder="Código de barra o SKU" value={cod} onChange={(e) => setCod(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') scan(); }} style={{ maxWidth: 320 }} autoFocus />
                  <input type="number" min={1} value={cant} onChange={(e) => setCant(Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: 90 }} />
                  <button className="btn y" onClick={() => scan()} disabled={busy}>Registrar</button>
                  <BarcodeScanner onScan={(c) => { setCod(c); scan(c); }} />
                </div>
              ) : (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 12 }}>
                  <p style={{ fontSize: 12.5, color: '#92400e', marginBottom: 8 }}><b>{serial.producto}</b> lleva número de serie: ingresa una serie por unidad.</p>
                  <div className="row">
                    <input placeholder="Número de serie" value={serialVal} onChange={(e) => setSerialVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') regSerie(); }} style={{ maxWidth: 240 }} autoFocus />
                    <button className="btn y" onClick={regSerie} disabled={busy}>Registrar serie</button>
                    <button className="btn" onClick={() => { setSerial(null); setSerialVal(''); }}>Cancelar</button>
                  </div>
                </div>
              )}
            </div>

            {requiereEnvio ? (
            <div className="panel">
              <h3>Bultos del envío (cajas / palets)</h3>
              <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Pesa y mide cada bulto para el transportista. Puedes agregar varios y guardarlos cuantas veces necesites.</p>


              <table>
                <thead><tr><th>Bulto</th><th>Peso (kg)</th><th>Largo (cm)</th><th>Ancho (cm)</th><th>Alto (cm)</th><th>Estado</th><th></th></tr></thead>
                <tbody>
                  {bultos.map((b, i) => (
                    <tr key={i}>
                      <td>#{i + 1}</td>
                      <td><input type="number" min={0} value={b.peso_kg} onChange={(e) => setB(i, 'peso_kg', e.target.value)} style={{ width: 90 }} /></td>
                      <td><input type="number" min={0} value={b.largo_cm} onChange={(e) => setB(i, 'largo_cm', e.target.value)} style={{ width: 90 }} /></td>
                      <td><input type="number" min={0} value={b.ancho_cm} onChange={(e) => setB(i, 'ancho_cm', e.target.value)} style={{ width: 90 }} /></td>
                      <td><input type="number" min={0} value={b.alto_cm} onChange={(e) => setB(i, 'alto_cm', e.target.value)} style={{ width: 90 }} /></td>
                      <td>{rowSaved(i)
                        ? <span style={{ color: '#15803d', fontWeight: 700, fontSize: 12.5 }}>✓ Guardado</span>
                        : <span style={{ color: '#b45309', fontWeight: 700, fontSize: 12.5 }}>● Sin guardar</span>}</td>
                      <td><button className="btn" style={{ padding: '3px 8px', color: '#991b1b' }} onClick={() => setBultos((p) => p.filter((_, j) => j !== i))}>Quitar</button></td>
                    </tr>
                  ))}
                  {!bultos.length && <tr><td colSpan={7} className="muted" style={{ padding: 12 }}>Aún no hay bultos. Agrega al menos uno.</td></tr>}
                </tbody>
              </table>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn" onClick={() => setBultos((p) => [...p, { peso_kg: '', largo_cm: '', ancho_cm: '', alto_cm: '' }])}>+ Agregar bulto</button>
                <button className="btn y" onClick={guardarBultos} disabled={savingB || allSaved}>{savingB ? 'Guardando…' : allSaved ? '✓ Bultos guardados' : 'Guardar bultos'}</button>
                <span className="muted">{bultos.length} en edición · {pesoTotal.toFixed(1)} kg{!allSaved && bultos.length > 0 ? ' · cambios sin guardar' : ''}</span>
              </div>
            </div>
            ) : (
              <div className="panel"><p className="muted" style={{ fontSize: 13 }}>Movimiento interno ({sol.tipo_area === 'devolucion' ? 'devolución' : 'mantención'}): el producto vuelve a su ubicación en bodega. No requiere bultos ni envío.</p></div>
            )}

            <div className="panel">
              {requiereEnvio && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, cursor: 'pointer', fontSize: 13.5 }}>
                  <input type="checkbox" checked={envioDirecto} onChange={(e) => setEnvioDirecto(e.target.checked)} style={{ width: 'auto' }} />
                  <span><b>Incluye máquina(s) — envío directo en camión</b> (con o sin bultos)</span>
                </label>
              )}
              {envioDirecto && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: 8, padding: '10px 12px', marginBottom: 12, fontSize: 12.5, fontWeight: 600 }}>
                  ⚠️ Esta RL incluye máquina(s) que van directas en camión. Puede ir con o sin bultos adicionales. Queda registrado en la solicitud.
                </div>
              )}
              <button className="btn y" style={{ width: '100%' }} onClick={cerrar} disabled={busy}>
                Cerrar picking {totalPend > 0 ? `(faltan ${totalPend})` : '(completo)'}
              </button>
              <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Al cerrar se guardan los bultos y la RL pasa a inspección del jefe/asistente.</p>
            </div>
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
