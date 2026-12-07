-- PostgreSQL permissive SELECT policies combine with OR. The older
-- published-catalog policies therefore bypassed the newer permissive
-- commercial-rights policy. Add a RESTRICTIVE policy so every SELECT path
-- (including direct Supabase Data API access) must also satisfy this check.
-- Administrators retain review access; non-admins see metadata-only records
-- or playable media with affirmative commercial reuse evidence.

CREATE POLICY "Catalog rights gate for anon"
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
    AND NULLIF(btrim(content_metadata ->> 'external_embed_url'), '') IS NULL
  )
  OR
  (
    content_metadata ->> 'commercial_reuse_permitted' = 'true'
    AND NULLIF(btrim(content_metadata ->> 'commercial_reuse_basis'), '') IS NOT NULL
    AND NULLIF(btrim(content_metadata ->> 'license_basis'), '') IS NOT NULL
    AND (
      is_safe_public_https_evidence_url(content_metadata ->> 'license_url')
      OR is_safe_public_https_evidence_url(content_metadata ->> 'rights_evidence_url')
      OR is_safe_public_https_evidence_url(content_metadata ->> 'source_page_url')
    )
    AND (
      NULLIF(btrim(content_metadata ->> 'license_url'), '') IS NULL
      OR is_safe_public_https_evidence_url(content_metadata ->> 'license_url')
    )
    AND (
      NULLIF(btrim(content_metadata ->> 'rights_evidence_url'), '') IS NULL
      OR is_safe_public_https_evidence_url(content_metadata ->> 'rights_evidence_url')
    )
    AND (
      NULLIF(btrim(content_metadata ->> 'source_page_url'), '') IS NULL
      OR is_safe_public_https_evidence_url(content_metadata ->> 'source_page_url')
    )
    AND NULLIF(btrim(content_metadata ->> 'rights_review_note'), '') IS NULL
    AND NULLIF(btrim(content_metadata ->> 'commercial_reuse_review_note'), '') IS NULL
  )
);

CREATE POLICY "Catalog rights gate for authenticated"
ON public.movies
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (
  (SELECT private.is_admin())
  OR
  (
    (
      video_url IS NULL
      AND fallback_video_url IS NULL
      AND audio_url IS NULL
      AND (audio_tracks IS NULL OR audio_tracks = '[]'::jsonb)
      AND NULLIF(btrim(content_metadata ->> 'external_embed_url'), '') IS NULL
    )
    OR
    (
      content_metadata ->> 'commercial_reuse_permitted' = 'true'
      AND NULLIF(btrim(content_metadata ->> 'commercial_reuse_basis'), '') IS NOT NULL
      AND NULLIF(btrim(content_metadata ->> 'license_basis'), '') IS NOT NULL
      AND (
        is_safe_public_https_evidence_url(content_metadata ->> 'license_url')
        OR is_safe_public_https_evidence_url(content_metadata ->> 'rights_evidence_url')
        OR is_safe_public_https_evidence_url(content_metadata ->> 'source_page_url')
      )
      AND (
        NULLIF(btrim(content_metadata ->> 'license_url'), '') IS NULL
        OR is_safe_public_https_evidence_url(content_metadata ->> 'license_url')
      )
      AND (
        NULLIF(btrim(content_metadata ->> 'rights_evidence_url'), '') IS NULL
        OR is_safe_public_https_evidence_url(content_metadata ->> 'rights_evidence_url')
      )
      AND (
        NULLIF(btrim(content_metadata ->> 'source_page_url'), '') IS NULL
        OR is_safe_public_https_evidence_url(content_metadata ->> 'source_page_url')
      )
      AND NULLIF(btrim(content_metadata ->> 'rights_review_note'), '') IS NULL
      AND NULLIF(btrim(content_metadata ->> 'commercial_reuse_review_note'), '') IS NULL
    )
  )
);
