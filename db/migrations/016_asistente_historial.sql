-- 016_asistente_historial.sql — Historial de consultas al asistente (por usuario).
create table if not exists asistente_mensajes (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid references usuarios (id),
  pregunta    text not null,
  respuesta   text not null,
  consultas   jsonb not null default '[]'::jsonb,
  modelo      text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_asistente_usuario_fecha
  on asistente_mensajes (usuario_id, created_at desc);

grant all on asistente_mensajes to service_role;
grant select on asistente_mensajes to authenticated;
