'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getToken, getUser, clearSession, Usuario } from '@/lib/api';

const NAV: { href: string; label: string; roles?: string[] }[] = [
  { href: '/app/asistente', label: 'Asistente' },
  { href: '/app/dashboard', label: 'Dashboard', roles: ['administrador'] },
  { href: '/app/pickeo', label: 'Pickeo', roles: ['bodeguero'] },
  { href: '/app/solicitudes', label: 'Solicitudes', roles: ['administrador', 'jefe_bodega', 'ayudante_bodega'] },
  { href: '/app/recepcion', label: 'Recepción', roles: ['administrador', 'jefe_bodega', 'ayudante_bodega'] },
  { href: '/app/productos', label: 'Inventario' },
  { href: '/app/series', label: 'Series', roles: ['administrador', 'jefe_bodega', 'ayudante_bodega'] },
  { href: '/app/reservas', label: 'Reservas', roles: ['administrador', 'jefe_bodega', 'ayudante_bodega'] },
  { href: '/app/control', label: 'Control de envíos', roles: ['administrador', 'jefe_bodega', 'ayudante_bodega'] },
  { href: '/app/auditoria', label: 'Auditoría', roles: ['administrador'] },
  { href: '/app/auditoria-asistente', label: 'Auditoría IA', roles: ['administrador'] },
  { href: '/app/papelera', label: 'Papelera', roles: ['administrador'] },
  { href: '/app/usuarios', label: 'Usuarios', roles: ['administrador'] },
  { href: '/app/cuenta', label: 'Mi cuenta' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<Usuario | null>(null);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!getToken()) { router.replace('/login'); return; }
    setUser(getUser()); setReady(true);
  }, [router]);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  if (!ready) return null;

  function logout() { clearSession(); router.replace('/login'); }
  const rol = user?.rol ?? '';
  const nav = NAV.filter((n) => !n.roles || n.roles.includes(rol));

  return (
    <div className="shell">
      <div className={`overlay ${menuOpen ? 'show' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="logo">LK</div>
          <div><b>Control Logístico K</b><span>Operación logística</span></div>
        </div>
        <nav className="nav">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className={pathname.startsWith(n.href) ? 'active' : ''}>{n.label}</Link>
          ))}
        </nav>
        <div className="who">
          <div className="r">{user?.nombre ?? user?.email}</div>
          <div className="e">{user?.rol}</div>
          <button onClick={logout}>Cerrar sesión</button>
        </div>
      </aside>
      <div className="main">
        <div className="mobile-topbar">
          <button className="hamb" onClick={() => setMenuOpen(true)} aria-label="Abrir menú">☰</button>
          <div className="logo">LK</div>
          <b>Control Logístico K</b>
        </div>
        {children}
      </div>
    </div>
  );
}
