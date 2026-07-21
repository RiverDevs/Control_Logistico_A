'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { api, getUser } from '@/lib/api';

type Msg = { rol: 'user' | 'assistant'; texto: string; consultas?: string[]; hora?: string };
type Hist = { id: string; pregunta: string; respuesta: string; consultas?: string[]; created_at: string };

const SUGERENCIAS_BODEGA = [
  '¿Qué RL están en picking ahora?',
  '¿Cuál es la última RL en estado despachada?',
  '¿Cuánto stock hay del producto 7800000001518?',
  '¿Dónde se encuentra la serie SN-ANV-BO-001-0028?',
];

// Solo para el gerente: consultas económicas
const SUGERENCIAS_GERENTE = [
  '¿Cómo van las ventas netas de este año?',
  '¿Qué sucursal vende más este año?',
  '¿Cuánto despachamos hoy?',
  '¿Cuál es el precio y margen del producto 7800000001518?',
];

const NOMBRE_TOOL: Record<string, string> = {
  consultar_stock: 'inventario',
  consultar_rl: 'seguimiento de RL',
  listar_rls: 'listado de RL',
  buscar_serie: 'trazabilidad de series',
  ventas_resumen: 'resumen de ventas',
  ventas_por_sucursal: 'ventas por sucursal',
  ventas_por_area: 'ventas por área',
  ventas_de_hoy: 'movimientos del día',
  consultar_precio: 'precios y márgenes',
};

const hoyLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const hhmm = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) : '';
const fechaHora = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

