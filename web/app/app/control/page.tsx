'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api, exportCSV } from '@/lib/api';

const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};
const fmtDT = (s?: string | null) =>
  s ? new Date(s).toLocaleString('es-CL', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

type Col = { key: string; label: string; text: (r: any) => string; render: (r: any) => React.ReactNode };

const COLS: Col[] = [
  { key: 'rl', label: 'RL', text: (r) => r.codigo_rl, render: (r) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{r.codigo_rl}</span> },
  { key: 'area', label: 'Área', text: (r) => `${AREA[r.tipo_area] ?? r.tipo_area ?? ''} ${r.sucursal_destino_nombre ?? ''}`, render: (r) => (<div>{AREA[r.tipo_area] ?? r.tipo_area ?? '—'}{r.sucursal_destino_nombre && <div className="muted" style={{ fontSize: 11 }}>{r.sucursal_destino_nombre}</div>}</div>) },
  { key: 'prioridad', label: 'Prioridad', text: (r) => r.prioridad ?? '', render: (r) => <span className={`badge b-${r.prioridad}`}>{r.prioridad}</span> },
  {
    key: 'creada', label: 'Creada (pendiente)',
    text: (r) => `${r.creador ?? ''} ${fmtDT(r.created_at)}`,
    render: (r) => (<div><div>{fmtDT(r.created_at)}</div><div className="muted" style={{ fontSize: 11 }}>{r.creador ?? '—'}</div></div>),
  },
  {
    key: 'activacion', label: 'Activación (picking)',
    text: (r) => `${r.activador ?? ''} ${fmtDT(r.fecha_activacion)}`,
    render: (r) => (<div><div>{fmtDT(r.fecha_activacion)}</div><div className="muted" style={{ fontSize: 11 }}>{r.activador ?? '—'}</div></div>),
  },
  {
    key: 'pickeo', label: 'Picking',
    text: (r) => `${r.pickeador ?? ''} ${fmtDT(r.fecha_pickeo)}`,
    render: (r) => (<div><div>{fmtDT(r.fecha_pickeo)}</div><div className="muted" style={{ fontSize: 11 }}>{r.pickeador ?? '—'}</div></div>),
  },
  {
    key: 'despacho', label: 'Despacho',
    text: (r) => `${r.despachador ?? ''} ${fmtDT(r.fecha_despacho)}`,
    render: (r) => (<div><div>{fmtDT(r.fecha_despacho)}</div><div className="muted" style={{ fontSize: 11 }}>{r.despachador ?? '—'}</div></div>),
  },
  { key: 'estado', label: 'Estado actual', text: (r) => r.estado ?? '', render: (r) => <span className={`badge b-${r.estado}`}>{r.estado}</span> },
];

export default function ControlPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api<any>('/solicitudes/control?limit=300'); setRows(res.data || []); }
    catch { setRows([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const setF = (k: string, v: string) => setFiltros((p) => ({ ...p, [k]: v }));
  const filtradas = rows.filter((r) =>
    COLS.every((c) => { const f = (filtros[c.key] || '').toLowerCase(); return !f || c.text(r).toLowerCase().includes(f); }));

  function exportar() {
    exportCSV('control_envios.csv', COLS.map((c) => c.label), filtradas.map((r) => COLS.map((c) => c.text(r))));
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><h2>Control de envíos</h2><div className="sub">Ciclo completo de cada RL · {filtradas.length} de {rows.length}</div></div><button className="btn" onClick={exportar}>Exportar Excel</button></div>
      <div className="content">
        <div className="panel" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>{COLS.map((c) => <th key={c.key}>{c.label}</th>)}<th>Detalle</th></tr>
              <tr>
                {COLS.map((c) => (
                  <th key={c.key}>
                    <input placeholder="filtrar…" value={filtros[c.key] || ''} onChange={(e) => setF(c.key, e.target.value)}
                      style={{ padding: '5px 8px', fontSize: 12, fontWeight: 400 }} />
                  </th>
                ))}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map((r) => (
                <tr key={r.id}>{COLS.map((c) => <td key={c.key}>{c.render(r)}</td>)}<td><Link href={`/app/solicitudes/${r.id}`} className="btn" style={{ padding: '5px 12px', whiteSpace: 'nowrap' }}>Ver</Link></td></tr>
              ))}
              {!filtradas.length && !loading && (
                <tr><td colSpan={COLS.length + 1} className="muted" style={{ padding: 20 }}>Sin resultados.</td></tr>
              )}
            </tbody>
          </table>
          {loading && <p className="muted" style={{ marginTop: 10 }}>Cargando…</p>}
        </div>
      </div>
    </>
  );
}
