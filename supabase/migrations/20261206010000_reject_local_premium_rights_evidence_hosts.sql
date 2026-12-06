-- Align database-level rights gates with the application validator.
-- Premium rights evidence must use a public DNS hostname, not localhost,
-- private/internal hostnames, literal IP addresses, credentials or ports.

CREATE OR REPLACE FUNCTION public.is_safe_public_https_evidence_url(p_url text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $function$
DECLARE
  normalized_url text;
  host text;
BEGIN
  IF p_url IS NULL OR BTRIM(p_url) = '' THEN
    RETURN false;
  END IF;

  normalized_url := LOWER(BTRIM(p_url));
  host := SUBSTRING(normalized_url FROM '^https://([^/?#]+)');

  IF host IS NULL OR host = '' THEN
    RETURN false;
  END IF;

  -- A colon excludes ports and IPv6 literals; @ excludes user-info.
  IF POSITION(':' IN host) > 0 OR POSITION('@' IN host) > 0 THEN
    RETURN false;
  END IF;

  -- Reject decimal/octal-style numeric host forms as well as IPv4 literals.
  IF host ~ '^[0-9.]+$' THEN
    RETURN false;
  END IF;

  IF host ~ '(^|\\.)localhost$'
    OR host ~ '(^|\\.)local$'
    OR host ~ '(^|\\.)internal$' THEN
    RETURN false;
  END IF;

  -- Require a fully-qualified DNS-style hostname with at least two labels.
  IF LENGTH(host) > 253
    OR host !~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+[a-z0-9]([a-z0-9-]*[a-z0-9])?$' THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM UNNEST(STRING_TO_ARRAY(host, '.')) AS labels(value)
    WHERE LENGTH(value) > 63
  ) THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.is_safe_public_https_evidence_url(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_safe_public_https_evidence_url(text) TO anon, authenticated;

-- Prevent an administrator client from writing a Premium row with a fake,
-- private or otherwise malformed evidence endpoint even if it bypasses the UI.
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
            FROM JSONB_ARRAY_ELEMENTS(
              CASE WHEN JSONB_TYPEOF(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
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
              FROM JSONB_ARRAY_ELEMENTS(
                CASE WHEN JSONB_TYPEOF(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
              ) AS audio_track(value)
              WHERE BTRIM(audio_track.value->>'url') ~* '^https://[a-z0-9]'
            )
          )
        )
        AND content_metadata->>'commercial_reuse_permitted' = 'true'
        AND LENGTH(BTRIM(content_metadata->>'commercial_reuse_basis')) >= 40
        AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
        AND (
          public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
          OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
          OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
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
          (NULLIF(BTRIM(video_url), '') IS NULL OR BTRIM(video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(fallback_video_url), '') IS NULL OR BTRIM(fallback_video_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(audio_url), '') IS NULL OR BTRIM(audio_url) ~* '^https://[a-z0-9]')
          AND (NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL OR BTRIM(content_metadata->>'external_embed_url') ~* '^https://[a-z0-9]')
          AND NOT EXISTS (
            SELECT 1
            FROM JSONB_ARRAY_ELEMENTS(
              CASE WHEN JSONB_TYPEOF(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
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
              FROM JSONB_ARRAY_ELEMENTS(
                CASE WHEN JSONB_TYPEOF(audio_tracks) = 'array' THEN audio_tracks ELSE '[]'::jsonb END
              ) AS audio_track(value)
              WHERE BTRIM(audio_track.value->>'url') ~* '^https://[a-z0-9]'
            )
          )
        )
        AND content_metadata->>'commercial_reuse_permitted' = 'true'
        AND LENGTH(BTRIM(content_metadata->>'commercial_reuse_basis')) >= 40
        AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
        AND (
          public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
          OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
          OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
        )
      )
    )
  );

-- Anonymous and non-admin reads must apply exactly the same rule. An admin
-- retains access to review records with incomplete or rejected evidence.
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
        public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
        OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
        OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
      )
      AND (
        NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL
        OR public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
      )
      AND (
        NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL
        OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
      )
      AND (
        NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL
        OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
      )
      AND NULLIF(BTRIM(content_metadata->>'rights_review_note'), '') IS NULL
      AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_review_note'), '') IS NULL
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
          public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
          OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
          OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'license_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'license_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'rights_evidence_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
        )
        AND (
          NULLIF(BTRIM(content_metadata->>'source_page_url'), '') IS NULL
          OR public.is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
        )
        AND NULLIF(BTRIM(content_metadata->>'rights_review_note'), '') IS NULL
        AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_review_note'), '') IS NULL
      )
    )
  );
