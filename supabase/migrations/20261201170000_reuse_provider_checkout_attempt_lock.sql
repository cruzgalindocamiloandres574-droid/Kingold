-- Allow one provider to resume its own pending Checkout attempt without
-- bypassing the shared per-user lock used by Stripe and Mercado Pago.
-- The attempt UUID must come from the server-validated external_reference.
-- A different provider attempt for the same user remains blocked.

GRANT UPDATE (expires_at) ON public.checkout_attempts TO authenticated;

DROP POLICY IF EXISTS "Users extend their own checkout attempt"
ON public.checkout_attempts;

CREATE POLICY "Users extend their own checkout attempt"
ON public.checkout_attempts
FOR UPDATE
TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.acquire_checkout_attempt_for_id(p_attempt_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
BEGIN
  IF v_user_id IS NULL OR p_attempt_id IS NULL THEN
    RETURN false;
  END IF;

  -- Renewal is deliberately update-only. A delayed request must never recreate
  -- a lock that expired or was released after another checkout took ownership.
  UPDATE public.checkout_attempts
  SET expires_at = pg_catalog.clock_timestamp() + interval '32 minutes'
  WHERE user_id = v_user_id
    AND attempt_id = p_attempt_id
    AND expires_at > pg_catalog.clock_timestamp();

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_checkout_attempt_for_id(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.acquire_checkout_attempt_for_id(uuid) TO authenticated;
