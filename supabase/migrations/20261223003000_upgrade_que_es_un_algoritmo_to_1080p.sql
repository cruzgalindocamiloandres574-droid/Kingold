-- Upgrade the public Colombian explainer from 480p to the completed
-- 1080p rendition and retain 720p as a player fallback.
UPDATE public.movies
SET
  video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm.1080p.vp9.webm',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm.720p.vp9.webm',
  duration = '4 min 48 s',
  runtime_minutes = 5,
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_resolution', '1920x1080',
    'direct_media_file_format', 'WebM VP9/Vorbis',
    'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm.1080p.vp9.webm',
    'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9e/Qu%C3%A9_es_un_algoritmo.webm/Qu%C3%A9_es_un_algoritmo.webm.720p.vp9.webm',
    'direct_media_bitrate_label', '1.36 Mbps',
    'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback',
    'direct_media_stream_validation', 'GitHub Actions HTTP range and video/webm validation for the 1080p and 720p transcodes.'
  )
WHERE title = 'Qué es un algoritmo'
  AND content_type = 'short'
  AND published = true
  AND status = 'available'
  AND license = 'CC BY 3.0'
  AND audio_languages && ARRAY['es-CO']::text[]
  AND has_latin_spanish = true
  AND video_url LIKE '%.480p.vp9.webm'
  AND fallback_video_url IS NULL;

DO $verify$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.movies WHERE title = 'Qué es un algoritmo'
  ) AND NOT EXISTS (
    SELECT 1 FROM public.movies
    WHERE title = 'Qué es un algoritmo'
      AND content_type = 'short'
      AND published = true
      AND video_url LIKE '%.1080p.vp9.webm'
      AND fallback_video_url LIKE '%.720p.vp9.webm'
      AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
  ) THEN
    RAISE EXCEPTION 'Qué es un algoritmo 1080p upgrade did not verify';
  END IF;
END
$verify$;
