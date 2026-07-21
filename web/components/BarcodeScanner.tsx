'use client';
import { useEffect, useRef, useState } from 'react';

const CDN = 'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js';
let loadPromise: Promise<void> | null = null;

function loadLib(): Promise<void> {
  if (typeof window !== 'undefined' && (window as any).Html5Qrcode) return Promise.resolve();
  if (loadPromise) return loadPromise;
  loadPromise = new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = CDN; sc.async = true;
    sc.onload = () => resolve();
    sc.onerror = () => reject(new Error('No se pudo cargar el lector'));
    document.body.appendChild(sc);
  });
  return loadPromise;
}

export default function BarcodeScanner({ onScan, label = '📷 Cámara' }: { onScan: (code: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const instRef = useRef<any>(null);
  const startedRef = useRef(false);
  const divId = 'bc-reader';

  async function detener() {
    const inst = instRef.current;
    if (inst) { try { await inst.stop(); await inst.clear(); } catch { /* noop */ } instRef.current = null; }
    startedRef.current = false;
  }
  async function cerrar() { await detener(); setOpen(false); setErr(''); }

  useEffect(() => {
    if (!open || startedRef.current) return;
    startedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        await loadLib();
        if (cancelled) return;
        const Html5Qrcode = (window as any).Html5Qrcode;
        const inst = new Html5Qrcode(divId, { verbose: false });
        instRef.current = inst;
        const cfg = { fps: 12, qrbox: { width: 280, height: 170 } };
        const ok = (decoded: string) => { onScan(decoded); cerrar(); };
        try {
          await inst.start({ facingMode: 'environment' }, cfg, ok, () => {});
        } catch {
          await inst.start({ facingMode: 'user' }, cfg, ok, () => {});
        }
      } catch (e: any) {
        setErr(e?.message || 'No se pudo acceder a la cámara. Requiere HTTPS (o localhost) y permiso de cámara.');
        startedRef.current = false;
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      <button type="button" className="btn" onClick={() => { setErr(''); setOpen(true); }}>{label}</button>
      {open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,20,30,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }} onClick={cerrar}>
          <div style={{ background: '#fff', borderRadius: 14, width: 380, maxWidth: '94vw', padding: 18 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ fontSize: 16 }}>Escanear código de barra</h3>
              <button className="btn" onClick={cerrar}>Cerrar</button>
            </div>
            <div id={divId} style={{ width: '100%', minHeight: 240, borderRadius: 10, overflow: 'hidden', background: '#000' }} />
            {err ? <p style={{ color: '#991b1b', fontSize: 12.5, marginTop: 10 }}>{err}</p>
              : <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>Apunta la cámara al código de barra del producto.</p>}
          </div>
        </div>
      )}
    </>
  );
}
