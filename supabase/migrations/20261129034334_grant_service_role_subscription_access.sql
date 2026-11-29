-- Allow server-only signed payment webhooks to read and synchronize subscription rows.
-- This is intentionally limited to the elevated backend role; browser roles remain unchanged.
GRANT SELECT, INSERT, UPDATE ON TABLE public.subscriptions TO service_role;
