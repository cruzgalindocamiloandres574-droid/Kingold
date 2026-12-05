-- Limit the server-only Supabase role to the exact operations used by the
-- catalog importer, Stripe webhook and Premium readiness check.
-- service_role bypasses RLS, so table grants are an important second boundary.

REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM service_role;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM service_role;

-- Catalogue importer and Premium-readiness checks.
GRANT SELECT, INSERT, UPDATE ON TABLE public.movies TO service_role;

-- The importer coordinates offsets/leases but never deletes checkpoints.
GRANT SELECT, INSERT, UPDATE ON TABLE public.catalog_import_state TO service_role;

-- Signed webhook reads these two columns for the exact checkout-attempt
-- deletion. It does not need table-wide SELECT, INSERT or UPDATE.
GRANT SELECT (user_id, attempt_id) ON TABLE public.checkout_attempts TO service_role;
GRANT DELETE ON TABLE public.checkout_attempts TO service_role;

-- Signed Stripe webhook synchronizes subscriptions. Browser reads remain
-- covered by the user's own-row RLS policy and separate authenticated grants.
GRANT SELECT, INSERT, UPDATE ON TABLE public.subscriptions TO service_role;

-- Keep the legacy server-side account-existence check limited to the profile id.
GRANT SELECT (id) ON TABLE public.profiles TO service_role;

-- New tables/sequences in public must not automatically inherit service_role
-- access. Each future server-side need must be granted in its own migration.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM service_role;
