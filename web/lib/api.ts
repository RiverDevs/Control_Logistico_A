export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

export interface Usuario {
  id: string; email: string; nombre: string | null; rol: string | null; activo: boolean | null;
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('clk_token');
}
export function getUser(): Usuario | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('clk_user');
  return raw ? (JSON.parse(raw) as Usuario) : null;
}
export function setSession(token: string, user: Usuario) {
  localStorage.setItem('clk_token', token);
  localStorage.setItem('clk_user', JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem('clk_token');
  localStorage.removeItem('clk_user');
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    clearSession();
    if (typeof window !== 'undefined') window.location.href = '/login';
    throw new Error('Sesión expirada');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).message || `Error ${res.status}`);
  return data as T;
}

export const fmtCLP = (n: number) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(n || 0);

export function homeFor(rol?: string | null): string {
  return rol === 'administrador' ? '/app/dashboard' : rol === 'bodeguero' ? '/app/pickeo' : '/app/solicitudes';
}

export function exportCSV(filename: string, headers: string[], rows: (string | number | null)[][]) {
  const esc = (v: string | number | null) => {
    const t = v == null ? '' : String(v);
    return /[";\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const csv = '\uFEFF' + [headers.map(esc).join(';'), ...rows.map((r) => r.map(esc).join(';'))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
