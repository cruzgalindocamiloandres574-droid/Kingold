-- Add two additional Blender Open Movies whose official project pages
-- explicitly state commercial reuse is permitted under CC BY, with attribution.
-- Poster images are Wikimedia Commons frames from those same licensed films.

INSERT INTO public.movies (
  title, synopsis, genre, release_year, duration, poster_url,
  video_url, fallback_video_url, creator, license, credit,
  catalog_source, status, published, content_type, requires_premium,
  content_metadata
)
SELECT
  'COFFEE RUN',
  'Un recorrido veloz y colorido acompaña a una joven a través de recuerdos y emociones.',
  'Animación',
  2020,
  '3 min 05 s',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Coffee_Run_-_Blender_Open_Movie-full_movie.webm/1280px--Coffee_Run_-_Blender_Open_Movie-full_movie.webm.jpg',
  'https://video.blender.org/object-storage/web_videos/ff8fe61b-026f-4f07-b66b-2a790d6f6ab1-480.mp4',
  'https://video.blender.org/object-storage/web_videos/ff8fe61b-026f-4f07-b66b-2a790d6f6ab1-360.mp4',
  'Blender Foundation',
  'CC BY 4.0',
  '(CC) Blender Foundation | studio.blender.org',
  'https://studio.blender.org/projects/coffee-run/pages/licensing/',
  'available',
  true,
  'movie',
  false,
  jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Blender Studio Coffee Run licensing page states that the project content is CC BY 4.0 and may be reused and distributed commercially with proper attribution; project logos and associated trademarks are excluded.',
    'license_basis', 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    'license_url', 'https://creativecommons.org/licenses/by/4.0/legalcode',
    'source_page_url', 'https://studio.blender.org/projects/coffee-run/pages/licensing/',
    'attribution_required', true,
    'attribution_text', '(CC) Blender Foundation | studio.blender.org'
  )
WHERE NOT EXISTS (
  SELECT 1 FROM public.movies WHERE upper(title) = 'COFFEE RUN'
);

INSERT INTO public.movies (
  title, synopsis, genre, release_year, duration, poster_url,
  video_url, fallback_video_url, creator, license, credit,
  catalog_source, status, published, content_type, requires_premium,
  content_metadata
)
SELECT
  'GLASS HALF',
  'Una comedia animada sobre el arte, las opiniones y las discusiones que nunca terminan.',
  'Comedia',
  2015,
  '3 min 13 s',
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Glass_Half_-_Blender_Open_Movie-full_movie.webm/1280px--Glass_Half_-_Blender_Open_Movie-full_movie.webm.jpg',
  'https://video.blender.org/object-storage/web_videos/64222c8a-c4c7-4b3b-9850-7fb2078edcf6-480.mp4',
  'https://video.blender.org/object-storage/web_videos/64222c8a-c4c7-4b3b-9850-7fb2078edcf6-360.mp4',
  'Blender Foundation',
  'CC BY 3.0',
  '(CC) Blender Foundation | studio.blender.org',
  'https://studio.blender.org/projects/glass-half/pages/licensing/',
  'available',
  true,
  'movie',
  false,
  jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Blender Studio Glass Half licensing page states that the project content is CC BY 3.0 and may be reused and distributed commercially with proper attribution; project logos and associated trademarks are excluded.',
    'license_basis', 'Creative Commons Attribution 3.0 Unported (CC BY 3.0)',
    'license_url', 'https://creativecommons.org/licenses/by/3.0/legalcode',
    'source_page_url', 'https://studio.blender.org/projects/glass-half/pages/licensing/',
    'attribution_required', true,
    'attribution_text', '(CC) Blender Foundation | studio.blender.org'
  )
WHERE NOT EXISTS (
  SELECT 1 FROM public.movies WHERE upper(title) = 'GLASS HALF'
);

-- Refresh rights evidence if a title existed before this migration.
UPDATE public.movies
SET
  license = 'CC BY 4.0',
  credit = '(CC) Blender Foundation | studio.blender.org',
  catalog_source = 'https://studio.blender.org/projects/coffee-run/pages/licensing/',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Blender Studio Coffee Run licensing page states that the project content is CC BY 4.0 and may be reused and distributed commercially with proper attribution; project logos and associated trademarks are excluded.',
    'license_basis', 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    'license_url', 'https://creativecommons.org/licenses/by/4.0/legalcode',
    'source_page_url', 'https://studio.blender.org/projects/coffee-run/pages/licensing/',
    'attribution_required', true,
    'attribution_text', '(CC) Blender Foundation | studio.blender.org'
  )
WHERE upper(title) = 'COFFEE RUN';

UPDATE public.movies
SET
  license = 'CC BY 3.0',
  credit = '(CC) Blender Foundation | studio.blender.org',
  catalog_source = 'https://studio.blender.org/projects/glass-half/pages/licensing/',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Blender Studio Glass Half licensing page states that the project content is CC BY 3.0 and may be reused and distributed commercially with proper attribution; project logos and associated trademarks are excluded.',
    'license_basis', 'Creative Commons Attribution 3.0 Unported (CC BY 3.0)',
    'license_url', 'https://creativecommons.org/licenses/by/3.0/legalcode',
    'source_page_url', 'https://studio.blender.org/projects/glass-half/pages/licensing/',
    'attribution_required', true,
    'attribution_text', '(CC) Blender Foundation | studio.blender.org'
  )
WHERE upper(title) = 'GLASS HALF';