export default function AsistentePage() {
  const esGerente = getUser()?.rol === 'administrador';
  const SUGERENCIAS = esGerente ? [...SUGERENCIAS_BODEGA, ...SUGERENCIAS_GERENTE] : SUGERENCIAS_BODEGA;

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [verHist, setVerHist] = useState(false);
  const [hist, setHist] = useState<Hist[]>([]);
  const [cargandoHist, setCargandoHist] = useState(false);
  const [desde, setDesde] = useState(hoyLocal());
  const [hasta, setHasta] = useState(hoyLocal());

  const finRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { finRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, busy]);

  const cargarHist = useCallback(async (d: string, h: string) => {
    setCargandoHist(true); setError('');
    try {
      const res = await api<any>(`/asistente/historial?desde=${d}&hasta=${h}`);
      setHist((res.data || []).slice().reverse());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el historial.');
    } finally { setCargandoHist(false); }
  }, []);

  function abrirHistorial() {
    const abrir = !verHist;
    setVerHist(abrir);
    if (abrir) cargarHist(desde, hasta);
  }

  async function enviar(pregunta?: string) {
    const q = (pregunta ?? texto).trim();
    if (!q || busy) return;
    setError(''); setTexto('');
    const previos = msgs;
    setMsgs([...previos, { rol: 'user', texto: q, hora: new Date().toISOString() }]);
    setBusy(true);
    try {
      const res = await api<any>('/asistente', {
        method: 'POST',
        body: JSON.stringify({
          mensaje: q,
          historial: previos.slice(-6).map((m) => ({ rol: m.rol, texto: m.texto })),
        }),
      });
      setMsgs((p) => [...p, { rol: 'assistant', texto: res.respuesta || '(sin respuesta)', consultas: res.consultas ?? [], hora: new Date().toISOString() }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo consultar al asistente.');
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><h2>Asistente</h2><div className="sub">Pregunta en lenguaje natural por stock, RL y series</div></div>
        <div className="row">
          {msgs.length > 0 && <button className="btn" onClick={() => { setMsgs([]); setError(''); }}>Limpiar</button>}
          <button className="btn" onClick={abrirHistorial}>{verHist ? 'Ocultar historial' : 'Historial'}</button>
        </div>
      </div>
      <div className="content">

        {verHist && (
          <div className="panel">
            <h3>Historial de consultas</h3>
            <div className="row" style={{ marginTop: 10, marginBottom: 6 }}>
              <label className="muted" style={{ fontSize: 12 }}>Desde
                <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} style={{ marginLeft: 8, maxWidth: 165 }} />
              </label>
              <label className="muted" style={{ fontSize: 12 }}>Hasta
                <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} style={{ marginLeft: 8, maxWidth: 165 }} />
              </label>
              <button className="btn" onClick={() => cargarHist(desde, hasta)} disabled={cargandoHist}>
                {cargandoHist ? 'Cargando…' : 'Ver'}
              </button>
              <button className="btn" onClick={() => { const h = hoyLocal(); setDesde(h); setHasta(h); cargarHist(h, h); }}>Hoy</button>
              <span className="muted" style={{ fontSize: 12.5 }}>{hist.length} consultas</span>
            </div>

            <div style={{ maxHeight: 340, overflowY: 'auto' }}>
              {!hist.length && !cargandoHist && (
                <p className="muted" style={{ fontSize: 12.5, padding: '10px 0' }}>Sin consultas en el rango elegido.</p>
              )}
              {hist.map((h) => (
                <div key={h.id} style={{ borderTop: '1px solid var(--line)', padding: '10px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                    <b style={{ fontSize: 13 }}>{h.pregunta}</b>
                    <span className="muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{fechaHora(h.created_at)}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: '#4b5563', marginTop: 6, whiteSpace: 'pre-wrap' }}>{h.respuesta}</p>
                  <div className="row" style={{ marginTop: 6, gap: 10 }}>
                    <button className="btn" style={{ padding: '3px 10px', fontSize: 12 }} onClick={() => { setVerHist(false); enviar(h.pregunta); }}>
                      Volver a preguntar
                    </button>
                    {!!h.consultas?.length && (
                      <span className="muted" style={{ fontSize: 11 }}>
                        Consultó: {[...new Set(h.consultas.map((c) => NOMBRE_TOOL[c] ?? c))].join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', minHeight: 440 }}>
          <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
            {!msgs.length && (
              <div style={{ padding: '10px 0 18px' }}>
                <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>
                  Consulta el inventario y el estado de las solicitudes con tus palabras.{esGerente ? ' Como gerente, también puedes preguntar por ventas, devoluciones y métricas por sucursal.' : ''} El asistente lee los datos reales del sistema — solo consulta, no modifica nada.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SUGERENCIAS.map((s) => (
                    <button key={s} className="btn" style={{ fontSize: 12.5 }} onClick={() => enviar(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.rol === 'user' ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
                <div style={{
                  maxWidth: '78%',
                  background: m.rol === 'user' ? 'var(--yellow)' : '#f6f7f9',
                  border: m.rol === 'user' ? '1px solid var(--yellow-d)' : '1px solid var(--line)',
                  borderRadius: 12, padding: '10px 14px', fontSize: 13.5, lineHeight: 1.55,
                  whiteSpace: 'pre-wrap', color: '#22262b',
                }}>
                  {m.texto}
                  <div style={{ marginTop: 8, fontSize: 11, color: '#6b7280', borderTop: '1px solid var(--line)', paddingTop: 6, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span>{!!m.consultas?.length && `Consultó: ${[...new Set(m.consultas.map((c) => NOMBRE_TOOL[c] ?? c))].join(' · ')}`}</span>
                    <span>{hhmm(m.hora)}</span>
                  </div>
                </div>
              </div>
            ))}

            {busy && <p className="muted" style={{ fontSize: 12.5 }}>Consultando el sistema…</p>}
            {error && <div className="err" style={{ marginTop: 8 }}>{error}</div>}
            <div ref={finRef} />
          </div>

          <div className="row" style={{ marginTop: 14, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <input
              placeholder="Escribe tu consulta…"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') enviar(); }}
              style={{ flex: 1, minWidth: 0 }}
              autoFocus
            />
            <button className="btn y" onClick={() => enviar()} disabled={busy || !texto.trim()}>
              {busy ? 'Enviando…' : 'Preguntar'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
