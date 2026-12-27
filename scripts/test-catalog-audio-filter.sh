#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL must point to a disposable PostgreSQL test database}"

migration="supabase/migrations/20261128161224_add_audio_track_columns_and_playable_filter.sql"
language_migration="supabase/migrations/20261221100000_require_latin_audio_or_spanish_subtitles.sql"
manga_migration="supabase/migrations/20261221120000_require_regional_manga_edition.sql"
subtitle_migration="supabase/migrations/20261221140000_require_verified_complete_spanish_subtitles.sql"
strict_manga_migration="supabase/migrations/20261221160000_require_explicit_manga_edition_language.sql"
rls_language_migration="supabase/migrations/20261221170000_enforce_catalog_language_coverage_rls.sql"
verified_audio_language_migration="supabase/migrations/20261227155801_require_verified_source_language_for_embedded_audio.sql"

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

CREATE SCHEMA IF NOT EXISTS private;
CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $function$
  SELECT COALESCE(current_setting('test.is_admin', true), 'false')::boolean;
$function$;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

DROP TABLE IF EXISTS public.movies CASCADE;
CREATE TABLE public.movies (
  id integer PRIMARY KEY,
  content_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  published boolean NOT NULL DEFAULT true,
  requires_premium boolean NOT NULL DEFAULT false
);
SQL

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$migration"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c "ALTER TABLE public.movies ADD COLUMN content_type text NOT NULL DEFAULT 'movie'; ALTER TABLE public.movies ADD COLUMN original_language text;"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$language_migration"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$manga_migration"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$subtitle_migration"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$strict_manga_migration"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$rls_language_migration"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$verified_audio_language_migration"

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

