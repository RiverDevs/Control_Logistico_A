'use client';
import { useEffect, useState, useCallback } from 'react';
import { api, exportCSV } from '@/lib/api';

const fmtDT = (s?: string | null) => s ? new Date(s).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
const ACC: Record<string, string> = { insert: 'b-entregado', update: 'b-en_picking', delete: 'b-urgente' };
const ACC_LBL: Record<string, string> = { insert: 'creación', update: 'cambio', delete: 'eliminación' };

export default function AuditoriaPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabla, setTabla] = useState('');
  const [accion, setAccion] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ limit: '200' });
      if (tabla) q.set('tabla', tabla);
      if (accion) q.set('accion', accion);
      const r = await api<any>(`/auditoria?${q.toString()}`); setRows(r.data || []);
    } catch { setRows([]); } finally { setLoading(false); }
  }, [tabla, accion]);
  useEffect(() => { load(); }, [load]);

  function exportar() {
    exportCSV('auditoria.csv', ['Fecha', 'Usuario', 'Modulo', 'Accion', 'Detalle'],
      rows.map((r) => [fmtDT(r.created_at), r.usuario, r.modulo, ACC_LBL[r.accion] ?? r.accion, r.descripcion]));
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><h2>Auditoría</h2><div className="sub">Bitácora de movimientos · quién, qué y cuándo</div></div><button className="btn" onClick={exportar}>Exportar Excel</button></div>
      <div className="content">
        <div className="panel">
          <div className="row" style={{ marginBottom: 14 }}>
            <select value={tabla} onChange={(e) => setTabla(e.target.value)} style={{ maxWidth: 200 }}>
              <option value="">Todos los módulos</option>
              <option value="solicitudes">Solicitudes</option>
              <option value="solicitud_lineas">Líneas de solicitud</option>
              <option value="productos">Productos</option>
            </select>
            <select value={accion} onChange={(e) => setAccion(e.target.value)} style={{ maxWidth: 170 }}>
              <option value="">Toda acción</option>
              <option value="insert">Creación</option><option value="update">Cambio</option><option value="delete">Eliminación</option>
            </select>
            <span className="muted">{loading ? 'Cargando…' : `${rows.length} movimientos`}</span>
          </div>
          <table>
            <thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Módulo</th><th>Acción</th><th>Detalle</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="muted">{fmtDT(r.created_at)}</td>
                  <td>{r.usuario}</td>
                  <td>{r.modulo}</td>
                  <td><span className={`badge ${ACC[r.accion] ?? 'b-normal'}`}>{ACC_LBL[r.accion] ?? r.accion}</span></td>
                  <td>{r.descripcion}</td>
                </tr>
              ))}
              {!rows.length && !loading && (<tr><td colSpan={5} className="muted" style={{ padding: 20 }}>Sin movimientos.</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
