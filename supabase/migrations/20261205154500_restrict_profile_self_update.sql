-- Prevent profile self-promotion and keep profile data private.
-- The row-level policy limits users to their own profile, but table-level
-- UPDATE privileges would still let them change their own role or primary key.
-- The auth.users trigger creates profiles under its SECURITY DEFINER owner.

REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE UPDATE (id, display_name, role, created_at)
  ON TABLE public.profiles FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (display_name) ON TABLE public.profiles TO authenticated;

-- Anonymous profile access is never required; profile creation is handled by
-- the auth.users trigger and privileged server-side operations.
