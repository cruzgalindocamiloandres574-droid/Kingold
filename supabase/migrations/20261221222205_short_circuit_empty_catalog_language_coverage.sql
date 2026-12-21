CREATE OR REPLACE FUNCTION public.has_catalog_language_coverage(movies)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path TO ''
AS $function$
  SELECT CASE
    -- A catalogue entry with no Latin-audio metadata, no audio tracks and no
    -- subtitle tracks cannot satisfy the public language rule. Return before
    -- expanding JSON arrays or evaluating the subtitle validator.
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      AND NOT (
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
      )
      AND COALESCE(($1).audio_tracks, '[]'::jsonb) = '[]'::jsonb
      AND COALESCE(($1).subtitle_tracks, '[]'::jsonb) = '[]'::jsonb
      THEN false

    WHEN ($1).content_type IN ('podcast', 'audiobook')
      AND NOT (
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
      )
      AND COALESCE(($1).audio_tracks, '[]'::jsonb) = '[]'::jsonb
      THEN false

    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN
        (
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
          )
        )
        OR public.has_spanish_subtitle_track($1)

    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN
        (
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
          )
        )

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

COMMENT ON FUNCTION public.has_catalog_language_coverage(movies) IS
  'Public catalogue language eligibility: regional Spanish audio, verified complete Spanish subtitles for audiovisual media, or verified Latin-American manga edition language. Empty language-track records short-circuit before JSON parsing.';
