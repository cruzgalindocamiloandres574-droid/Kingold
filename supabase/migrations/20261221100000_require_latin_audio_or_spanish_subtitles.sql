-- Public video titles must carry Latin-American Spanish audio or a usable
-- Spanish subtitle track. Audio-only sections require Latin-American Spanish
-- audio; a subtitle placeholder cannot make an audiobook/podcast compliant.
-- Reading sections are handled by their own localization metadata.
CREATE OR REPLACE FUNCTION public.has_catalog_language_coverage(public.movies)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SECURITY INVOKER
SET search_path TO ''
AS $function$
  WITH audio_coverage AS (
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
            '^https://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}/[^?#[:space:]]+[.](mp3|m4a|m4b|ogg|opus|wav)(\\?[^#[:space:]]*)?$'
      ) AS has_latin_audio
  ),
  subtitle_coverage AS (
    SELECT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(($1).subtitle_tracks) = 'array'
            THEN ($1).subtitle_tracks
          ELSE '[]'::jsonb
        END
      ) AS track(value)
      WHERE (
        lower(COALESCE(track.value ->> 'language', '')) = 'es'
        OR lower(COALESCE(track.value ->> 'language', '')) ~ '^es-[a-z0-9]+(-[a-z0-9]+)*    ) AS has_spanish_subtitles
  )
  SELECT CASE
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN (SELECT has_latin_audio FROM audio_coverage)
        OR (SELECT has_spanish_subtitles FROM subtitle_coverage)
    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN (SELECT has_latin_audio FROM audio_coverage)
    ELSE true
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: videos require Latin-American Spanish audio or valid Spanish subtitles; spoken-audio titles require Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

      )
      AND COALESCE(track.value ->> 'src', '') ~
        '^/api/subtitles/[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'
    ) AS has_spanish_subtitles
  )
  SELECT CASE
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN (SELECT has_latin_audio FROM audio_coverage)
        OR (SELECT has_spanish_subtitles FROM subtitle_coverage)
    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN (SELECT has_latin_audio FROM audio_coverage)
    ELSE true
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: videos require Latin-American Spanish audio or valid Spanish subtitles; spoken-audio titles require Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

      )
      AND COALESCE(track.value ->> 'src', '') ~
        '^/api/subtitles/[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?    ) AS has_spanish_subtitles
  )
  SELECT CASE
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN (SELECT has_latin_audio FROM audio_coverage)
        OR (SELECT has_spanish_subtitles FROM subtitle_coverage)
    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN (SELECT has_latin_audio FROM audio_coverage)
    ELSE true
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: videos require Latin-American Spanish audio or valid Spanish subtitles; spoken-audio titles require Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

      )
      AND COALESCE(track.value ->> 'src', '') ~
        '^/api/subtitles/[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'
    ) AS has_spanish_subtitles
  )
  SELECT CASE
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN (SELECT has_latin_audio FROM audio_coverage)
        OR (SELECT has_spanish_subtitles FROM subtitle_coverage)
    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN (SELECT has_latin_audio FROM audio_coverage)
    ELSE true
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: videos require Latin-American Spanish audio or valid Spanish subtitles; spoken-audio titles require Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

    ) AS has_spanish_subtitles
  )
  SELECT CASE
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN (SELECT has_latin_audio FROM audio_coverage)
        OR (SELECT has_spanish_subtitles FROM subtitle_coverage)
    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN (SELECT has_latin_audio FROM audio_coverage)
    ELSE true
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: videos require Latin-American Spanish audio or valid Spanish subtitles; spoken-audio titles require Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

      )
      AND COALESCE(track.value ->> 'src', '') ~
        '^/api/subtitles/[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$'
    ) AS has_spanish_subtitles
  )
  SELECT CASE
    WHEN ($1).content_type IN ('movie', 'series', 'anime', 'documentary', 'short', 'concert')
      THEN (SELECT has_latin_audio FROM audio_coverage)
        OR (SELECT has_spanish_subtitles FROM subtitle_coverage)
    WHEN ($1).content_type IN ('podcast', 'audiobook')
      THEN (SELECT has_latin_audio FROM audio_coverage)
    ELSE true
  END;
$function$;

COMMENT ON FUNCTION public.has_catalog_language_coverage(public.movies) IS
  'PostgREST computed field: videos require Latin-American Spanish audio or valid Spanish subtitles; spoken-audio titles require Latin-American Spanish audio.';

REVOKE ALL ON FUNCTION public.has_catalog_language_coverage(public.movies) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_catalog_language_coverage(public.movies)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
