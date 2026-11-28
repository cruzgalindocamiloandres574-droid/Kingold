-- Defense in depth: a playable source must have both an explicit permission
-- flag and a non-empty, human-reviewed commercial reuse basis.
-- Reader-only records remain available because they do not contain internal
-- video, fallback video, audio tracks, or embedded media sources.

DROP POLICY IF EXISTS "Playable media requires explicit commercial rights for anon"
  ON public.movies;

CREATE POLICY "Playable media requires explicit commercial rights for anon"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO anon
USING (
  (
    video_url IS NULL
    AND fallback_video_url IS NULL
    AND audio_url IS NULL
    AND (audio_tracks IS NULL OR audio_tracks = '[]'::jsonb)
    AND NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL
  )
  OR (
    content_metadata->>'commercial_reuse_permitted' = 'true'
    AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_basis'), '') IS NOT NULL
  )
);

DROP POLICY IF EXISTS "Playable media requires explicit commercial rights for members"
  ON public.movies;

CREATE POLICY "Playable media requires explicit commercial rights for members"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  (SELECT private.is_admin())
  OR (
    (
      video_url IS NULL
      AND fallback_video_url IS NULL
      AND audio_url IS NULL
      AND (audio_tracks IS NULL OR audio_tracks = '[]'::jsonb)
      AND NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL
    )
    OR (
      content_metadata->>'commercial_reuse_permitted' = 'true'
      AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_basis'), '') IS NOT NULL
    )
  )
);
