-- Enforce paid-period validity with the database clock at write time.
-- This closes the gap between the webhook's application-level check and commit.
CREATE OR REPLACE FUNCTION private.reject_elapsed_mercadopago_paid_period()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  IF NEW.payment_provider = 'mercadopago'
    AND NEW.status = 'active'
    AND NEW.current_period_end IS NOT NULL
    AND NEW.current_period_end <= pg_catalog.clock_timestamp()
  THEN
    RAISE EXCEPTION 'Mercado Pago cannot activate an elapsed paid period'
      USING ERRCODE = '23514',
            CONSTRAINT = 'subscriptions_mercadopago_paid_period_future';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.reject_elapsed_mercadopago_paid_period() FROM PUBLIC;

DROP TRIGGER IF EXISTS subscriptions_reject_elapsed_mercadopago_paid_period
  ON public.subscriptions;

CREATE TRIGGER subscriptions_reject_elapsed_mercadopago_paid_period
  BEFORE INSERT OR UPDATE OF payment_provider, status, current_period_end
  ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_elapsed_mercadopago_paid_period();
