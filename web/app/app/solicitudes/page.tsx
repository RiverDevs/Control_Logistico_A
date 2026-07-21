'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import BarcodeScanner from '@/components/BarcodeScanner';

const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};
const rnd = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
type Item = { codigo: string; cantidad: number; serie: string | null; sku: string; nombre: string };
type SerieDisp = { numero_serie: string; reservada?: boolean; reserva_para?: string | null; reserva_vendedora?: string | null };
type Pend = { codigo: string; sku: string; nombre: string; disponibles: SerieDisp[] };

export default function SolicitudesPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [estado, setEstado] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3200); };

  const [nueva, setNueva] = useState(false);
  const [codigoRl, setCodigoRl] = useState('');
  const [prioridad, setPrioridad] = useState('normal');
  const [items, setItems] = useState<Item[]>([]);
  const [cod, setCod] = useState(''); const [cant, setCant] = useState(1);
  const [pend, setPend] = useState<Pend | null>(null);
  const [serie, setSerie] = useState('');
  const [busy, setBusy] = useState(false);
  const [notaBodega, setNotaBodega] = useState('');
  const [sucursales, setSucursales] = useState<any[]>([]);
  const [destino, setDestino] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: '50' });
      if (estado) q.set('estado', estado);
      const res = await api<any>(`/solicitudes?${q.toString()}`);
      setRows(res.data || []);
    } catch { setRows([]); } finally { setLoading(false); }
  }, [estado]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api<any>('/reservas/sucursales').then((r) => setSucursales(r.data || [])).catch(() => {}); }, []);

  async function agregar(codeArg?: string) {
    const c = (codeArg ?? cod).trim();
    if (!c) return;
    try {
      const p = await api<any>(`/productos/buscar?codigo=${encodeURIComponent(c)}`);
      if (p.requiere_serie) {
        const r = await api<any>(`/unidades/disponibles?producto_id=${p.id}`);
        setPend({ codigo: c, sku: p.sku, nombre: p.nombre, disponibles: (r.data || []) as SerieDisp[] });
        setSerie('');
      } else { setItems((x) => [...x, { codigo: c, cantidad: cant, serie: null, sku: p.sku, nombre: p.nombre }]); setCod(''); setCant(1); }
    } catch (e) { flash(e instanceof Error ? e.message : 'Producto no encontrado', 'err'); }
  }
  function agregarConSerie() {
    if (!pend || !serie) return flash('Elige una serie disponible', 'err');
    if (items.some((it) => it.sku === pend.sku && it.serie === serie)) return flash(`La serie ${serie} ya fue agregada a esta RL.`, 'err');
    const sd = pend.disponibles.find((s) => s.numero_serie === serie);
    if (sd?.reservada) {
      const para = sd.reserva_para ?? 'otra sucursal';
      const vend = sd.reserva_vendedora ? ` (${sd.reserva_vendedora})` : '';
      if (!window.confirm(`La serie ${serie} está RESERVADA para ${para}${vend}. ¿Asignarla a esta RL de todas formas?`)) return;
    }
    setItems((x) => [...x, { codigo: pend.codigo, cantidad: 1, serie, sku: pend.sku, nombre: pend.nombre }]);
    setPend(null); setSerie(''); setCod('');
  }
  async function crear() {
    if (!/^\d{15}$/.test(codigoRl)) return flash('El código RL debe tener 15 dígitos', 'err');
    if (!items.length) return flash('Agrega al menos un producto', 'err');
    if (['140', '180'].includes(codigoRl.slice(0, 3)) && !destino) return flash('Elige la sucursal/destino para este prefijo', 'err');
    setBusy(true);
    try {
      await api('/solicitudes', { method: 'POST', body: JSON.stringify({ codigo_rl: codigoRl, prioridad, nota_bodega: notaBodega, sucursal_destino_id: destino || undefined, items: items.map((i) => ({ codigo: i.codigo, cantidad: i.cantidad, serie: i.serie })) }) });
      flash('RL creada (pendiente). Actívala para el picking.');
      setNueva(false); setCodigoRl(''); setItems([]); setPrioridad('normal'); setPend(null); setNotaBodega(''); setDestino('');
      await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Solicitudes (RL)</h2><div className="sub">Pedidos al área de logística</div></div>
        <button className="btn y" onClick={() => setNueva((v) => !v)}>{nueva ? 'Cerrar' : '+ Nueva RL'}</button>
      </div>
      <div className="content">
        {nueva && (
          <div className="panel">
            <h3>Nueva RL con productos solicitados</h3>
            <div className="row" style={{ marginTop: 10 }}>
              <input placeholder="Código RL (15 dígitos)" value={codigoRl} onChange={(e) => setCodigoRl(e.target.value)} style={{ maxWidth: 260 }} />
              {['140', '180', '200', '220', '240'].map((p) => (<button key={p} className="btn" onClick={() => setCodigoRl(p + rnd(12))}>{p}…</button>))}
              <select value={prioridad} onChange={(e) => setPrioridad(e.target.value)} style={{ maxWidth: 140 }}>
                <option value="normal">Normal</option><option value="alta">Alta</option><option value="urgente">Urgente</option>
              </select>
            </div>
            {['140', '180', '200', '220', '240'].includes(codigoRl.slice(0, 3)) && (
              <div className="row" style={{ marginTop: 10 }}>
                <select value={destino} onChange={(e) => setDestino(e.target.value)} style={{ maxWidth: 320 }}>
                  <option value="">— {codigoRl.slice(0, 3) === '180' ? 'sucursal de región' : codigoRl.slice(0, 3) === '140' ? 'casa central' : 'sucursal / destino'} ({['140', '180'].includes(codigoRl.slice(0, 3)) ? 'obligatorio' : 'opcional'}) —</option>
                  {sucursales.filter((x) => (codigoRl.slice(0, 3) === '180' ? x.tipo === 'region' : codigoRl.slice(0, 3) === '140' ? x.tipo === 'central' : true)).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                </select>
              </div>
            )}
            <div className="row" style={{ marginTop: 10 }}>
              <input placeholder="Nota / advertencia para bodegueros (opcional)" value={notaBodega} onChange={(e) => setNotaBodega(e.target.value)} style={{ maxWidth: 520, borderColor: '#fca5a5' }} />
            </div>
            {!pend ? (
              <div className="row" style={{ marginTop: 12 }}>
                <input placeholder="SKU o código de barra del producto" value={cod} onChange={(e) => setCod(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') agregar(); }} style={{ maxWidth: 320 }} />
                <input type="number" min={1} value={cant} onChange={(e) => setCant(Math.max(1, parseInt(e.target.value, 10) || 1))} style={{ width: 90 }} title="Cantidad (no aplica a productos con serie)" />
                <button className="btn" onClick={() => agregar()}>Agregar producto</button>
                <BarcodeScanner onScan={(c) => { setCod(c); agregar(c); }} />
              </div>
            ) : (
              <div style={{ marginTop: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 12 }}>
                <p style={{ fontSize: 12.5, color: '#92400e', marginBottom: 8 }}><b>{pend.nombre}</b> ({pend.sku}) lleva serie. Elige la unidad solicitada del stock disponible:</p>
                {pend.disponibles.length === 0 ? (
                  <div className="row"><span className="muted">No hay unidades disponibles de este producto.</span><button className="btn" onClick={() => setPend(null)}>Cancelar</button></div>
                ) : (
                  <div className="row">
                    <select value={serie} onChange={(e) => setSerie(e.target.value)} style={{ maxWidth: 300 }}>
                      <option value="">— elige una serie ({pend.disponibles.length} disp.) —</option>
                      {pend.disponibles.map((s) => <option key={s.numero_serie} value={s.numero_serie}>{s.numero_serie}{s.reservada ? ` — ★ Reservada${s.reserva_para ? ' · ' + s.reserva_para : ''}` : ''}</option>)}
                    </select>
                    <button className="btn y" onClick={agregarConSerie}>Agregar con serie</button>
                    <button className="btn" onClick={() => { setPend(null); setSerie(''); }}>Cancelar</button>
                  </div>
                )}
              </div>
            )}
            {items.length > 0 && (
              <table style={{ marginTop: 12 }}>
                <thead><tr><th>Producto</th><th>Serie solicitada</th><th className="num">Cant.</th><th></th></tr></thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={i}>
                      <td>{it.nombre} <span className="muted">({it.sku})</span></td>
                      <td className="muted">{it.serie ?? '—'}</td>
                      <td className="num">{it.cantidad}</td>
                      <td><button className="btn" style={{ padding: '3px 8px', color: '#991b1b' }} onClick={() => setItems((p) => p.filter((_, j) => j !== i))}>Quitar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <button className="btn y" style={{ marginTop: 14 }} onClick={crear} disabled={busy}>{busy ? 'Creando…' : 'Crear RL'}</button>
          </div>
        )}

        <div className="panel">
          <div className="row" style={{ marginBottom: 14 }}>
            <select value={estado} onChange={(e) => setEstado(e.target.value)} style={{ maxWidth: 220 }}>
              <option value="">Todos los estados</option>
              <option value="pendiente">Pendiente</option><option value="en_picking">En picking</option>
              <option value="preparado">Preparado</option><option value="despachado">Despachado</option>
              <option value="devuelto">Devuelto</option><option value="entregado">Entregado</option><option value="cerrado">Cerrado</option>
            </select>
            <span className="muted">{loading ? 'Cargando…' : `${rows.length} solicitudes`}</span>
          </div>
          <table>
            <thead><tr><th>Código RL</th><th>Área</th><th>Estado</th><th>Prioridad</th><th>Fecha</th><th>Acción</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{s.codigo_rl}</td>
                  <td>{AREA[s.tipo_area] ?? s.tipo_area ?? '—'}{s.sucursal_destino_nombre && <div className="muted" style={{ fontSize: 11 }}>{s.sucursal_destino_nombre}</div>}</td>
                  <td><span className={`badge b-${s.estado}`}>{s.estado}</span></td>
                  <td><span className={`badge b-${s.prioridad}`}>{s.prioridad}</span></td>
                  <td className="muted">{(s.created_at || '').slice(0, 10)}</td>
                  <td><Link href={`/app/solicitudes/${s.id}`} className="btn" style={{ padding: '5px 12px', whiteSpace: 'nowrap' }}>Ver</Link></td>
                </tr>
              ))}
              {!rows.length && !loading && (<tr><td colSpan={6} className="muted" style={{ padding: 20 }}>No hay solicitudes. Crea una con "+ Nueva RL".</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
