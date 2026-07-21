'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

const AREA: Record<string, string> = {
  venta_directa: 'Venta directa (140)', agente_region: 'Agentes región (180)',
  devolucion: 'Devoluciones (200)', aereo: 'Aéreo urgente (220)', mantencion: 'Mantención (240)',
};
const RANK: Record<string, number> = { urgente: 0, alta: 1, normal: 2 };
const SIT: Record<string, { label: string; cls: string }> = {
  por_preparar: { label: 'Por preparar', cls: 'b-reponer' },
  en_proceso: { label: 'En proceso', cls: 'b-en_picking' },
  terminada: { label: 'Terminada', cls: 'b-entregado' },
};

export default function PickeoPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtro, setFiltro] = useState('activas');

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await api<any>('/solicitudes/cola-pickeo'); setRows(r.data || []); }
    catch { setRows([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const q = search.toLowerCase();
  const list = [...rows]
    .filter((r) => !q || r.codigo_rl.toLowerCase().includes(q))
    .filter((r) => filtro === 'todas' ? true : filtro === 'activas' ? r.situacion !== 'terminada' : r.situacion === filtro)
    .sort((a, b) => ((RANK[a.prioridad] ?? 9) - (RANK[b.prioridad] ?? 9)) || String(a.created_at).localeCompare(String(b.created_at)));

  const cuenta = (sit: string) => rows.filter((r) => r.situacion === sit).length;

  return (
    <>
      <div className="topbar"><h2>Pickeo</h2><div className="sub">Por preparar {cuenta('por_preparar')} · en proceso {cuenta('en_proceso')} · terminadas {cuenta('terminada')}</div></div>
      <div className="content">
        <div className="panel">
          <div className="row" style={{ marginBottom: 14 }}>
            <input placeholder="Buscar RL…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 240 }} />
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)} style={{ maxWidth: 200 }}>
              <option value="activas">Activas (por hacer)</option>
              <option value="por_preparar">Por preparar</option>
              <option value="en_proceso">En proceso</option>
              <option value="terminada">Terminadas</option>
              <option value="todas">Todas</option>
            </select>
            <button className="btn" onClick={load}>Actualizar</button>
            <span className="muted">{loading ? 'Cargando…' : `${list.length} · urgentes primero`}</span>
          </div>
          <table>
            <thead><tr><th>Código RL</th><th>Área</th><th>Prioridad</th><th>Situación</th><th className="num">Avance</th><th>Creada</th><th>Acción</th></tr></thead>
            <tbody>
              {list.map((s) => {
                const sit = SIT[s.situacion] ?? SIT.por_preparar;
                return (
                  <tr key={s.id}>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>{s.codigo_rl}</td>
                    <td>{AREA[s.tipo_area] ?? s.tipo_area}</td>
                    <td><span className={`badge b-${s.prioridad}`}>{s.prioridad}</span></td>
                    <td><span className={`badge ${sit.cls}`}>{sit.label}</span></td>
                    <td className="num">{s.pickeado}/{s.solicitado}</td>
                    <td className="muted">{(s.created_at || '').slice(0, 10)}</td>
                    <td>{s.estado === 'en_picking'
                      ? <Link href={`/app/pickeo/${s.id}`} className="btn y">Pickear</Link>
                      : <span className="muted" style={{ fontSize: 11 }}>lista</span>}</td>
                  </tr>
                );
              })}
              {!list.length && !loading && (
                <tr><td colSpan={7} className="muted" style={{ padding: 20 }}>No hay RL en esta vista. Espera a que el jefe active alguna.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
