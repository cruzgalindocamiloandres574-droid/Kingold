-- Upgrade the public Colombian documentary from its tested 480p stream
-- to the completed 720p Wikimedia transcode. Keep the previous 480p stream
-- as a fallback for devices or networks that cannot play the higher rendition.
UPDATE public.movies
SET
  video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.720p.vp9.webm',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.480p.vp9.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_resolution', '1280x720',
    'direct_media_file_format', 'WebM VP9/Vorbis',
    'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.720p.vp9.webm',
    'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.480p.vp9.webm',
    'direct_media_bitrate_label', '1.09 Mbps',
    'playback_mode', 'official_direct_video_file_720p_with_480p_fallback',
    'direct_media_stream_validation', 'GitHub Actions verified HTTP range response and video/webm content type for the 720p transcode on 2026-12-22.'
  )
WHERE title = 'La rebelión de los estudiantes'
  AND content_type = 'documentary'
  AND published = true
  AND video_url LIKE '%.480p.vp9.webm'
  AND fallback_video_url IS NULL;

-- Make repeated execution harmless while still failing closed on a changed row.
-- This catalogue record is imported separately from schema migrations.
-- A clean database may not contain it yet. If present, verify the intermediate
-- 720p state or the later 1080p state produced by the next migration.
DO $verify$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE title = 'La rebelión de los estudiantes'
  ) AND NOT EXISTS (
    SELECT 1
    FROM public.movies
    WHERE title = 'La rebelión de los estudiantes'
      AND content_type = 'documentary'
      AND published = true
      AND (
        (
          video_url LIKE '%.720p.vp9.webm'
          AND fallback_video_url LIKE '%.480p.vp9.webm'
          AND content_metadata ->> 'direct_media_resolution' = '1280x720'
        )
        OR
        (
          video_url LIKE '%.1080p.vp9.webm'
          AND fallback_video_url LIKE '%.720p.vp9.webm'
          AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
        )
      )
  ) THEN
    RAISE EXCEPTION 'La rebelión de los estudiantes 720p upgrade did not verify';
  END IF;
END
$verify$;
