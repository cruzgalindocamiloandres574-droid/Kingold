-- Require valid HTTPS hosts for Premium media and rights-evidence URLs.
-- This is an additive policy hardening migration. It does not change catalogue rows.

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
          (NULLIF(BTRIM(video_url), '') IS NULL OR BTRIM(video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(fallback_video_url), '') IS NULL OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(audio_url), '') IS NULL OR BTRIM(audio_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]')
          AND NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(
              CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
            ) AS audio_track(value)
            WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
              AND BTRIM(audio_track.value->>'url') !~* '^https://[a-z0-9]'
          )
          AND (
            BTRIM(video_url) ~* '^https://[a-z0-9]'
            OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]'
            OR BTRIM(audio_url) ~* '^https://[a-z0-9]'
            OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]'
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
              ) AS audio_track(value)
              WHERE BTRIM(audio_track.value->>'url') ~* '^https://[a-z0-9]'
            )
          )
        )
        AND content_metadata->>'commercial_reuse_permitted' = 'true'
        AND length(BTRIM(content_metadata->>'commercial_reuse_basis')) >= 40
        AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
        AND (
          BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]'
          OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]'
          OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]'
        )
        AND (NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL OR BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]')
        AND (NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]')
        AND (NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]')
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
          (NULLIF(BTRIM(video_url), '') IS NULL OR BTRIM(video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(fallback_video_url), '') IS NULL OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(audio_url), '') IS NULL OR BTRIM(audio_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]')
          AND NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(
              CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
            ) AS audio_track(value)
            WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
              AND BTRIM(audio_track.value->>'url') !~* '^https://[a-z0-9]'
          )
          AND (
            BTRIM(video_url) ~* '^https://[a-z0-9]'
            OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]'
            OR BTRIM(audio_url) ~* '^https://[a-z0-9]'
            OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]'
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
              ) AS audio_track(value)
              WHERE BTRIM(audio_track.value->>'url') ~* '^https://[a-z0-9]'
            )
          )
        )
        AND content_metadata->>'commercial_reuse_permitted' = 'true'
        AND length(BTRIM(content_metadata->>'commercial_reuse_basis')) >= 40
        AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
        AND (
          BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]'
          OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]'
          OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]'
        )
        AND (NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL OR BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]')
        AND (NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]')
        AND (NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]')
      )
    )
  );

DROP POLICY IF EXISTS "Playable media requires explicit commercial rights for anon" ON public.movies;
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
        BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]'
        OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]'
        OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]'
      )
      AND (NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL OR BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]')
      AND (NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]')
      AND (NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]')
      AND (
        requires_premium IS NOT TRUE
        OR (
          (NULLIF(BTRIM(video_url), '') IS NULL OR BTRIM(video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(fallback_video_url), '') IS NULL OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(audio_url), '') IS NULL OR BTRIM(audio_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]')
          AND NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(
              CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
            ) AS audio_track(value)
            WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
              AND BTRIM(audio_track.value->>'url') !~* '^https://[a-z0-9]'
          )
          AND (
            BTRIM(video_url) ~* '^https://[a-z0-9]'
            OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]'
            OR BTRIM(audio_url) ~* '^https://[a-z0-9]'
            OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]'
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
              ) AS audio_track(value)
              WHERE BTRIM(audio_track.value->>'url') ~* '^https://[a-z0-9]'
            )
          )
        )
      )
    )
  );

DROP POLICY IF EXISTS "Playable media requires explicit commercial rights for members" ON public.movies;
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
          BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]'
          OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]'
          OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]'
        )
        AND (NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL OR BTRIM(content_metadata->>'license_url') ~* '^https://[a-z0-9]')
        AND (NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL OR BTRIM(content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]')
        AND (NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL OR BTRIM(content_metadata->>'source_page_url') ~* '^https://[a-z0-9]')
        AND (
          requires_premium IS NOT TRUE
          OR (
            (NULLIF(BTRIM(video_url), '') IS NULL OR BTRIM(video_url) ~* '^https://[a-z0-9]')
            AND (NULLIF(BTRIM(fallback_video_url), '') IS NULL OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]')
            AND (NULLIF(BTRIM(audio_url), '') IS NULL OR BTRIM(audio_url) ~* '^https://[a-z0-9]')
            AND (NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]')
            AND NOT EXISTS (
              SELECT 1
              FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
              ) AS audio_track(value)
              WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
                AND BTRIM(audio_track.value->>'url') !~* '^https://[a-z0-9]'
            )
            AND (
              BTRIM(video_url) ~* '^https://[a-z0-9]'
              OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]'
              OR BTRIM(audio_url) ~* '^https://[a-z0-9]'
              OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]'
              OR EXISTS (
                SELECT 1
                FROM jsonb_array_elements(
                  CASE WHEN jsonb_typeof(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
                ) AS audio_track(value)
                WHERE BTRIM(audio_track.value->>'url') ~* '^https://[a-z0-9]'
              )
            )
          )
        )
      )
    )
  );

