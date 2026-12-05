-- Record the primary-source commercial-use evidence for four Blender Open
-- Movies already present in the catalogue. Only these four are enabled here:
-- their project pages explicitly permit commercial reuse with attribution.
-- Tears of Steel is intentionally excluded pending a separate review of the
-- soundtrack and personal-image/portrait-rights notes on its source site.

UPDATE public.movies
SET
  license = 'CC BY 3.0',
  credit = '(c) copyright 2008, Blender Foundation / www.bigbuckbunny.org',
  catalog_source = 'https://peach.blender.org/about/',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Peach licensing page states that the film and project data are under CC BY 3.0 and may be reused and distributed commercially with proper attribution; screening or broadcasting the full film must retain its complete end-credit roll.',
    'license_basis', 'Creative Commons Attribution 3.0 Unported (CC BY 3.0)',
    'license_url', 'https://creativecommons.org/licenses/by/3.0/legalcode',
    'source_page_url', 'https://peach.blender.org/about/',
    'attribution_required', true,
    'attribution_text', '(c) copyright 2008, Blender Foundation / www.bigbuckbunny.org'
  )
WHERE upper(title) = 'BIG BUCK BUNNY';

UPDATE public.movies
SET
  license = 'CC BY 3.0',
  credit = '(c) copyright Blender Foundation | www.sintel.org',
  catalog_source = 'https://durian.blender.org/sharing/',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Durian Sharing page states that project results are under CC BY 3.0 and may be reused and distributed commercially with attribution; screening or broadcasting the complete film must include its entire credit scroll.',
    'license_basis', 'Creative Commons Attribution 3.0 Unported (CC BY 3.0)',
    'license_url', 'https://creativecommons.org/licenses/by/3.0/legalcode',
    'source_page_url', 'https://durian.blender.org/sharing/',
    'attribution_required', true,
    'attribution_text', '(c) copyright Blender Foundation | www.sintel.org'
  )
WHERE upper(title) = 'SINTEL';

UPDATE public.movies
SET
  license = 'CC BY 4.0',
  credit = '© Blender Foundation | cloud.blender.org/spring',
  catalog_source = 'https://studio.blender.org/projects/spring/pages/about/',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Blender Studio Spring page states that the Open Movie is CC BY 4.0 and may be reused and distributed commercially with attribution; Blender and Spring logos and associated trademarks are excluded.',
    'license_basis', 'Creative Commons Attribution 4.0 International (CC BY 4.0)',
    'license_url', 'https://creativecommons.org/licenses/by/4.0/legalcode',
    'source_page_url', 'https://studio.blender.org/projects/spring/pages/about/',
    'attribution_required', true,
    'attribution_text', '© Blender Foundation | cloud.blender.org/spring'
  )
WHERE upper(title) = 'SPRING';

UPDATE public.movies
SET
  license = 'CC BY 1.0',
  credit = '(CC) Blender Foundation | studio.blender.org',
  catalog_source = 'https://studio.blender.org/projects/sprite-fright/pages/about/',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'The official Blender Studio Sprite Fright licensing page states that project work is CC BY 1.0 and may be reused and distributed commercially with proper attribution; logos, trademarks and third-party material are excluded.',
    'license_basis', 'Creative Commons Attribution 1.0 (CC BY 1.0)',
    'license_url', 'https://creativecommons.org/licenses/by/1.0/legalcode',
    'source_page_url', 'https://studio.blender.org/projects/sprite-fright/pages/about/',
    'attribution_required', true,
    'attribution_text', '(CC) Blender Foundation | studio.blender.org'
  )
WHERE upper(title) = 'SPRITE FRIGHT';
