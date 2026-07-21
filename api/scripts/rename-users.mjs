/**
 * Cambia el dominio de correo de los usuarios de Supabase Auth y (opcionalmente)
 * les asigna una contraseña nueva. Mantiene el mismo id, así que la tabla
 * `usuarios` y todo el historial siguen enlazados.
 *
 * Uso (desde la carpeta api/):
 *   DOMINIO_ANTERIOR=@viejo.cl DOMINIO_NUEVO=@nuevo.cl SEED_PASSWORD=ClaveNueva123! node scripts/rename-users.mjs
 *
 * Variables necesarias: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (del .env)
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

// Carga el .env de la carpeta api/ (las variables pasadas por línea de comandos mandan)
function loadEnv() {
  try {
    const txt = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!process.env[m[1]]) process.env[m[1]] = v;
    }
  } catch { /* sin .env: se usan las variables del entorno */ }
}
loadEnv();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const desde = process.env.DOMINIO_ANTERIOR;
const hacia = process.env.DOMINIO_NUEVO;
const nuevaPass = process.env.SEED_PASSWORD || null;

if (!url || !key) {
  console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el .env');
  process.exit(1);
}
if (!desde || !hacia) {
  console.error('Faltan DOMINIO_ANTERIOR y DOMINIO_NUEVO. Ej: DOMINIO_ANTERIOR=@viejo.cl DOMINIO_NUEVO=@nuevo.cl');
  process.exit(1);
}

const supa = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: lista, error } = await supa.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (error) { console.error('No se pudo listar usuarios:', error.message); process.exit(1); }

const objetivo = (lista?.users ?? []).filter((u) => (u.email ?? '').endsWith(desde));
if (!objetivo.length) {
  console.log(`No hay usuarios con el dominio ${desde}. Nada que hacer.`);
  process.exit(0);
}

console.log(`Usuarios a actualizar: ${objetivo.length}${nuevaPass ? ' (con contraseña nueva)' : ''}\n`);
let ok = 0;
for (const u of objetivo) {
  const nuevoEmail = u.email.replace(desde, hacia);
  const cambios = { email: nuevoEmail, email_confirm: true };
  if (nuevaPass) cambios.password = nuevaPass;

  const { error: e } = await supa.auth.admin.updateUserById(u.id, cambios);
  if (e) { console.error(`  X ${u.email} -> ${nuevoEmail}: ${e.message}`); continue; }

  // Mantener sincronizada la tabla de perfiles
  await supa.from('usuarios').update({ email: nuevoEmail }).eq('id', u.id);
  console.log(`  ✓ ${u.email}  ->  ${nuevoEmail}`);
  ok++;
}
console.log(`\nListo: ${ok} de ${objetivo.length} actualizados.`);
if (nuevaPass) console.log('La contraseña nueva es la que pusiste en SEED_PASSWORD (no se imprime aquí).');
