-- Allow a verified administrator session to seed its own importer checkpoint.
-- The importer still relies on RLS for every read/update/insert operation.
-- Cron workers continue using service_role with a private bearer secret.

GRANT INSERT ON TABLE public.catalog_import_state TO authenticated;

DROP POLICY IF EXISTS "Admins insert catalog import state"
ON public.catalog_import_state;

CREATE POLICY "Admins insert catalog import state"
ON public.catalog_import_state
FOR INSERT
TO authenticated
WITH CHECK ((SELECT private.is_admin()));

NOTIFY pgrst, 'reload schema';
