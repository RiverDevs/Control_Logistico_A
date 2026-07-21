'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import BarcodeScanner from '@/components/BarcodeScanner';

const EST: Record<string, { l: string; c: string }> = {
  disponible: { l: 'Disponible', c: 'b-entregado' },
  reservado: { l: 'Reservada', c: 'b-pendiente' },
  despachado: { l: 'Despachado', c: 'b-despachado' },
  reparacion: { l: 'En reparación', c: 'b-reponer' },
};

export default function SeriesPage() {
  const [cod, setCod] = useState('');
  const [prod, setProd] = useState<any | null>(null);
  const [series, setSeries] = useState<any[]>([]);
  const [fSerie, setFSerie] = useState('');
  const [fEstado, setFEstado] = useState('disponible');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function verProducto(codeArg?: string) {
    const c = (codeArg ?? cod).trim();
    if (!c) return;
    setBusy(true); setErr(''); setProd(null); setSeries([]); setFSerie('');
    try {
      const p = await api<any>(`/productos/buscar?codigo=${encodeURIComponent(c)}`);
      setProd(p);
      const r = await api<any>(`/unidades?producto_id=${p.id}`);
      setSeries(r.data || []);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Producto no encontrado'); } finally { setBusy(false); }
  }

  const cuenta = (e: string) => series.filter((u) => u.estado === e).length;
  const filtradas = series
    .filter((u) => fEstado === 'todas' || u.estado === fEstado)
    .filter((u) => !fSerie.trim() || u.numero_serie.toLowerCase().includes(fSerie.trim().toLowerCase()));

  return (
    <>
      <div className="topbar"><h2>Series por producto</h2><div className="sub">Elige el producto y revisa sus series en stock</div></div>
      <div className="content">
        <div className="panel">
          <h3>Producto</h3>
          <div className="row" style={{ marginTop: 10 }}>
            <input placeholder="Código de barra o SKU" value={cod} onChange={(e) => setCod(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') verProducto(); }} style={{ maxWidth: 320 }} autoFocus />
            <button className="btn y" onClick={() => verProducto()} disabled={busy}>Ver series</button>
            <BarcodeScanner onScan={(c) => { setCod(c); verProducto(c); }} />
          </div>
          {err && <p style={{ marginTop: 12, color: '#991b1b', fontSize: 13 }}>{err}</p>}

          {prod && (
            <div style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
              <div className="row" style={{ marginBottom: 10 }}>
                <span className="pill">Producto<b>{prod.nombre}</b></span>
                <span className="pill">SKU<b>{prod.sku}</b></span>
                <span className="pill">Serie<b>{prod.requiere_serie ? 'Sí' : 'No'}</b></span>
              </div>

              {!prod.requiere_serie ? (
                <p className="muted">Este producto no maneja número de serie.</p>
              ) : (
                <>
                  <div className="row" style={{ marginBottom: 12, gap: 10 }}>
                    <input placeholder="Buscar una serie específica…" value={fSerie} onChange={(e) => setFSerie(e.target.value)} style={{ maxWidth: 280 }} />
                    <select value={fEstado} onChange={(e) => setFEstado(e.target.value)} style={{ maxWidth: 200 }}>
                      <option value="disponible">Disponibles ({cuenta('disponible')})</option>
                      <option value="reservado">Reservadas ({cuenta('reservado')})</option>
                      <option value="despachado">Despachadas ({cuenta('despachado')})</option>
                      <option value="reparacion">En reparación ({cuenta('reparacion')})</option>
                      <option value="todas">Todas ({series.length})</option>
                    </select>
                    <span className="muted">{filtradas.length} series</span>
                  </div>
                  <table>
                    <thead><tr><th>N° serie</th><th>Estado</th><th>RL asociada</th></tr></thead>
                    <tbody>
                      {filtradas.map((u) => {
                        const e = EST[u.estado] ?? { l: u.estado, c: 'b-normal' };
                        return (
                          <tr key={u.numero_serie}>
                            <td style={{ fontFamily: 'monospace' }}>{u.numero_serie}{u.reserva_para && <div style={{ fontFamily: 'inherit', fontSize: 11, color: '#92400e' }}>★ Reservada · {u.reserva_para}{u.reserva_vendedora ? ` (${u.reserva_vendedora})` : ''}</div>}</td>
                            <td><span className={`badge ${e.c}`}>{e.l}</span></td>
                            <td className="muted">{u.solicitud?.codigo_rl ?? '—'}</td>
                          </tr>
                        );
                      })}
                      {!filtradas.length && <tr><td colSpan={3} className="muted" style={{ padding: 16 }}>Sin series para este filtro.</td></tr>}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
