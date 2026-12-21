-- A Spanish subtitle track is usable only when an admin explicitly verified
-- that it is complete and the source is the reviewed internal subtitle route.
-- Labels that disclose partial or preview coverage must never satisfy release.
CREATE OR REPLACE FUNCTION public.has_spanish_subtitle_track(public.movies)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SECURITY INVOKER
SET search_path TO ''
AS $subtitle_function$
  SELECT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(
      CASE
        WHEN jsonb_typeof(($1).subtitle_tracks) = 'array'
          THEN ($1).subtitle_tracks
        ELSE '[]'::jsonb
      END
    ) AS track(value)
    WHERE track.value ->> 'verified' = 'true'
      AND lower(COALESCE(track.value ->> 'label', '')) !~
        '(parcial|incomplet[oa]|partial|incomplete|preview|muestra|sample|fragmento)'
      AND (
        lower(COALESCE(track.value ->> 'language', '')) = 'es'
        OR (
          lower(COALESCE(track.value ->> 'language', '')) LIKE 'es-%'
          AND length(track.value ->> 'language') <= 35
          AND lower(track.value ->> 'language') !~ '[^a-z0-9-]'
        )
      )
      AND split_part(COALESCE(track.value ->> 'src', ''), '/', 1) = ''
      AND split_part(COALESCE(track.value ->> 'src', ''), '/', 2) = 'api'
      AND split_part(COALESCE(track.value ->> 'src', ''), '/', 3) = 'subtitles'
      AND split_part(COALESCE(track.value ->> 'src', ''), '/', 4) <> ''
      AND split_part(COALESCE(track.value ->> 'src', ''), '/', 5) = ''
      AND length(split_part(COALESCE(track.value ->> 'src', ''), '/', 4)) <= 64
      AND split_part(COALESCE(track.value ->> 'src', ''), '/', 4) !~ '[^a-zA-Z0-9-]'
      AND left(split_part(COALESCE(track.value ->> 'src', ''), '/', 4), 1) ~ '[a-zA-Z0-9]'
      AND right(split_part(COALESCE(track.value ->> 'src', ''), '/', 4), 1) ~ '[a-zA-Z0-9]'
  );
$subtitle_function$;

COMMENT ON FUNCTION public.has_spanish_subtitle_track(public.movies) IS
  'PostgREST computed field: true only for explicitly verified, complete Spanish subtitle tracks served through a valid internal subtitle adapter route.';

REVOKE ALL ON FUNCTION public.has_spanish_subtitle_track(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_spanish_subtitle_track(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
