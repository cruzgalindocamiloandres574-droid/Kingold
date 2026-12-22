-- Upgrade La rebelión de los estudiantes to the verified original-resolution
-- 1080p transcode. Keep the tested 720p transcode as the player's fallback.
UPDATE public.movies
SET
  video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.1080p.vp9.webm',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.720p.vp9.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_resolution', '1920x1080',
    'direct_media_file_format', 'WebM VP9/Vorbis',
    'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.1080p.vp9.webm',
    'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.720p.vp9.webm',
    'direct_media_bitrate_label', '1.85 Mbps',
    'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback',
    'direct_media_stream_validation', 'GitHub Actions verified HTTP range responses and video/webm content type for both 1080p and 720p transcodes on 2026-12-22.'
  )
WHERE title = 'La rebelión de los estudiantes'
  AND content_type = 'documentary'
  AND published = true
  AND video_url LIKE '%.720p.vp9.webm'
  AND fallback_video_url LIKE '%.480p.vp9.webm';

-- This catalogue record is imported separately from schema migrations.
-- Skip verification when the record is absent in a clean schema-only database.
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
      AND video_url LIKE '%.1080p.vp9.webm'
      AND fallback_video_url LIKE '%.720p.vp9.webm'
      AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
  ) THEN
    RAISE EXCEPTION 'La rebelión de los estudiantes 1080p upgrade did not verify';
  END IF;
END
$verify$;