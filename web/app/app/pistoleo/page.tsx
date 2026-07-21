'use client';
import { useState } from 'react';
import { api, fmtCLP } from '@/lib/api';

type Item = { sku: string; nombre: string; serie: string | null; cantidad: number; precio: number };
const PREF: Record<string, string> = {
  '140': 'Venta directa · sucursal central', '180': 'Agentes de venta · regiones',
  '200': 'Devolución', '220': 'Aéreo · prioridad de salida', '240': 'Mantención interna',
};
const rnd = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');

export default function PistoleoPage() {
  const [codigoRl, setCodigoRl] = useState('');
  const [solicitud, setSolicitud] = useState<any | null>(null);
  const [items, setItems] = useState<Record<string, Item>>({});
  const [total, setTotal] = useState(0);
  const [codigoProd, setCodigoProd] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [serial, setSerial] = useState<{ codigo: string; producto: string } | null>(null);
  const [serialVal, setSerialVal] = useState('');
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3000); };
  const activada = solicitud && solicitud.estado === 'en_picking';

  function upsert(linea: any, nombre: string, sku: string) {
    setItems((prev) => ({
      ...prev,
      [linea.id]: { sku, nombre, serie: linea.numero_serie ?? null, cantidad: linea.cantidad_pickeada, precio: Number(linea.precio_unitario_clp) },
    }));
  }

  async function scanRl() {
    if (codigoRl.length < 3) return flash('Código RL inválido', 'err');
    setBusy(true);
    try {
      const res = await api<any>('/pistoleo/escanear-rl', { method: 'POST', body: JSON.stringify({ codigo_rl: codigoRl }) });
      setSolicitud(res.solicitud);
      const map: Record<string, Item> = {}; let t = 0;
      for (const l of res.lineas || []) {
        map[l.id] = { sku: '—', nombre: '(línea previa)', serie: l.numero_serie ?? null, cantidad: l.cantidad_pickeada, precio: Number(l.precio_unitario_clp) };
        t += l.cantidad_pickeada * Number(l.precio_unitario_clp);
      }
      setItems(map); setTotal(t); setSerial(null);
      flash(res.requiere_activacion ? 'RL pendiente — debe activarse' : 'RL lista para pistolear');
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  async function activar() {
    if (!solicitud) return;
    setBusy(true);
    try {
      const res = await api<any>(`/solicitudes/${solicitud.id}/activar`, { method: 'POST' });
      setSolicitud(res);
      flash('RL activada — en picking');
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  async function scanProd() {
    if (!activada) return flash('Activa la RL primero', 'err');
    if (!codigoProd.trim()) return;
    setBusy(true);
    try {
      const res = await api<any>('/pistoleo/escanear-producto', {
        method: 'POST', body: JSON.stringify({ solicitud_id: solicitud.id, codigo: codigoProd.trim(), cantidad }),
      });
      if (res.requiere_serie) {
        setSerial({ codigo: codigoProd.trim(), producto: res.producto });
        setSerialVal(''); setCantidad(1);
        flash('Producto con serie: se registra 1 por línea (la cantidad no aplica). Ingresa el N° de serie.', 'err');
      } else {
        upsert(res.linea, res.producto, res.sku); setTotal(res.total_clp);
        setCodigoProd(''); setCantidad(1); flash(`+ ${res.producto}`);
      }
    } catch (e) { flash(e instanceof Error ? e.message : 'Producto no encontrado', 'err'); } finally { setBusy(false); }
  }

  async function registrarSerie() {
    if (!serial || !serialVal.trim()) return;
    setBusy(true);
    try {
      const res = await api<any>('/pistoleo/escanear-producto', {
        method: 'POST', body: JSON.stringify({ solicitud_id: solicitud.id, codigo: serial.codigo, numero_serie: serialVal.trim() }),
      });
      upsert(res.linea, res.producto, res.sku); setTotal(res.total_clp);
      setSerial(null); setSerialVal(''); setCodigoProd(''); setCantidad(1);
      flash(`+ ${res.producto} (serie ${res.linea.numero_serie})`);
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  async function confirmar() {
    if (!solicitud) return;
    setBusy(true);
    try {
      const res = await api<any>('/pistoleo/confirmar', { method: 'POST', body: JSON.stringify({ solicitud_id: solicitud.id }) });
      flash(`Picking confirmado · ${fmtCLP(res.total_clp)}`);
      setSolicitud(null); setItems({}); setTotal(0); setCodigoRl(''); setSerial(null);
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  const lista = Object.entries(items);
  const totalUnidades = lista.reduce((s, [, it]) => s + it.cantidad, 0);

  return (
    <>
      <div className="topbar"><h2>Pistoleo</h2><div className="sub">Escaneo de RL y productos</div></div>
      <div className="content">
        <div className="panel">
          <h3>1 · Escanear solicitud (RL)</h3>
          <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>El prefijo (3 dígitos) define el área automáticamente.</p>
          <div className="row">
            <input placeholder="Escanea el código RL (15 dígitos)" value={codigoRl}
              onChange={(e) => setCodigoRl(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') scanRl(); }} style={{ maxWidth: 380 }} />
            <button className="btn y" onClick={scanRl} disabled={busy}>Escanear</button>
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            {Object.keys(PREF).map((p) => (
              <button key={p} className="btn" onClick={() => setCodigoRl(p + rnd(12))}>{p}…</button>
            ))}
          </div>
          {solicitud && (
            <>
              <div className="row" style={{ marginTop: 12 }}>
                <span className="pill">RL<b>{solicitud.codigo_rl}</b></span>
                <span className="pill">Área<b>{solicitud.tipo_area}</b></span>
                <span className="pill">Prioridad<b>{solicitud.prioridad}</b></span>
                <span className="pill">Estado<b>{solicitud.estado}</b></span>
              </div>
              {solicitud.estado === 'pendiente' && (
                <div className="row" style={{ marginTop: 12 }}>
                  <span className="muted" style={{ fontSize: 12.5 }}>La RL está pendiente. El jefe/asistente debe activarla para iniciar el picking.</span>
                  <button className="btn y" onClick={activar} disabled={busy}>Activar RL para picking</button>
                </div>
              )}
            </>
          )}
        </div>

        {activada && (
          <div className="panel">
            <h3>2 · Escanear productos</h3>
            <p className="muted" style={{ fontSize: 12, marginBottom: 8 }}>Por código de barra (o SKU). Indica la cantidad y presiona Añadir. Los productos con número de serie se registran de a uno.</p>
            {!serial ? (
              <div className="row">
                <input placeholder="Código de barra o SKU" value={codigoProd}
                  onChange={(e) => setCodigoProd(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') scanProd(); }} style={{ maxWidth: 320 }} />
                <input type="number" min={1} value={cantidad} onChange={(e) => setCantidad(Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: 90 }} title="Cantidad (no aplica a productos con serie)" />
                <button className="btn y" onClick={scanProd} disabled={busy}>Añadir</button>
              </div>
            ) : (
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 12 }}>
                <p style={{ fontSize: 12.5, color: '#92400e', marginBottom: 8 }}>
                  <b>{serial.producto}</b> lleva número de serie: se registra <b>1 por línea</b> con serie única (la cantidad no aplica). Ingresa una serie por unidad.
                </p>
                <div className="row">
                  <input placeholder="Número de serie" value={serialVal}
                    onChange={(e) => setSerialVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') registrarSerie(); }} style={{ maxWidth: 240 }} autoFocus />
                  <button className="btn y" onClick={registrarSerie} disabled={busy}>Registrar serie</button>
                  <button className="btn" onClick={() => { setSerial(null); setSerialVal(''); }}>Cancelar</button>
                </div>
              </div>
            )}

            {lista.length > 0 ? (
              <>
                <table style={{ marginTop: 14 }}>
                  <thead><tr><th>SKU</th><th>Producto</th><th>N° serie</th><th className="num">Cant.</th><th className="num">Subtotal</th></tr></thead>
                  <tbody>
                    {lista.map(([id, it]) => (
                      <tr key={id}>
                        <td>{it.sku}</td><td>{it.nombre}</td>
                        <td className="muted">{it.serie ?? '—'}</td>
                        <td className="num">{it.cantidad}</td>
                        <td className="num">{fmtCLP(it.cantidad * it.precio)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="tot">
                  <span>{lista.length} líneas · <b>{totalUnidades} unidades</b> · total</span>
                  <span className="v">{fmtCLP(total)}</span>
                </div>
                <button className="btn y" style={{ width: '100%', marginTop: 12 }} onClick={confirmar} disabled={busy}>Confirmar picking</button>
                <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>Tras confirmar, el jefe/asistente genera la orden de envío desde <b>Solicitudes</b> (ahí se descuenta del inventario).</p>
              </>
            ) : (
              <p className="muted" style={{ marginTop: 12, fontSize: 12.5 }}>Sin productos escaneados aún.</p>
            )}
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
