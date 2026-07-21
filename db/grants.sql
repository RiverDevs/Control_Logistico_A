-- =====================================================================
-- Control Logístico K — Permisos para los roles de Supabase
-- Ejecutar en el SQL Editor DESPUÉS de schema.sql.
-- Necesario cuando las tablas se crean por SQL directo: otorga a los
-- roles de Supabase (service_role / authenticated / anon) el acceso a
-- las tablas. La seguridad real la sigue aplicando la RLS por rol.
-- Es idempotente: se puede correr varias veces.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- service_role: acceso total (lo usa el backend; además omite la RLS)
grant all privileges on all tables    in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all functions in schema public to service_role;

-- authenticated: usuarios logueados desde la app; la RLS filtra qué puede ver/hacer
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- anon: solo lectura (la RLS igual filtra; útil si se expone algo público)
grant select on all tables in schema public to anon;

-- Tablas/objetos futuros heredan estos permisos automáticamente
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant select on tables to anon;
