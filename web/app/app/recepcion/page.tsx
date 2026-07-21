'use client';
import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import BarcodeScanner from '@/components/BarcodeScanner';

const fmtDT = (s?: string | null) => s ? new Date(s).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

export default function RecepcionPage() {
  const [cod, setCod] = useState('');
  const [prod, setProd] = useState<any | null>(null);
  const [series, setSeries] = useState<string[]>([]);
  const [serieInput, setSerieInput] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [ubicacion, setUbicacion] = useState('');
  const [busy, setBusy] = useState(false);
  const [recientes, setRecientes] = useState<any[]>([]);
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3200); };

  const loadRec = useCallback(async () => {
    try { const r = await api<any>('/recepcion/recientes'); setRecientes(r.data || []); } catch { setRecientes([]); }
  }, []);
  useEffect(() => { loadRec(); }, [loadRec]);

  async function buscar(codeArg?: string) {
    const c = (codeArg ?? cod).trim();
    if (!c) return;
    try {
      const p = await api<any>(`/productos/buscar?codigo=${encodeURIComponent(c)}`);
      setProd(p); setSeries([]); setSerieInput(''); setCantidad(1); setUbicacion('');
    } catch (e) { flash(e instanceof Error ? e.message : 'Producto no encontrado', 'err'); setProd(null); }
  }
  function addSerie(s?: string) {
    const v = (s ?? serieInput).trim();
    if (!v) return;
    if (series.includes(v)) return flash('Serie ya agregada', 'err');
    setSeries((x) => [...x, v]); setSerieInput('');
  }
  async function ingresar() {
    if (!prod) return;
    if (prod.requiere_serie && !series.length) return flash('Agrega al menos una serie', 'err');
    setBusy(true);
    try {
      const body: any = { codigo: prod.sku, ubicacion: ubicacion || undefined };
      if (prod.requiere_serie) body.series = series; else body.cantidad = cantidad;
      const res = await api<any>('/recepcion', { method: 'POST', body: JSON.stringify(body) });
      flash(`${res.mensaje} · stock ahora: ${res.saldo}`);
      setProd(null); setCod(''); setSeries([]); setCantidad(1); setUbicacion('');
      await loadRec();
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="topbar"><h2>Recepción de importación</h2><div className="sub">Ingresa al inventario lo que llega del proveedor</div></div>
      <div className="content">
        <div className="panel">
          <h3>Producto recibido</h3>
          <div className="row" style={{ marginTop: 10 }}>
            <input placeholder="Código de barra o SKU" value={cod} onChange={(e) => setCod(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') buscar(); }} style={{ maxWidth: 320 }} />
            <button className="btn" onClick={() => buscar()}>Buscar</button>
            <BarcodeScanner onScan={(c) => { setCod(c); buscar(c); }} />
          </div>

          {prod && (
            <div style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
              <div className="row" style={{ marginBottom: 10 }}>
                <span className="pill">Producto<b>{prod.nombre}</b></span>
                <span className="pill">SKU<b>{prod.sku}</b></span>
                <span className="pill">Serie<b>{prod.requiere_serie ? 'Sí' : 'No'}</b></span>
              </div>

              {prod.requiere_serie ? (
                <>
                  <p className="muted" style={{ fontSize: 12.5, marginBottom: 6 }}>Ingresa el número de serie de cada unidad recibida (uno por unidad).</p>
                  <div className="row">
                    <input placeholder="Número de serie" value={serieInput} onChange={(e) => setSerieInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addSerie(); }} style={{ maxWidth: 260 }} />
                    <button className="btn" onClick={() => addSerie()}>Agregar serie</button>
                    <BarcodeScanner onScan={(c) => addSerie(c)} label="📷 Serie" />
                    <span className="muted">{series.length} unidades</span>
                  </div>
                  {series.length > 0 && (
                    <table style={{ marginTop: 12, maxWidth: 460 }}>
                      <thead><tr><th>#</th><th>N° serie</th><th></th></tr></thead>
                      <tbody>
                        {series.map((s, i) => (
                          <tr key={s}><td>{i + 1}</td><td>{s}</td>
                            <td><button className="btn" style={{ padding: '3px 8px', color: '#991b1b' }} onClick={() => setSeries((x) => x.filter((_, j) => j !== i))}>Quitar</button></td></tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              ) : (
                <div className="row">
                  <span className="muted">Cantidad recibida:</span>
                  <input type="number" min={1} value={cantidad} onChange={(e) => setCantidad(Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: 110 }} />
                </div>
              )}

              <div className="row" style={{ marginTop: 12 }}>
                <input placeholder="Ubicación (pasillo/rack, opcional)" value={ubicacion} onChange={(e) => setUbicacion(e.target.value)} style={{ maxWidth: 240 }} />
                <button className="btn y" onClick={ingresar} disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar al inventario'}</button>
              </div>
              <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Se suma al stock de Casa Matriz, se crean las unidades con serie y queda registrado en el kardex y la auditoría.</p>
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Recepciones recientes</h3>
          <table style={{ marginTop: 10 }}>
            <thead><tr><th>Fecha</th><th>Producto</th><th className="num">Ingresó</th><th className="num">Stock resultante</th></tr></thead>
            <tbody>
              {recientes.map((r, i) => (
                <tr key={i}><td className="muted">{fmtDT(r.created_at)}</td>
                  <td>{r.producto?.nombre} <span className="muted">({r.producto?.sku})</span></td>
                  <td className="num" style={{ color: '#166534', fontWeight: 700 }}>+{r.cantidad}</td>
                  <td className="num">{r.saldo}</td></tr>
              ))}
              {!recientes.length && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>Sin recepciones aún.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
