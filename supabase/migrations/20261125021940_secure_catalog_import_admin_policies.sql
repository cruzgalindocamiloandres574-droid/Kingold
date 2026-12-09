-- Durable importer checkpoints must exist before their grants and RLS policies.
-- This table is used by the Wikidata and LibriVox server-side importers.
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

-- Browser clients may inspect/update only through the admin RLS policies below.
-- Import workers use the server-only service_role.
REVOKE ALL ON TABLE public.catalog_import_state FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_import_state TO service_role;

GRANT SELECT, UPDATE ON TABLE public.catalog_import_state TO authenticated;

DROP POLICY IF EXISTS "Admins read catalog import state"
ON public.catalog_import_state;
CREATE POLICY "Admins read catalog import state"
ON public.catalog_import_state
FOR SELECT
TO authenticated
USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update catalog import state"
ON public.catalog_import_state;
CREATE POLICY "Admins update catalog import state"
ON public.catalog_import_state
FOR UPDATE
TO authenticated
USING ((SELECT private.is_admin()))
WITH CHECK ((SELECT private.is_admin()));
