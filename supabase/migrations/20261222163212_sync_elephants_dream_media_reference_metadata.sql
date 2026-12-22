-- Keep Elephants Dream's provenance reference aligned with its verified direct stream.
-- The media URL was repaired in 20261221224400_repair_elephants_dream_official_blender_stream.
-- This migration fixes the stale metadata reference only; it does not change playback URL or rights.

UPDATE public.movies
SET content_metadata = jsonb_set(
  COALESCE(content_metadata, '{}'::jsonb),
  '{direct_media_file_reference_url}',
  to_jsonb(video_url),
  true
)
WHERE id = '364b5933-2d5d-457d-bf99-03c2a73588bc'
  AND video_url = 'https://video.blender.org/object-storage/web_videos/cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5-720.mp4'
  AND content_metadata->>'direct_media_file_reference_url' IS DISTINCT FROM video_url;
