-- Add media-track metadata used by the catalogue, before the first
-- policy migration that references audio_tracks.
--
-- This migration is deliberately ordered before 20261128161225. Before
-- applying it to an existing remote project, compare the remote migration
-- ledger first: do not silently apply an older missing version out of order.

ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS audio_tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS subtitle_tracks jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS audio_languages text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS has_latin_spanish boolean NOT NULL DEFAULT false;

-- IF NOT EXISTS intentionally preserves existing columns. Fail clearly when
-- an existing column has a type incompatible with the application contract.
DO $migration$
DECLARE
  column_contract record;
  actual_type text;
BEGIN
  FOR column_contract IN
    SELECT *
    FROM (VALUES
      ('audio_tracks', 'jsonb'),
      ('subtitle_tracks', 'jsonb'),
      ('audio_languages', '_text'),
      ('has_latin_spanish', 'bool')
    ) AS expected(column_name, udt_name)
  LOOP
    SELECT c.udt_name
      INTO actual_type
    FROM information_schema.columns AS c
    WHERE c.table_schema = 'public'
      AND c.table_name = 'movies'
      AND c.column_name = column_contract.column_name;

    IF actual_type IS DISTINCT FROM column_contract.udt_name THEN
      RAISE EXCEPTION
        'public.movies.% must have type %, found %',
        column_contract.column_name,
        column_contract.udt_name,
        COALESCE(actual_type, '<missing>');
    END IF;
  END LOOP;
END
$migration$;

-- PostgREST computed field: usable in filters and OR expressions without
-- returning the underlying track URLs as a separate catalogue field.
-- SECURITY INVOKER keeps row/column permissions and RLS in the caller context.
CREATE OR REPLACE FUNCTION public.has_playable_audio_track(movie_row public.movies)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SECURITY INVOKER
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(
      CASE
        WHEN jsonb_typeof((movie_row).audio_tracks) = 'array'
          THEN (movie_row).audio_tracks
        ELSE '[]'::jsonb
      END
    ) AS track(value)
    WHERE length(track.value ->> 'url') BETWEEN 1 AND 4096
      AND (track.value ->> 'url') ~*
        '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}/[^?#[:space:]]+\.(mp3|m4a|m4b|ogg|opus|wav)(\?[^#[:space:]]*)?$'
  );
$function$;

COMMENT ON FUNCTION public.has_playable_audio_track(public.movies) IS
  'PostgREST computed field: true when any audio_tracks entry has a safe direct HTTPS audio URL.';

REVOKE ALL ON FUNCTION public.has_playable_audio_track(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_playable_audio_track(public.movies) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
