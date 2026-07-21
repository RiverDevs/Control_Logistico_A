'use client';
import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';

export default function PapeleraPage() {
  const [data, setData] = useState<{ productos: any[]; solicitudes: any[] }>({ productos: [], solicitudes: [] });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 2800); };

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await api<any>('/papelera')); } catch { setData({ productos: [], solicitudes: [] }); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function restaurar(tabla: string, id: string, etiqueta: string) {
    if (!window.confirm(`¿Restaurar ${etiqueta}?`)) return;
    try { await api('/papelera/restaurar', { method: 'POST', body: JSON.stringify({ tabla, id }) }); flash('Restaurado ✓'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }

  return (
    <>
      <div className="topbar"><h2>Papelera</h2><div className="sub">Registros eliminados · recuperables</div></div>
      <div className="content">
        <div className="panel">
          <h3>Productos ({data.productos.length})</h3>
          <table style={{ marginTop: 10 }}>
            <thead><tr><th>SKU</th><th>Nombre</th><th>Eliminado</th><th></th></tr></thead>
            <tbody>
              {data.productos.map((p) => (
                <tr key={p.id}><td>{p.sku}</td><td>{p.nombre}</td><td className="muted">{(p.deleted_at || '').slice(0, 16).replace('T', ' ')}</td>
                  <td><button className="btn y" onClick={() => restaurar('productos', p.id, p.sku)}>Restaurar</button></td></tr>
              ))}
              {!data.productos.length && !loading && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>Sin productos en papelera.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <h3>Solicitudes ({data.solicitudes.length})</h3>
          <table style={{ marginTop: 10 }}>
            <thead><tr><th>Código RL</th><th>Área</th><th>Eliminada</th><th></th></tr></thead>
            <tbody>
              {data.solicitudes.map((s) => (
                <tr key={s.id}><td style={{ fontVariantNumeric: 'tabular-nums' }}>{s.codigo_rl}</td><td>{s.tipo_area}</td><td className="muted">{(s.deleted_at || '').slice(0, 16).replace('T', ' ')}</td>
                  <td><button className="btn y" onClick={() => restaurar('solicitudes', s.id, s.codigo_rl)}>Restaurar</button></td></tr>
              ))}
              {!data.solicitudes.length && !loading && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>Sin solicitudes en papelera.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
