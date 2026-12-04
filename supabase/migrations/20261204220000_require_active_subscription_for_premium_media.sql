-- Premium playback requires a current subscription entitlement at the
-- database boundary. Application/API filters are defense in depth only:
-- direct Supabase Data API reads must enforce the same restriction.
--
-- Metadata and media for non-Premium titles keep their existing rights policy.
-- Administrators retain access for catalog review and testing.

DROP POLICY IF EXISTS "Premium media requires active membership for anon"
  ON public.movies;

CREATE POLICY "Premium media requires active membership for anon"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO anon
USING (
  NOT COALESCE(requires_premium, false)
);

DROP POLICY IF EXISTS "Premium media requires active membership for members"
  ON public.movies;

CREATE POLICY "Premium media requires active membership for members"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  NOT COALESCE(requires_premium, false)
  OR (SELECT private.is_admin())
  OR EXISTS (
    SELECT 1
    FROM public.subscriptions AS subscription
    WHERE subscription.user_id = (SELECT auth.uid())
      AND subscription.status IN ('active', 'trialing')
      AND subscription.current_period_end > statement_timestamp()
  )
);
