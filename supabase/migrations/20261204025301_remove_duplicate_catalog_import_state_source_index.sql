-- The primary-key index already guarantees uniqueness for source.
-- Remove the redundant standalone unique index without changing constraints.
DROP INDEX IF EXISTS public.catalog_import_state_source_uidx;
