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
        AND (
          COALESCE(video_url, '') LIKE 'https://%'
          OR COALESCE(fallback_video_url, '') LIKE 'https://%'
          OR COALESCE(audio_url, '') LIKE 'https://%'
          OR COALESCE(content_metadata->>'external_embed_url', '') LIKE 'https://%'
          OR CASE
            WHEN jsonb_typeof(audio_tracks) = 'array' THEN EXISTS (
              SELECT 1
              FROM jsonb_array_elements(audio_tracks) AS audio_track(value)
              WHERE audio_track.value->>'url' LIKE 'https://%'
            )
            ELSE false
          END
        )
        AND content_metadata->>'commercial_reuse_permitted' = 'true'
        AND length(BTRIM(content_metadata->>'commercial_reuse_basis')) >= 40
        AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
        AND (
          content_metadata->>'license_url' LIKE 'https://%'
          OR content_metadata->>'rights_evidence_url' LIKE 'https://%'
          OR content_metadata->>'source_page_url' LIKE 'https://%'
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
        AND (
          COALESCE(video_url, '') LIKE 'https://%'
          OR COALESCE(fallback_video_url, '') LIKE 'https://%'
          OR COALESCE(audio_url, '') LIKE 'https://%'
          OR COALESCE(content_metadata->>'external_embed_url', '') LIKE 'https://%'
          OR CASE
            WHEN jsonb_typeof(audio_tracks) = 'array' THEN EXISTS (
              SELECT 1
              FROM jsonb_array_elements(audio_tracks) AS audio_track(value)
              WHERE audio_track.value->>'url' LIKE 'https://%'
            )
            ELSE false
          END
        )
        AND content_metadata->>'commercial_reuse_permitted' = 'true'
        AND length(BTRIM(content_metadata->>'commercial_reuse_basis')) >= 40
        AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
        AND (
          content_metadata->>'license_url' LIKE 'https://%'
          OR content_metadata->>'rights_evidence_url' LIKE 'https://%'
          OR content_metadata->>'source_page_url' LIKE 'https://%'
        )
      )
    )
  );