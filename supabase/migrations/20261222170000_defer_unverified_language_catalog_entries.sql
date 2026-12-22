-- Keep unqualified language records out of the "available" inventory.
-- The public RLS policy already hides these rows; this also aligns their
-- administrative status with the NOIR VAULT language gate without deleting
-- records, media URLs, licensing evidence, or review history.
UPDATE public.movies
SET
  status = 'soon',
  content_metadata = jsonb_set(
    COALESCE(content_metadata, '{}'::jsonb),
    '{catalog_availability}',
    '"source_pending"'::jsonb,
    true
  )
WHERE published IS TRUE
  AND status = 'available'
  AND NOT public.has_catalog_language_coverage(movies.*);
