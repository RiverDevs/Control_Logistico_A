-- 011_reservas.sql — Reserva de una serie específica para una sucursal/vendedora.
-- La serie reservada marca su unidad como estado='reservado' (sale del stock libre),
-- pero sigue visible y elegible al crear una RL (marcada como reservada).

create table if not exists reservas (
  id             uuid primary key default gen_random_uuid(),
  unidad_id      uuid not null references unidades (id),
  producto_id    uuid not null references productos (id),
  numero_serie   text not null,
  sucursal_id    uuid references sucursales (id),
  sucursal_texto text,
  vendedora      text not null,
  fecha_limite   date,
  nota           text,
  estado         text not null default 'reservada',
  solicitud_id   uuid references solicitudes (id),
  created_by     uuid references usuarios (id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_reservas_unidad on reservas (unidad_id);
create index if not exists idx_reservas_estado on reservas (estado);
create unique index if not exists uq_reserva_activa on reservas (unidad_id) where estado in ('reservada','asignada');

grant all on reservas to service_role;
grant select on reservas to authenticated;
