-- Stable Wikidata entity IDs make metadata imports idempotent.
-- The importer uses ON CONFLICT (wikidata_id); the unique index is required
-- for PostgREST upserts and for cross-batch duplicate prevention.
ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS wikidata_id text;

CREATE UNIQUE INDEX IF NOT EXISTS movies_wikidata_id_key
  ON public.movies (wikidata_id);

COMMENT ON COLUMN public.movies.wikidata_id IS
  'Stable Wikidata entity identifier used for idempotent metadata synchronization; NULL for records from other catalog sources.';