UPDATE public.movies SET content_type='movie' WHERE id IN (1,2,3,4,5,6,8,9,10);
INSERT INTO public.movies (id, content_type, original_language, content_metadata, has_latin_spanish, audio_languages, audio_tracks, subtitle_tracks) VALUES
  (12, 'movie', NULL, '{"language_verification_status":"verified_original_audio"}'::jsonb, true, ARRAY['es-419'], '[]'::jsonb, '[]'::jsonb),
  (13, 'movie', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[{"url":"https://media.example/audio.mp3","language":"es-MX","verified":true}]'::jsonb, '[]'::jsonb),
  (14, 'movie', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[{"label":"Español completo","language":"es","src":"/api/subtitles/title-14","verified":true}]'::jsonb),
  (15, 'movie', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[{"label":"Español completo","language":"es-ES","src":"/api/subtitles/title-15","verified":true}]'::jsonb),
  (16, 'movie', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[{"url":"https://media.example/audio.mp3","language":"es","verified":true}]'::jsonb, '[]'::jsonb),
  (17, 'movie', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[{"language":"es","src":"https://captions.example/subtitle.vtt"}]'::jsonb),
  (18, 'podcast', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[{"url":"https://media.example/audio.mp3","language":"es-419","verified":true}]'::jsonb, '[]'::jsonb),
  (19, 'audiobook', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[{"language":"es","src":"/api/subtitles/title-19"}]'::jsonb),
  (20, 'manga', 'ja', '{"edition_language":"es-MX"}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[]'::jsonb),
  (21, 'manga', 'es-MX', '{}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[]'::jsonb),
  (22, 'movie', NULL, '{}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[{"label":"Español (parcial)","language":"es","src":"/api/subtitles/title-22","verified":true}]'::jsonb),
  (23, 'unknown_section', NULL, '{"edition_language":"es-MX"}'::jsonb, false, ARRAY[]::text[], '[]'::jsonb, '[]'::jsonb),
  (24, 'movie', NULL, '{"language_verification_status":"pending_audio_sample_review"}'::jsonb, true, ARRAY['es-CO'], '[]'::jsonb, '[]'::jsonb),
  (25, 'movie', NULL, '{"language_verification_status":"verified_original_audio"}'::jsonb, true, ARRAY['es-CO'], '[]'::jsonb, '[]'::jsonb);

DO $assertions$
DECLARE
  playable_count integer;
  row_value boolean;
BEGIN
  SELECT count(*)
    INTO playable_count
  FROM public.movies AS movie
  WHERE public.has_playable_audio_track(movie) = true;

  IF playable_count <> 5 THEN
    RAISE EXCEPTION 'Expected 5 playable rows, received %', playable_count;
  END IF;

  SELECT public.has_playable_audio_track(movie)
    INTO row_value
  FROM public.movies AS movie
  WHERE movie.id = 1;

  IF row_value IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'A valid later track was not detected';
  END IF;

  IF (SELECT count(*) FROM public.movies AS movie WHERE public.has_catalog_language_coverage(movie)) <> 7 THEN
    RAISE EXCEPTION 'Expected 7 records with required language coverage';
  END IF;

  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 12) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Regional Latino audio declaration must be accepted';
  END IF;
  IF (SELECT public.has_verified_latin_spanish_audio(movie) FROM public.movies AS movie WHERE movie.id = 12) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Verified regional source-language evidence must qualify as Latino audio';
  END IF;
  IF (SELECT public.has_verified_latin_spanish_audio(movie) FROM public.movies AS movie WHERE movie.id = 24) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Pending source-language review must not qualify as verified Latino audio';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 24) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Pending audio without subtitles must not satisfy public language coverage';
  END IF;
  IF (SELECT public.has_verified_latin_spanish_audio(movie) FROM public.movies AS movie WHERE movie.id = 25) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Verified regional source-language evidence must remain eligible';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 25) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Verified regional source-language evidence must satisfy public language coverage';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 13) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Verified direct Latino audio must be accepted';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 14) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Spanish subtitles must satisfy an audiovisual title';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 15) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Spanish subtitles from Spain are also valid subtitles';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 16) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Generic Spanish audio must not be treated as Latin American Spanish';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 22) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Partial Spanish subtitles must not satisfy public language coverage';
  END IF;
  IF (SELECT public.has_spanish_subtitle_track(movie) FROM public.movies AS movie WHERE movie.id = 22) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Partial Spanish subtitles must not be reported as complete';
  END IF;

  IF (SELECT public.has_spanish_subtitle_track(movie) FROM public.movies AS movie WHERE movie.id = 14) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Spanish subtitle computed field must include valid Spanish subtitle routes';
  END IF;
  IF (SELECT public.has_spanish_subtitle_track(movie) FROM public.movies AS movie WHERE movie.id = 17) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Unsafe external subtitle URLs must not satisfy the subtitle filter';
  END IF;

  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 17) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'External unsafe subtitle sources must not satisfy coverage';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 19) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Audiobooks require Latino audio; subtitle data alone is insufficient';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 20) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Manga edition language es-MX must qualify even when the original work is Japanese';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 21) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Original-language es-MX alone must not qualify a manga edition';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 23) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Unknown content types must fail closed';
  END IF;
  IF (SELECT public.has_catalog_language_coverage(movie) FROM public.movies AS movie WHERE movie.id = 21) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Generic es manga metadata must not be assumed to be Latin-American Spanish';
  END IF;

  SELECT public.has_playable_audio_track(movie)
    INTO row_value
  FROM public.movies AS movie
  WHERE movie.id = 2;

  IF row_value IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'A media suffix in a page query was incorrectly accepted';
  END IF;

  SELECT public.has_playable_audio_track(
    jsonb_populate_record(NULL::public.movies, jsonb_build_object('audio_tracks', NULL::jsonb))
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


psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.movies TO anon, authenticated;

CREATE POLICY "Test published free catalogue for anon"
ON public.movies AS PERMISSIVE FOR SELECT TO anon
USING (published IS TRUE AND requires_premium IS FALSE);

CREATE POLICY "Test published free catalogue for authenticated"
ON public.movies AS PERMISSIVE FOR SELECT TO authenticated
USING (
  (SELECT private.is_admin())
  OR (published IS TRUE AND requires_premium IS FALSE)
);
SQL

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SET LOCAL ROLE anon;
DO $anon_read$
DECLARE actual_ids text;
BEGIN
  SELECT COALESCE(string_agg(id::text, ',' ORDER BY id), '')
    INTO actual_ids
  FROM public.movies;
  IF actual_ids <> '12,13,14,15,18,20,25' THEN
    RAISE EXCEPTION 'Anonymous Data API read bypassed language RLS: %', actual_ids;
  END IF;
END;
$anon_read$;
ROLLBACK;
SQL

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SET LOCAL ROLE authenticated;
DO $member_read$
DECLARE actual_ids text;
BEGIN
  SELECT COALESCE(string_agg(id::text, ',' ORDER BY id), '')
    INTO actual_ids
  FROM public.movies;
  IF actual_ids <> '12,13,14,15,18,20,25' THEN
    RAISE EXCEPTION 'Authenticated Data API read bypassed language RLS: %', actual_ids;
  END IF;
END;
$member_read$;
ROLLBACK;
SQL

psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL test.is_admin = 'true';
DO $admin_read$
DECLARE actual_count integer;
BEGIN
  SELECT count(*) INTO actual_count FROM public.movies;
  IF actual_count <> 24 THEN
    RAISE EXCEPTION 'Administrator lost access to hidden catalogue entries: %', actual_count;
  END IF;
END;
$admin_read$;
ROLLBACK;
SQL

echo "PostgreSQL audio-track, language coverage, and RLS filter tests passed."
