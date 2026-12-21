-- Repair the stale Blender Video static-webseed URL for Elephants Dream.
-- The official PeerTube API now advertises the current object-storage file
-- endpoint, which supports HTTP byte-range playback in 720p.
UPDATE public.movies
SET video_url = 'https://video.blender.org/object-storage/web_videos/cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5-720.mp4'
WHERE id = '364b5933-2d5d-457d-bf99-03c2a73588bc'
  AND title = 'ELEPHANTS DREAM'
  AND video_url = 'https://video.blender.org/static/webseed/cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5-720.mp4';
