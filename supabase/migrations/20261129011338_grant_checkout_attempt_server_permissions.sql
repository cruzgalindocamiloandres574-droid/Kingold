-- The signed Stripe webhook must be able to release the exact checkout attempt.
-- Keep these privileges server-only; anon access remains denied and RLS stays enabled.
GRANT SELECT, DELETE ON TABLE public.checkout_attempts TO service_role;
