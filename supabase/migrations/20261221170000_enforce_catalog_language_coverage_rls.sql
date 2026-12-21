-- Enforce the catalogue language rule at the database boundary as well
-- as in the server route. These RESTRICTIVE policies combine with the existing
-- published/rights/subscription policies instead of replacing those safeguards.
-- Administrators retain access to every row for review and correction.
DROP POLICY IF EXISTS "Catalog language coverage for anon" ON public.movies;
CREATE POLICY "Catalog language coverage for anon"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO anon
USING (public.has_catalog_language_coverage(movies));

DROP POLICY IF EXISTS "Catalog language coverage for authenticated" ON public.movies;
CREATE POLICY "Catalog language coverage for authenticated"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  (SELECT private.is_admin())
  OR public.has_catalog_language_coverage(movies)
);

COMMENT ON POLICY "Catalog language coverage for anon" ON public.movies IS
  'Anonymous reads require Latin-American Spanish audio or complete verified Spanish subtitles; manga requires a Latin-American Spanish edition tag.';
COMMENT ON POLICY "Catalog language coverage for authenticated" ON public.movies IS
  'Non-admin authenticated reads require the catalogue language rule; administrators retain full review access.';
