'use client';
import { useEffect, useState, useCallback } from 'react';
import { api, fmtCLP, exportCSV } from '@/lib/api';

const MOV: Record<string, string> = { despacho: 'Despacho', devolucion: 'Devolución', ingreso: 'Ingreso', ajuste: 'Ajuste' };
const ESTADO: Record<string, { label: string; cls: string }> = {
  critico: { label: 'Crítico', cls: 'b-critico' }, reponer: { label: 'Reponer', cls: 'b-reponer' }, ok: { label: 'OK', cls: 'b-ok' },
};
const fmtDT = (s?: string | null) => s ? new Date(s).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

export default function ProductosPage() {
  const [all, setAll] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<{ p: any; series: any[] } | null>(null);
  const limit = 15;

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api<any>('/productos?limit=300'); setAll(res.data || []); }
    catch { setAll([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function verSeries(p: any) {
    setModal({ p, series: [] });
    try { const r = await api<any>(`/unidades?producto_id=${p.id}`); setModal({ p, series: r.data || [] }); } catch { setModal({ p, series: [] }); }
  }

  const q = search.toLowerCase();
  const filtradas = all.filter((p) =>
    (!q || p.sku.toLowerCase().includes(q) || p.nombre.toLowerCase().includes(q) || (p.codigo_barra ?? '').toLowerCase().includes(q)) &&
    (filtro === 'todos' || p.estado_stock === filtro));
  const pages = Math.max(1, Math.ceil(filtradas.length / limit));
  const pag = filtradas.slice((page - 1) * limit, page * limit);
  const criticos = all.filter((p) => p.estado_stock === 'critico').length;
  const reponer = all.filter((p) => p.estado_stock === 'reponer').length;

  function exportar() {
    exportCSV('inventario.csv',
      ['SKU', 'Código barra', 'Producto', 'Categoría', 'Stock', 'Series disp.', 'Mínimo', 'Reorden', 'Estado', 'Ubicación'],
      filtradas.map((p) => [p.sku, p.codigo_barra ?? '', p.nombre, p.categoria_nombre ?? '', p.stock_actual, p.series_disponibles ?? '', p.stock_minimo, p.punto_reorden, p.estado_stock, p.ubicacion ?? '']));
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Inventario</h2><div className="sub">Stock, series y movimientos · {all.length} productos</div></div>
        <button className="btn" onClick={exportar}>Exportar Excel</button>
      </div>
      <div className="content">
        <div className="panel" style={{ overflowX: 'auto' }}>
          <div className="row" style={{ marginBottom: 14 }}>
            <input placeholder="Buscar por SKU o nombre…" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} style={{ maxWidth: 300 }} />
            <select value={filtro} onChange={(e) => { setPage(1); setFiltro(e.target.value); }} style={{ maxWidth: 190 }}>
              <option value="todos">Todo el stock</option>
              <option value="critico">Crítico ({criticos})</option>
              <option value="reponer">Reponer ({reponer})</option>
              <option value="ok">OK</option>
            </select>
            <span className="muted">{loading ? 'Cargando…' : `${filtradas.length} · pág. ${page}/${pages}`}</span>
          </div>
          <table>
            <thead>
              <tr><th>SKU</th><th>Código barra</th><th>Producto</th><th>Categoría</th><th className="num">Stock</th><th>Series</th><th className="num">Mín / Reorden</th><th>Estado</th><th>Último movimiento</th><th>Ubicación</th></tr>
            </thead>
            <tbody>
              {pag.map((p) => {
                const est = ESTADO[p.estado_stock] ?? ESTADO.ok;
                const color = p.estado_stock === 'critico' ? '#dc2626' : p.estado_stock === 'reponer' ? '#b45309' : undefined;
                const m = p.ultimo_movimiento;
                return (
                  <tr key={p.id}>
                    <td>{p.sku}</td><td className="muted">{p.codigo_barra ?? '—'}</td><td>{p.nombre}</td>
                    <td className="muted">{p.categoria_nombre ?? '—'}</td>
                    <td className="num" style={{ color, fontWeight: 700 }}>{p.stock_actual}</td>
                    <td>{p.requiere_serie ? <button className="btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => verSeries(p)}>{p.series_disponibles} series</button> : <span className="muted">—</span>}</td>
                    <td className="num muted">{p.stock_minimo} / {p.punto_reorden}</td>
                    <td><span className={`badge ${est.cls}`}>{est.label}</span></td>
                    <td>{m ? (<div><div>{MOV[m.tipo] ?? m.tipo} <b style={{ color: m.cantidad < 0 ? '#dc2626' : '#166534' }}>{m.cantidad > 0 ? '+' : ''}{m.cantidad}</b></div><div className="muted" style={{ fontSize: 11 }}>RL {m.codigo_rl ?? '—'} · {fmtDT(m.fecha)}</div></div>) : <span className="muted">—</span>}</td>
                    <td className="muted">{p.ubicacion ?? '—'}</td>
                  </tr>
                );
              })}
              {!pag.length && !loading && (<tr><td colSpan={10} className="muted" style={{ padding: 20 }}>Sin resultados.</td></tr>)}
            </tbody>
          </table>
          <div className="row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
            <button className="btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Anterior</button>
            <button className="btn" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Siguiente</button>
          </div>
        </div>
      </div>

      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,30,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }} onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 14, width: 520, maxWidth: '92vw', maxHeight: '84vh', overflow: 'auto', padding: 22 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ fontSize: 16 }}>Series · {modal.p.nombre} ({modal.p.sku})</h3>
              <button className="btn" onClick={() => setModal(null)}>Cerrar</button>
            </div>
            <table>
              <thead><tr><th>N° serie</th><th>Estado</th><th>RL</th></tr></thead>
              <tbody>
                {modal.series.map((u) => (
                  <tr key={u.numero_serie}><td>{u.numero_serie}</td>
                    <td><span className={`badge ${u.estado === 'disponible' ? 'b-entregado' : u.estado === 'despachado' ? 'b-despachado' : 'b-reponer'}`}>{u.estado}</span></td>
                    <td className="muted">{u.solicitud?.codigo_rl ?? '—'}</td></tr>
                ))}
                {!modal.series.length && <tr><td colSpan={3} className="muted" style={{ padding: 14 }}>Sin series registradas.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
