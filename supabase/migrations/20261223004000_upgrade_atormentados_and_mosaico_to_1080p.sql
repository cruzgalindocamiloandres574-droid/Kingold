-- Upgrade two more public Spanish-language shorts with source-verified
-- 1080p Wikimedia transcodes. Keep a tested lower-resolution fallback.
UPDATE public.movies
SET
  video_url = CASE title
    WHEN 'Atormentados (2025)' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ac/Renato_Rodriguez_-_Atormentados_%282025%29.ogv/Renato_Rodriguez_-_Atormentados_%282025%29.ogv.1080p.vp9.webm'
    WHEN 'Mosaico criollo (1929)' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mosaico_criollo_-_1929.webm/Mosaico_criollo_-_1929.webm.1080p.vp9.webm'
  END,
  fallback_video_url = CASE title
    WHEN 'Atormentados (2025)' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ac/Renato_Rodriguez_-_Atormentados_%282025%29.ogv/Renato_Rodriguez_-_Atormentados_%282025%29.ogv.480p.vp9.webm'
    WHEN 'Mosaico criollo (1929)' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mosaico_criollo_-_1929.webm/Mosaico_criollo_-_1929.webm.720p.vp9.webm'
  END,
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || CASE title
    WHEN 'Atormentados (2025)' THEN jsonb_build_object(
      'direct_media_resolution', '1920x1080',
      'direct_media_file_format', 'WebM VP9/Opus',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ac/Renato_Rodriguez_-_Atormentados_%282025%29.ogv/Renato_Rodriguez_-_Atormentados_%282025%29.ogv.1080p.vp9.webm',
      'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/a/ac/Renato_Rodriguez_-_Atormentados_%282025%29.ogv/Renato_Rodriguez_-_Atormentados_%282025%29.ogv.480p.vp9.webm',
      'direct_media_bitrate_label', '2.49 Mbps',
      'playback_mode', 'official_direct_video_file_1080p_with_480p_fallback'
    )
    WHEN 'Mosaico criollo (1929)' THEN jsonb_build_object(
      'direct_media_resolution', '1920x1080',
      'direct_media_file_format', 'WebM VP9/Vorbis',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mosaico_criollo_-_1929.webm/Mosaico_criollo_-_1929.webm.1080p.vp9.webm',
      'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mosaico_criollo_-_1929.webm/Mosaico_criollo_-_1929.webm.720p.vp9.webm',
      'direct_media_bitrate_label', '2.88 Mbps',
      'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback'
    )
  END || jsonb_build_object(
    'direct_media_stream_validation', 'GitHub Actions HTTP range and video/webm validation for both the 1080p main rendition and the selected fallback.'
  )
WHERE title IN ('Atormentados (2025)', 'Mosaico criollo (1929)')
  AND content_type = 'short'
  AND published = true
  AND status = 'available'
  AND video_url LIKE '%.480p.vp9.webm'
  AND fallback_video_url IS NULL
  AND (
    (title = 'Atormentados (2025)'
      AND license = 'CC BY 3.0'
      AND audio_languages && ARRAY['es-MX']::text[]
      AND has_latin_spanish = true)
    OR
    (title = 'Mosaico criollo (1929)'
      AND content_metadata ->> 'rights_review_status' = 'verified_public_domain'
      AND audio_languages && ARRAY['es-AR']::text[]
      AND has_latin_spanish = true)
  );

DO $verify$
BEGIN
  IF EXISTS (SELECT 1 FROM public.movies WHERE title = 'Atormentados (2025)')
     AND NOT EXISTS (
       SELECT 1 FROM public.movies
       WHERE title = 'Atormentados (2025)'
         AND published = true
         AND video_url LIKE '%.1080p.vp9.webm'
         AND fallback_video_url LIKE '%.480p.vp9.webm'
         AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
     ) THEN
    RAISE EXCEPTION 'Atormentados 1080p upgrade did not verify';
  END IF;

  IF EXISTS (SELECT 1 FROM public.movies WHERE title = 'Mosaico criollo (1929)')
     AND NOT EXISTS (
       SELECT 1 FROM public.movies
       WHERE title = 'Mosaico criollo (1929)'
         AND published = true
         AND video_url LIKE '%.1080p.vp9.webm'
         AND fallback_video_url LIKE '%.720p.vp9.webm'
         AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
     ) THEN
    RAISE EXCEPTION 'Mosaico criollo 1080p upgrade did not verify';
  END IF;
END
$verify$;
