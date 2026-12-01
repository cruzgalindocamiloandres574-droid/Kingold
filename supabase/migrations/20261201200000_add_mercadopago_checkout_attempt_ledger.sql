-- Keep provider-side checkout creation scoped to the authenticated NOIR account.
-- This durable ledger closes the crash window between a provider preapproval
-- being created and its ID being copied into public.subscriptions.

CREATE TABLE IF NOT EXISTS public.mercadopago_checkout_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attempt_id uuid NOT NULL,
  external_reference text NOT NULL,
  preapproval_id text,
  status text NOT NULL DEFAULT 'creating',
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT mercadopago_checkout_attempts_pkey PRIMARY KEY (user_id, attempt_id),
  CONSTRAINT mercadopago_checkout_attempts_status_check
    CHECK (status IN ('creating', 'pending', 'authorized', 'paused', 'canceled', 'failed')),
  CONSTRAINT mercadopago_checkout_attempts_reference_check
    CHECK (external_reference = 'noir-vault:' || user_id::text || ':' || attempt_id::text)
);

CREATE UNIQUE INDEX IF NOT EXISTS mercadopago_checkout_attempts_external_reference_key
  ON public.mercadopago_checkout_attempts (external_reference);

CREATE UNIQUE INDEX IF NOT EXISTS mercadopago_checkout_attempts_preapproval_id_key
  ON public.mercadopago_checkout_attempts (preapproval_id)
  WHERE preapproval_id IS NOT NULL;

ALTER TABLE public.mercadopago_checkout_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.mercadopago_checkout_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.mercadopago_checkout_attempts TO service_role;

COMMENT ON TABLE public.mercadopago_checkout_attempts IS
  'Server-only durable ledger for Mercado Pago preapproval creation and account-scoped recovery. Never expose provider credentials or payment URLs through client access.';
