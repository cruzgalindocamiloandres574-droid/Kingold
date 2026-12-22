-- Upgrade the public short from its 480p transcode to the completed
-- 1080p rendition. Preserve 720p as fallback for devices and networks.
UPDATE public.movies
SET
  video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm.1080p.vp9.webm',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm.720p.vp9.webm',
  runtime_minutes = 3,
  duration = '3 min 6 s',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_resolution', '1920x1080',
    'direct_media_file_format', 'WebM VP9/Opus',
    'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm.1080p.vp9.webm',
    'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1b/Amapola-_Los_campesinos_no_son_criminales..webm/Amapola-_Los_campesinos_no_son_criminales..webm.720p.vp9.webm',
    'direct_media_bitrate_label', '1.57 Mbps',
    'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback',
    'direct_media_stream_validation', 'GitHub Actions verifies HTTP range responses and video/webm content type for both 1080p and 720p transcodes.',
    'direct_media_resolution_original', '1920x1080',
    'subtitle_source_track', 'Wikimedia Commons es-419 SRT (56 cues; 00:00:00.890–00:03:01.960)',
    'subtitle_source_url', 'https://commons.wikimedia.org/wiki/TimedText:Amapola-_Los_campesinos_no_son_criminales..webm.es-419.srt'
  )
WHERE title = 'Amapola: Los campesinos no son criminales'
  AND content_type = 'short'
  AND published = true
  AND status = 'available'
  AND license = 'CC BY 3.0'
  AND video_url LIKE '%.480p.vp9.webm'
  AND fallback_video_url IS NULL;

-- The catalogue is seeded independently from schema migrations. Skip when the
-- item is absent from a clean schema-only database; otherwise require 1080p
-- main and 720p fallback renditions.
DO $verify$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE title = 'Amapola: Los campesinos no son criminales'
  ) AND NOT EXISTS (
    SELECT 1
    FROM public.movies
    WHERE title = 'Amapola: Los campesinos no son criminales'
      AND content_type = 'short'
      AND published = true
      AND status = 'available'
      AND video_url LIKE '%.1080p.vp9.webm'
      AND fallback_video_url LIKE '%.720p.vp9.webm'
      AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
  ) THEN
    RAISE EXCEPTION 'Amapola 1080p upgrade did not verify';
  END IF;
END
$verify$;
