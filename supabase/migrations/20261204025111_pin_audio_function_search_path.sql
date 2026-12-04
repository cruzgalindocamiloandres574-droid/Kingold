-- Keep function name resolution independent of the caller's session search_path.
-- This SQL function references only PostgreSQL built-ins, which remain available
-- from pg_catalog when the function search_path is empty.
ALTER FUNCTION public.has_playable_audio_track(public.movies)
  SET search_path = '';
