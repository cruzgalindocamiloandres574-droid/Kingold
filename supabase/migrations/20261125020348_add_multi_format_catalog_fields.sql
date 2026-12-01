alter table public.movies
  add column if not exists content_type text not null default 'movie',
  add column if not exists audio_url text,
  add column if not exists reader_url text,
  add column if not exists season_number integer,
  add column if not exists episode_number integer,
  add column if not exists season_count integer,
  add column if not exists episode_count integer,
  add column if not exists chapter_count integer,
  add column if not exists content_metadata jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'movies_content_type_check'
      and conrelid = 'public.movies'::regclass
  ) then
    alter table public.movies
      add constraint movies_content_type_check
      check (content_type in ('movie','series','anime','manga','podcast','documentary','audiobook','concert','short'));
  end if;
end $$;

create index if not exists movies_content_type_published_idx
  on public.movies (content_type, published, status, popularity desc);