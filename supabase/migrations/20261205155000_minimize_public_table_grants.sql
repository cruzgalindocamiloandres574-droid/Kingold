-- Restrict database grants to the operations used by the application.
-- RLS controls rows, but it does not protect TRUNCATE and other table-level
-- privileges; anon/authenticated should not inherit blanket table grants.

REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public
  FROM PUBLIC, anon, authenticated;

-- Public catalogue reads remain available; privileged catalogue writes are
-- still constrained by the existing admin-only RLS policies.
GRANT SELECT ON TABLE public.movies TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.movies TO authenticated;

-- Member data: only the required per-user operations are granted.
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name) ON TABLE public.profiles TO authenticated;

GRANT SELECT ON TABLE public.subscriptions TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.watch_progress TO authenticated;
GRANT SELECT, INSERT, DELETE
  ON TABLE public.user_library TO authenticated;
GRANT SELECT, INSERT, DELETE
  ON TABLE public.checkout_attempts TO authenticated;

-- Catalog import checkpoints are available only to administrators through RLS.
GRANT SELECT, UPDATE
  ON TABLE public.catalog_import_state TO authenticated;

-- Keep newly created tables private by default for the migration owner.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
