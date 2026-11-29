-- Make the isolated Mercado Pago test database self-contained.
-- These same least-privilege grants are already present in Production and recorded
-- by migrations 20261129034334 and 20261129034956. Repeating GRANT is idempotent;
-- keeping them in this feature migration sequence lets a fresh isolated test
-- project apply the complete webhook permissions without relying on manual SQL.

GRANT SELECT, INSERT, UPDATE
  ON TABLE public.subscriptions
  TO service_role;

GRANT SELECT (id)
  ON TABLE public.profiles
  TO service_role;
