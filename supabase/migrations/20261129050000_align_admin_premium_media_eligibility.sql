-- Keep administrator writes aligned with the same strict Premium eligibility
-- predicate used by member catalogue visibility and checkout readiness.
-- Free-title write behavior remains unchanged.
DROP POLICY IF EXISTS "Admins insert movies" ON public.movies;
CREATE POLICY "Admins insert movies"
  ON public.movies
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT private.is_admin())
    AND (
      requires_premium IS NOT TRUE
      OR (
        published IS TRUE
        AND status = 'available'
        AND private.premium_media_is_eligible(
          video_url,
          fallback_video_url,
          audio_url,
          audio_tracks,
          content_metadata->>'external_embed_url',
          content_metadata
        )
      )
    )
  );

DROP POLICY IF EXISTS "Admins update movies" ON public.movies;
CREATE POLICY "Admins update movies"
  ON public.movies
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK (
    (SELECT private.is_admin())
    AND (
      requires_premium IS NOT TRUE
      OR (
        published IS TRUE
        AND status = 'available'
        AND private.premium_media_is_eligible(
          video_url,
          fallback_video_url,
          audio_url,
          audio_tracks,
          content_metadata->>'external_embed_url',
          content_metadata
        )
      )
    )
  );
