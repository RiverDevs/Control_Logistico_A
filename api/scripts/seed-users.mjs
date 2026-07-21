// Crea los 3 usuarios de prueba en Supabase Auth + su perfil en `usuarios`.
// Uso:  npm run seed:users
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

function loadEnv() {
  try {
    const txt = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!(m[1] in process.env)) process.env[m[1]] = v;
    }
  } catch {
    /* .env opcional si las vars ya estan en el entorno */
  }
}
loadEnv();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el .env');
  process.exit(1);
}

const supa = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const PASSWORD = process.env.SEED_PASSWORD;
if (!PASSWORD) {
  console.error('Falta SEED_PASSWORD en el .env (contraseña inicial de los usuarios de demo)');
  process.exit(1);
}
const USERS = [
  { email: 'gerente.logistica@empresademo.cl', nombre: 'Gerente de Logistica', rol: 'administrador' },
  { email: 'jefe.bodega@empresademo.cl',       nombre: 'Jefe de Bodega',        rol: 'jefe_bodega' },
  { email: 'ayudante.bodega@empresademo.cl',   nombre: 'Ayudante de Bodega',    rol: 'ayudante_bodega' },
  { email: 'bodeguero.uno@empresademo.cl',    nombre: 'Bodeguero Uno',        rol: 'bodeguero' },
];

for (const u of USERS) {
  let userId;
  const { data, error } = await supa.auth.admin.createUser({
    email: u.email, password: PASSWORD, email_confirm: true,
  });
  if (error) {
    const { data: list } = await supa.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const found = list?.users?.find((x) => x.email === u.email);
    if (!found) { console.error('X no se pudo crear ni encontrar', u.email, error.message); continue; }
    userId = found.id;
    console.log('- ya existia:', u.email);
  } else {
    userId = data.user.id;
    console.log('- creado:', u.email);
  }
  const { error: perr } = await supa.from('usuarios').upsert(
    { id: userId, nombre: u.nombre, email: u.email, rol: u.rol, activo: true },
    { onConflict: 'id' },
  );
  if (perr) console.error('  X perfil', u.email, perr.message);
  else console.log('  perfil OK ->', u.rol);
}

console.log('\nListo. Password para los 3 usuarios:', PASSWORD);
