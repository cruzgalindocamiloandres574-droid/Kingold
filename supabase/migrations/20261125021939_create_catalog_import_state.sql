-- Durable checkpoints for the Wikidata and LibriVox catalogue importers.
-- Keep this before 20261125021940_secure_catalog_import_admin_policies.sql,
-- which grants access and creates the administrator-only RLS policies.

CREATE TABLE IF NOT EXISTS public.catalog_import_state (
  source text PRIMARY KEY,
  next_offset bigint NOT NULL DEFAULT 0 CHECK (next_offset >= 0),
  completed boolean NOT NULL DEFAULT false,
  total_imported bigint NOT NULL DEFAULT 0 CHECK (total_imported >= 0),
  -- NULL means no worker currently owns a lease for this source.
  updated_at timestamptz
);

COMMENT ON TABLE public.catalog_import_state IS
  'Durable, per-provider pagination checkpoints and short-lived import leases for the NOIR VAULT catalogue.';

COMMENT ON COLUMN public.catalog_import_state.updated_at IS
  'Temporary importer lease timestamp; NULL means no lease is currently held.';

ALTER TABLE public.catalog_import_state ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.catalog_import_state FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.catalog_import_state TO service_role;
