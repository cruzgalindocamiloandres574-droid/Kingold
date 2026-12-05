-- Align the evidence and declared license with the exact full-film
-- Wikimedia Commons files used as the poster/rights source for these works.
-- Both Commons records identify Blender Foundation as author and CC BY 4.0.

UPDATE public.movies
SET
  license = 'CC BY 4.0',
  credit = 'Blender Foundation — Coffee Run (2020)',
  catalog_source = 'https://commons.wikimedia.org/wiki/File:Coffee_Run_-_Blender_Open_Movie-full_movie.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The Wikimedia Commons file page for the full Coffee Run short film identifies Blender Foundation as author and declares Creative Commons Attribution 4.0 International. CC BY 4.0 permits sharing, adaptation and commercial reuse with appropriate credit, a license link, and an indication of changes; no endorsement may be implied.',
    'license_basis', 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    'license_url', 'https://creativecommons.org/licenses/by/4.0/legalcode',
    'source_page_url', 'https://commons.wikimedia.org/wiki/File:Coffee_Run_-_Blender_Open_Movie-full_movie.webm',
    'attribution_required', true,
    'attribution_text', 'Blender Foundation — Coffee Run (2020), Wikimedia Commons, CC BY 4.0. MP4 playback transcode and thumbnail derived from the source film; no editorial changes.'
  )
WHERE upper(title) = 'COFFEE RUN';

UPDATE public.movies
SET
  license = 'CC BY 4.0',
  credit = 'Blender Foundation — Glass Half (2015)',
  catalog_source = 'https://commons.wikimedia.org/wiki/File:Glass_Half_-_Blender_Open_Movie-full_movie.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The Wikimedia Commons file page for the full Glass Half short film identifies Blender Foundation as author and declares Creative Commons Attribution 4.0 International. CC BY 4.0 permits sharing, adaptation and commercial reuse with appropriate credit, a license link, and an indication of changes; no endorsement may be implied.',
    'license_basis', 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    'license_url', 'https://creativecommons.org/licenses/by/4.0/legalcode',
    'source_page_url', 'https://commons.wikimedia.org/wiki/File:Glass_Half_-_Blender_Open_Movie-full_movie.webm',
    'attribution_required', true,
    'attribution_text', 'Blender Foundation — Glass Half (2015), Wikimedia Commons, CC BY 4.0. MP4 playback transcode and thumbnail derived from the source film; no editorial changes.'
  )
WHERE upper(title) = 'GLASS HALF';
