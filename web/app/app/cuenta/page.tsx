'use client';
import { useState } from 'react';
import { api, getUser } from '@/lib/api';

function OjoIcon({ abierto }: { abierto: boolean }) {
  return abierto ? (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function CampoPass({ label, valor, setValor, hint }: { label: string; valor: string; setValor: (v: string) => void; hint?: string }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="field">
      <label>{label}</label>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          type={ver ? 'text' : 'password'}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          autoComplete="off"
          style={{ flex: 1, minWidth: 0 }}
        />
        <button
          type="button"
          className="btn"
          onClick={() => setVer((v) => !v)}
          aria-label={ver ? 'Ocultar contraseña' : 'Ver contraseña'}
          title={ver ? 'Ocultar' : 'Ver'}
          style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
        >
          <OjoIcon abierto={ver} />{ver ? 'Ocultar' : 'Ver'}
        </button>
      </div>
      {hint && <p className="muted" style={{ fontSize: 11.5, marginTop: 5 }}>{hint}</p>}
    </div>
  );
}

export default function CuentaPage() {
  const usuario = getUser();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setOk(false);
    if (!actual) return setError('Ingresa tu contraseña actual.');
    if (nueva.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres.');
    if (nueva !== repetir) return setError('La nueva contraseña y su repetición no coinciden.');
    if (nueva === actual) return setError('La nueva contraseña debe ser distinta de la actual.');
    setBusy(true);
    try {
      await api('/auth/cambiar-password', {
        method: 'POST',
        body: JSON.stringify({ password_actual: actual, password_nueva: nueva }),
      });
      setOk(true); setActual(''); setNueva(''); setRepetir('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.');
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="topbar"><h2>Mi cuenta</h2><div className="sub">Cambia tu contraseña de acceso</div></div>
      <div className="content">
        <div className="panel" style={{ maxWidth: 560 }}>
          <div className="row" style={{ marginBottom: 14 }}>
            <span className="pill">Usuario<b>{usuario?.nombre ?? usuario?.email ?? '—'}</b></span>
            <span className="pill">Rol<b>{usuario?.rol ?? '—'}</b></span>
          </div>

          {ok && (
            <div style={{ background: '#f0fdf4', border: '2px solid #16a34a', color: '#166534', borderRadius: 10, padding: '14px 16px', marginBottom: 16, fontWeight: 700, fontSize: 14.5 }}>
              ✓ Contraseña actualizada correctamente. Úsala la próxima vez que ingreses.
            </div>
          )}
          {error && <div className="err" style={{ marginBottom: 14 }}>{error}</div>}

          <form onSubmit={submit}>
            <CampoPass label="Contraseña actual" valor={actual} setValor={setActual} />
            <CampoPass label="Nueva contraseña" valor={nueva} setValor={setNueva} hint="Mínimo 8 caracteres. Usa letras, números y algún símbolo." />
            <CampoPass label="Repetir nueva contraseña" valor={repetir} setValor={setRepetir} />
            {nueva.length > 0 && repetir.length > 0 && (
              <p style={{ fontSize: 12.5, marginBottom: 12, fontWeight: 600, color: nueva === repetir ? '#15803d' : '#b45309' }}>
                {nueva === repetir ? '✓ Las contraseñas coinciden' : '● Las contraseñas aún no coinciden'}
              </p>
            )}
            <button className="btn y" style={{ width: '100%', marginTop: 4 }} disabled={busy}>
              {busy ? 'Actualizando…' : 'Actualizar contraseña'}
            </button>
          </form>

          <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>
            Por seguridad se te pide la contraseña actual. El cambio queda registrado en la auditoría (nunca se guarda la contraseña).
          </p>
        </div>
      </div>
    </>
  );
}
