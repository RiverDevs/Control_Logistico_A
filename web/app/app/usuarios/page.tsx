'use client';
import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';

const ROLES = [
  { v: 'administrador', l: 'Administrador' }, { v: 'jefe_bodega', l: 'Jefe de bodega' },
  { v: 'ayudante_bodega', l: 'Ayudante' }, { v: 'bodeguero', l: 'Bodeguero' },
];
const rolLabel = (v: string) => ROLES.find((r) => r.v === v)?.l ?? v;

export default function UsuariosPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ m: string; t: string } | null>(null);
  const flash = (m: string, t = 'ok') => { setToast({ m, t }); setTimeout(() => setToast(null), 3000); };
  const [nuevo, setNuevo] = useState(false);
  const [f, setF] = useState({ nombre: '', email: '', rol: 'bodeguero' });
  const [busy, setBusy] = useState(false);
  const [cred, setCred] = useState<any | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await api<any>('/usuarios'); setRows(r.data || []); } catch { setRows([]); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function crear() {
    if (!f.nombre || !f.email) return flash('Completa nombre y email', 'err');
    setBusy(true);
    try {
      const res = await api<any>('/usuarios', { method: 'POST', body: JSON.stringify(f) });
      setCred(res); setNuevo(false); setF({ nombre: '', email: '', rol: 'bodeguero' }); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); } finally { setBusy(false); }
  }
  async function cambiarRol(id: string, rol: string) {
    try { await api(`/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify({ rol }) }); flash('Rol actualizado'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }
  async function toggleActivo(id: string, activo: boolean) {
    try { await api(`/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify({ activo }) }); flash(activo ? 'Activado' : 'Desactivado'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Error', 'err'); }
  }
  function copiar() {
    const txt = `Control Logístico K — acceso\nUsuario: ${cred.nombre}\nEmail: ${cred.email}\nContraseña: ${cred.password}\nRol: ${rolLabel(cred.rol)}\nIngresa en la app y cambia tu contraseña.`;
    navigator.clipboard?.writeText(txt); flash('Credenciales copiadas ✓');
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Usuarios</h2><div className="sub">Cuentas y roles</div></div>
        <button className="btn y" onClick={() => setNuevo((v) => !v)}>{nuevo ? 'Cerrar' : '+ Nuevo usuario'}</button>
      </div>
      <div className="content">
        {nuevo && (
          <div className="panel">
            <h3>Nuevo usuario</h3>
            <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>La contraseña se genera automáticamente; te la mostramos para copiar y enviar.</p>
            <div className="row" style={{ marginTop: 10 }}>
              <input placeholder="Nombre" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} style={{ maxWidth: 240 }} />
              <input placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} style={{ maxWidth: 280 }} />
              <select value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value })} style={{ maxWidth: 180 }}>
                {ROLES.map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
              </select>
              <button className="btn y" onClick={crear} disabled={busy}>{busy ? 'Creando…' : 'Crear'}</button>
            </div>
          </div>
        )}
        <div className="panel">
          <table>
            <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>{u.nombre}</td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <select value={u.rol} onChange={(e) => cambiarRol(u.id, e.target.value)} style={{ maxWidth: 170, padding: '5px 8px' }}>
                      {ROLES.map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
                    </select>
                  </td>
                  <td>
                    <button className={`badge ${u.activo ? 'b-entregado' : 'b-urgente'}`} style={{ border: 0, cursor: 'pointer' }} onClick={() => toggleActivo(u.id, !u.activo)}>
                      {u.activo ? 'activo' : 'inactivo'}
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && !loading && <tr><td colSpan={4} className="muted" style={{ padding: 16 }}>Sin usuarios.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {cred && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,30,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: 14, width: 440, maxWidth: '92vw', padding: 22 }}>
            <h3 style={{ fontSize: 17, marginBottom: 8 }}>Usuario creado ✓</h3>
            <p className="muted" style={{ fontSize: 12.5, marginBottom: 14 }}>Copia estos datos y envíaselos. Podrá cambiar su contraseña al ingresar.</p>
            <div style={{ background: '#f6f7f9', borderRadius: 10, padding: 14, fontSize: 13.5, lineHeight: 1.9 }}>
              <div><b>Usuario:</b> {cred.nombre}</div>
              <div><b>Email:</b> {cred.email}</div>
              <div><b>Contraseña:</b> <span style={{ fontFamily: 'monospace', background: '#fff', padding: '2px 6px', borderRadius: 5, border: '1px solid var(--line)' }}>{cred.password}</span></div>
              <div><b>Rol:</b> {rolLabel(cred.rol)}</div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn" onClick={copiar}>Copiar credenciales</button>
              <button className="btn y" onClick={() => setCred(null)}>Listo</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.t === 'err' ? 'err' : ''}`}>{toast.m}</div>}
    </>
  );
}
