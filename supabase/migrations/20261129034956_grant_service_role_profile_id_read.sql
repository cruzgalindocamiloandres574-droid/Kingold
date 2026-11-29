-- Mercado Pago webhooks validate that a referenced NOIR user exists.
-- Expose only the profile identifier to the server-only payment role, not profile metadata.
GRANT SELECT (id) ON TABLE public.profiles TO service_role;
