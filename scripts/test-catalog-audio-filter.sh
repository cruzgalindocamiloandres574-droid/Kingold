#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL must point to a disposable PostgreSQL test database}"

migration="supabase/migrations/20261128161224_add_audio_track_columns_and_playable_filter.sql"

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END;
$roles$;

DROP TABLE IF EXISTS public.movies CASCADE;
CREATE TABLE public.movies (
  id integer PRIMARY KEY
);
SQL

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$migration"

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO public.movies (id, audio_tracks) VALUES
  (1, '[null, 42, {"url":"http://media.example/bad.mp3"}, {"url":"https://media.example/chapter.M4B?download=1"}]'::jsonb),
  (2, '[{"url":"https://media.example/watch?file=chapter.mp3"}]'::jsonb),
  (3, '[{"url":"https://user:pass@media.example/chapter.mp3"}]'::jsonb),
  (4, '[{"url":"https://media.example:8443/chapter.mp3"}]'::jsonb),
  (5, '[{"url":"https://media.example/chapter.mp3#part"}]'::jsonb),
  (6, '[{"url":"https://media.example/chapter.wav/extra"}]'::jsonb),
  (8, '{"url":"https://media.example/chapter.mp3"}'::jsonb),
  (9, '[{"url":"https://media.example/chapter.mp3?download=1"}]'::jsonb),
  (10, '[]'::jsonb);

DO $assertions$
DECLARE
  playable_count integer;
  row_value boolean;
BEGIN
  SELECT count(*)
    INTO playable_count
  FROM public.movies AS movie
  WHERE public.has_playable_audio_track(movie) = true;

  IF playable_count <> 2 THEN
    RAISE EXCEPTION 'Expected 2 playable rows, received %', playable_count;
  END IF;

  SELECT public.has_playable_audio_track(movie)
    INTO row_value
  FROM public.movies AS movie
  WHERE movie.id = 1;

  IF row_value IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'A valid later track was not detected';
  END IF;

  SELECT public.has_playable_audio_track(movie)
    INTO row_value
  FROM public.movies AS movie
  WHERE movie.id = 2;

  IF row_value IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'A media suffix in a page query was incorrectly accepted';
  END IF;

  SELECT public.has_playable_audio_track(
    ROW(99, NULL::jsonb, '[]'::jsonb, ARRAY[]::text[], false)::public.movies
  )
    INTO row_value;

  IF row_value IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'NULL audio_tracks must not be playable';
  END IF;

  INSERT INTO public.movies (id) VALUES (11);
  IF (SELECT audio_tracks FROM public.movies WHERE id = 11) <> '[]'::jsonb THEN
    RAISE EXCEPTION 'New audio_tracks column must default to an empty JSON array';
  END IF;
  IF (SELECT subtitle_tracks FROM public.movies WHERE id = 11) <> '[]'::jsonb THEN
    RAISE EXCEPTION 'New subtitle_tracks column must default to an empty JSON array';
  END IF;
  IF (SELECT audio_languages FROM public.movies WHERE id = 11) <> ARRAY[]::text[] THEN
    RAISE EXCEPTION 'New audio_languages column must default to an empty text array';
  END IF;
  IF (SELECT has_latin_spanish FROM public.movies WHERE id = 11) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'New has_latin_spanish column must default to false';
  END IF;
END;
$assertions$;
SQL

echo "PostgreSQL audio-track filter tests passed."
