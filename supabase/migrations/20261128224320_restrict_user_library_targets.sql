DROP POLICY IF EXISTS "Users add to own library" ON public.user_library;
CREATE POLICY "Users add to own library"
  ON public.user_library
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.movies AS m
      WHERE m.id = user_library.movie_id
        AND m.published = true
    )
  );
