alter table public.movies
  add column if not exists tmdb_id bigint,
  add column if not exists original_language text,
  add column if not exists vote_average numeric(3,1),
  add column if not exists popularity numeric,
  add column if not exists backdrop_url text,
  add column if not exists runtime_minutes integer,
  add column if not exists release_date date,
  add column if not exists country_codes text[],
  add column if not exists catalog_source text;

create unique index if not exists movies_tmdb_id_unique on public.movies(tmdb_id) where tmdb_id is not null;
create index if not exists movies_catalog_browse_idx on public.movies(published, release_year desc, popularity desc);
create index if not exists movies_catalog_genre_idx on public.movies(genre);
create index if not exists movies_catalog_language_idx on public.movies(original_language);
