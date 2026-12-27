-- Embedded/original language metadata is accepted only when its audio-language
-- review status is verified. A direct audio file may qualify independently only
-- when it is marked verified, uses a Latin-American Spanish language tag, and
-- points to a safe HTTPS audio resource.
CREATE OR REPLACE FUNCTION public.has_verified_latin_spanish_audio(public.movies)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT
    (
      COALESCE(($1).has_latin_spanish, false)
      AND COALESCE(
        ($1).audio_languages && ARRAY[
          'es-419', 'es-MX', 'es-CO', 'es-AR', 'es-CL', 'es-PE',
          'es-BO', 'es-VE', 'es-EC', 'es-PY', 'es-UY', 'es-CR',
          'es-GT', 'es-HN', 'es-SV', 'es-NI', 'es-PA', 'es-CU',
          'es-DO', 'es-PR'
        ]::text[],
        false
      )
      AND left(
        COALESCE(($1).content_metadata ->> 'language_verification_status', ''),
        9
      ) = 'verified_'
    )
    OR EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(($1).audio_tracks) = 'array'
            THEN ($1).audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS track(value)
      WHERE track.value ->> 'verified' = 'true'
        AND lower(COALESCE(track.value ->> 'language', '')) IN (
          'es-419', 'es-mx', 'es-co', 'es-ar', 'es-cl', 'es-pe',
          'es-bo', 'es-ve', 'es-ec', 'es-py', 'es-uy', 'es-cr',
          'es-gt', 'es-hn', 'es-sv', 'es-ni', 'es-pa', 'es-cu',
          'es-do', 'es-pr'
        )
        AND length(track.value ->> 'url') BETWEEN 1 AND 4096
        AND (track.value ->> 'url') ~*
          '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}/[^?#[:space:]]+[.](mp3|m4a|m4b|ogg|opus|wav)([?][^#[:space:]]*)?$'
    );
$function$;

COMMENT ON FUNCTION public.has_verified_latin_spanish_audio(public.movies) IS
  'PostgREST computed field: true only for a source-declared Latin Spanish original with verified language evidence, or an independently verified safe direct audio track.';

REVOKE ALL ON FUNCTION public.has_verified_latin_spanish_audio(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_verified_latin_spanish_audio(public.movies)
  TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_catalog_language_coverage(public.movies)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT CASE
    -- Avoid expanding subtitle JSON for clearly audio-ineligible audiovisual rows.
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      AND NOT public.has_verified_latin_spanish_audio($1)
      AND COALESCE(($1).subtitle_tracks, '[]'::jsonb) = '[]'::jsonb
      THEN false

    WHEN ($1).content_type IN ('podcast', 'audiobook')
      AND NOT public.has_verified_latin_spanish_audio($1)
      AND COALESCE(($1).audio_tracks, '[]'::jsonb) = '[]'::jsonb
      THEN false

    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN public.has_verified_latin_spanish_audio($1)
        OR public.has_spanish_subtitle_track($1)

    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN public.has_verified_latin_spanish_audio($1)

    WHEN ($1).content_type = 'manga'
      THEN lower(COALESCE(($1).content_metadata ->> 'edition_language', '')) IN (
        'es-419', 'es-mx', 'es-co', 'es-ar', 'es-cl', 'es-pe',
        'es-bo', 'es-ve', 'es-ec', 'es-py', 'es-uy', 'es-cr',
        'es-gt', 'es-hn', 'es-sv', 'es-ni', 'es-pa', 'es-cu',
        'es-do', 'es-pr'
      )
    ELSE false
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: audiovisual titles require verified Latin-American Spanish audio or valid verified Spanish subtitles; spoken-audio titles require verified Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
