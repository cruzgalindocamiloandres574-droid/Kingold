-- Catálogo escalable: columna de deduplicación Wikidata y estado de importación.
-- Estas piezas existían solo en la base de datos en vivo; este archivo las añade
-- al repositorio para que un despliegue nuevo replique el esquema completo.
alter table public.movies add column if not exists wikidata_id text;

create unique index if not exists movies_wikidata_id_unique
  on public.movies(wikidata_id)
  where wikidata_id is not null;

create table if not exists public.catalog_import_state (
  source text primary key,
  next_offset bigint not null default 0,
  completed boolean not null default false,
  total_imported bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.catalog_import_state enable row level security;
