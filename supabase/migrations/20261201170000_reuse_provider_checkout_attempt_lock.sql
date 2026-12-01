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
  v_inserted_attempt_id uuid;
  v_existing_attempt_id uuid;
BEGIN
  IF v_user_id IS NULL OR p_attempt_id IS NULL THEN
    RETURN false;
  END IF;

  -- Remove only this user's expired lock before attempting the exact,
  -- server-supplied attempt ID. The primary key serializes competing providers.
  DELETE FROM public.checkout_attempts
  WHERE user_id = v_user_id
    AND expires_at <= pg_catalog.now();

  INSERT INTO public.checkout_attempts (user_id, attempt_id, expires_at)
  VALUES (v_user_id, p_attempt_id, pg_catalog.now() + interval '32 minutes')
  ON CONFLICT (user_id) DO NOTHING
  RETURNING attempt_id INTO v_inserted_attempt_id;

  IF v_inserted_attempt_id = p_attempt_id THEN
    RETURN true;
  END IF;

  -- Another request may already hold this exact attempt. Reuse it idempotently
  -- and extend its TTL; never reuse a lock owned by a different provider attempt.
  SELECT attempt_id
  INTO v_existing_attempt_id
  FROM public.checkout_attempts
  WHERE user_id = v_user_id
  FOR UPDATE;

  IF v_existing_attempt_id IS DISTINCT FROM p_attempt_id THEN
    RETURN false;
  END IF;

  UPDATE public.checkout_attempts
  SET expires_at = pg_catalog.now() + interval '32 minutes'
  WHERE user_id = v_user_id
    AND attempt_id = p_attempt_id;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_checkout_attempt_for_id(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.acquire_checkout_attempt_for_id(uuid) TO authenticated;
