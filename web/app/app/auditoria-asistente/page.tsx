'use client';
import { useState, useEffect, useCallback } from 'react';
import { api, exportCSV } from '@/lib/api';

type Fila = {
  id: string; created_at: string; pregunta: string; respuesta: string;
  consultas: string[]; usuario: string; email: string | null; rol: string | null;
};
type Usr = { id: string; nombre: string; rol: string };

const ROLES: Record<string, string> = {
  administrador: 'Gerente', jefe_bodega: 'Jefe de bodega',
  ayudante_bodega: 'Ayudante', bodeguero: 'Bodeguero',
};
const NOMBRE_TOOL: Record<string, string> = {
  consultar_stock: 'inventario', consultar_rl: 'seguimiento de RL',
  listar_rls: 'listado de RL', buscar_serie: 'series',
  ventas_resumen: 'resumen de ventas', ventas_por_sucursal: 'ventas por sucursal',
  ventas_por_area: 'ventas por área', ventas_de_hoy: 'movimientos del día',
  consultar_precio: 'precios y márgenes',
};

const hoyLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function AuditoriaAsistentePage() {
  const [filas, setFilas] = useState<Fila[]>([]);
  const [usuarios, setUsuarios] = useState<Usr[]>([]);
  const [desde, setDesde] = useState(hoyLocal());
  const [hasta, setHasta] = useState(hoyLocal());
  const [usuarioId, setUsuarioId] = useState('');
  const [rol, setRol] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [abierta, setAbierta] = useState<Record<string, boolean>>({});

  const cargar = useCallback(async (d: string, h: string, u: string, r: string) => {
    setCargando(true); setError('');
    try {
      const p = new URLSearchParams({ desde: d, hasta: h });
      if (u) p.set('usuario_id', u);
      if (r) p.set('rol', r);
      const res = await api<any>(`/asistente/auditoria?${p.toString()}`);
      setFilas(res.data || []);
      if (res.usuarios?.length) setUsuarios(res.usuarios);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la auditoría.');
    } finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(hoyLocal(), hoyLocal(), '', ''); }, [cargar]);

  function exportar() {
    exportCSV('auditoria_asistente.csv',
      ['Fecha y hora', 'Usuario', 'Rol', 'Pregunta', 'Respuesta', 'Consultó'],
      filas.map((f) => [
        fechaHora(f.created_at), f.usuario, ROLES[f.rol ?? ''] ?? f.rol ?? '',
        f.pregunta, f.respuesta,
        [...new Set((f.consultas || []).map((c) => NOMBRE_TOOL[c] ?? c))].join(' / '),
      ]));
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Auditoría del asistente</h2><div className="sub">Qué consulta cada usuario · {filas.length} registros</div></div>
        <button className="btn" onClick={exportar} disabled={!filas.length}>Exportar Excel</button>
      </div>
      <div className="content">
        <div className="panel">
          <div className="row">
            <label className="muted" style={{ fontSize: 12 }}>Desde
              <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} style={{ marginLeft: 8, maxWidth: 160 }} />
            </label>
            <label className="muted" style={{ fontSize: 12 }}>Hasta
              <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} style={{ marginLeft: 8, maxWidth: 160 }} />
            </label>
            <select value={rol} onChange={(e) => setRol(e.target.value)} style={{ maxWidth: 180 }}>
              <option value="">Todos los roles</option>
              {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={usuarioId} onChange={(e) => setUsuarioId(e.target.value)} style={{ maxWidth: 220 }}>
              <option value="">Todos los usuarios</option>
              {usuarios.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}
            </select>
            <button className="btn y" onClick={() => cargar(desde, hasta, usuarioId, rol)} disabled={cargando}>
              {cargando ? 'Cargando…' : 'Filtrar'}
            </button>
            <button className="btn" onClick={() => {
              const h = hoyLocal();
              setDesde(h); setHasta(h); setUsuarioId(''); setRol(''); cargar(h, h, '', '');
            }}>Hoy</button>
          </div>
          {error && <div className="err" style={{ marginTop: 12 }}>{error}</div>}
        </div>

        <div className="panel" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr><th>Fecha y hora</th><th>Usuario</th><th>Rol</th><th>Pregunta</th><th>Respuesta</th><th>Consultó</th></tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const larga = (f.respuesta || '').length > 180;
                const abierto = !!abierta[f.id];
                return (
                  <tr key={f.id}>
                    <td className="muted" style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{fechaHora(f.created_at)}</td>
                    <td>{f.usuario}<div className="muted" style={{ fontSize: 11 }}>{f.email ?? ''}</div></td>
                    <td><span className="badge b-normal">{ROLES[f.rol ?? ''] ?? f.rol ?? '—'}</span></td>
                    <td style={{ fontWeight: 600, minWidth: 200 }}>{f.pregunta}</td>
                    <td style={{ minWidth: 280, color: '#4b5563', fontSize: 12.5 }}>
                      {larga && !abierto ? `${f.respuesta.slice(0, 180)}…` : f.respuesta}
                      {larga && (
                        <button className="btn" style={{ padding: '2px 8px', fontSize: 11, marginLeft: 8 }}
                          onClick={() => setAbierta((p) => ({ ...p, [f.id]: !abierto }))}>
                          {abierto ? 'ver menos' : 'ver más'}
                        </button>
                      )}
                    </td>
                    <td className="muted" style={{ fontSize: 11.5, minWidth: 130 }}>
                      {[...new Set((f.consultas || []).map((c) => NOMBRE_TOOL[c] ?? c))].join(' · ') || '—'}
                    </td>
                  </tr>
                );
              })}
              {!filas.length && !cargando && (
                <tr><td colSpan={6} className="muted" style={{ padding: 20 }}>Sin consultas en el rango elegido.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
