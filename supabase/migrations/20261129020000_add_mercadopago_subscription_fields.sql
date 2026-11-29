-- Additive provider fields. Existing Stripe subscriptions remain unchanged.
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS payment_provider text NOT NULL DEFAULT 'stripe',
  ADD COLUMN IF NOT EXISTS mercadopago_preapproval_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS mercadopago_payer_id text,
  ADD COLUMN IF NOT EXISTS mercadopago_external_reference text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'subscriptions_payment_provider_check'
      AND conrelid = 'public.subscriptions'::regclass
  ) THEN
    ALTER TABLE public.subscriptions
      ADD CONSTRAINT subscriptions_payment_provider_check
      CHECK (payment_provider IN ('stripe', 'mercadopago'));
  END IF;
END $$;

COMMENT ON COLUMN public.subscriptions.payment_provider IS
  'Payment provider that owns this subscription record.';
COMMENT ON COLUMN public.subscriptions.mercadopago_preapproval_id IS
  'Mercado Pago recurring subscription (preapproval) ID. Never supplied by the client.';
COMMENT ON COLUMN public.subscriptions.mercadopago_payer_id IS
  'Mercado Pago payer ID returned by the provider.';
COMMENT ON COLUMN public.subscriptions.mercadopago_external_reference IS
  'Server-generated external reference used to associate signed provider notifications with a NOIR VAULT user and checkout attempt.';
