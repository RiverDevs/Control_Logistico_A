-- 012_nota_bodega.sql — Nota / advertencia para los bodegueros al crear la RL.
alter table solicitudes add column if not exists nota_bodega text;
