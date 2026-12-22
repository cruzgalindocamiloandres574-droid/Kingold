-- Upgrade Pasión Oriental from 480p to the completed 1080p transcode.
-- Keep the 720p transcode as a lower-bandwidth mobile/network fallback.
UPDATE public.movies
SET
  video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm.1080p.vp9.webm',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm.720p.vp9.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_resolution', '1920x1080',
    'direct_media_file_format', 'WebM VP9/Opus',
    'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm.1080p.vp9.webm',
    'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/da/Pasi%C3%B3n_Oriental.webm/Pasi%C3%B3n_Oriental.webm.720p.vp9.webm',
    'direct_media_bitrate_label', '1.91 Mbps',
    'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback',
    'direct_media_stream_validation', 'GitHub Actions HTTP range and video/webm validation for the 1080p and 720p transcodes.'
  )
WHERE title = 'Pasión Oriental'
  AND content_type = 'short'
  AND published = true
  AND status = 'available'
  AND license = 'CC BY 3.0'
  AND audio_languages && ARRAY['es-AR']::text[]
  AND has_latin_spanish = true
  AND video_url LIKE '%.480p.vp9.webm'
  AND fallback_video_url IS NULL;

DO $verify$
BEGIN
  IF EXISTS (SELECT 1 FROM public.movies WHERE title = 'Pasión Oriental')
     AND NOT EXISTS (
       SELECT 1 FROM public.movies
       WHERE title = 'Pasión Oriental'
         AND published = true
         AND status = 'available'
         AND video_url LIKE '%.1080p.vp9.webm'
         AND fallback_video_url LIKE '%.720p.vp9.webm'
         AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
     ) THEN
    RAISE EXCEPTION 'Pasión Oriental 1080p upgrade did not verify';
  END IF;
END
$verify$;
