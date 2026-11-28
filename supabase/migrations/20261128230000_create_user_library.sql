CREATE TABLE IF NOT EXISTS public.user_library (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_library_pkey PRIMARY KEY (user_id, movie_id)
);
COMMENT ON TABLE public.user_library IS 'Private member library: titles saved by an individual NOIR VAULT account.';
ALTER TABLE public.user_library ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_library FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.user_library TO authenticated;
DROP POLICY IF EXISTS "Users read own library" ON public.user_library;
CREATE POLICY "Users read own library" ON public.user_library FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users add to own library" ON public.user_library;
CREATE POLICY "Users add to own library" ON public.user_library FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.movies AS m WHERE m.id = user_library.movie_id AND m.published = true
  ));
DROP POLICY IF EXISTS "Users remove from own library" ON public.user_library;
CREATE POLICY "Users remove from own library" ON public.user_library FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
