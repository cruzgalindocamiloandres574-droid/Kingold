-- Make metadata-only catalogue entries consistently discoverable as
-- source-pending. "upcoming" remains reserved for an explicitly scheduled title.
UPDATE public.movies
SET content_metadata = COALESCE(content_metadata, '{}'::jsonb)
  || jsonb_build_object('catalog_availability', 'source_pending')
WHERE published = true
  AND status = 'soon'
  AND NULLIF(BTRIM(content_metadata->>'catalog_availability'), '') IS NULL;
