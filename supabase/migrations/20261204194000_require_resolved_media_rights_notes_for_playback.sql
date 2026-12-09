-- Keep media with explicitly unresolved rights review notes out of
-- non-admin playback. A documented commercial_reuse_basis is not enough when
-- the same record still says to confirm ownership, first publication, music,
-- or restoration rights before commercial exploitation.
-- Reader-only rows remain available; administrator review remains available.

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
    AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
    AND (
      COALESCE(content_metadata->>'license_url', '') LIKE 'https://%'
      OR COALESCE(content_metadata->>'rights_evidence_url', '') LIKE 'https://%'
      OR COALESCE(content_metadata->>'source_page_url', '') LIKE 'https://%'
    )
    AND NULLIF(BTRIM(content_metadata->>'rights_review_note'), '') IS NULL
    AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_review_note'), '') IS NULL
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
      AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
      AND (
        COALESCE(content_metadata->>'license_url', '') LIKE 'https://%'
        OR COALESCE(content_metadata->>'rights_evidence_url', '') LIKE 'https://%'
        OR COALESCE(content_metadata->>'source_page_url', '') LIKE 'https://%'
      )
      AND NULLIF(BTRIM(content_metadata->>'rights_review_note'), '') IS NULL
      AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_review_note'), '') IS NULL
    )
  )
);
