-- 013_envio_directo.sql — Marca de "máquina que va directa en camión" (sin bulto).
alter table solicitudes add column if not exists envio_directo boolean not null default false;
