-- Preserve HTTPS IPv6 rights-evidence URLs for free catalogue entries.
-- Premium media and Premium rights evidence continue using the stricter DNS-only
-- private.premium_media_is_eligible predicate.

CREATE OR REPLACE FUNCTION private.is_valid_https_evidence_url(p_url text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $function$
DECLARE
  v_url text;
  v_parts text[];
  v_address pg_catalog.inet;
BEGIN
  IF p_url IS NULL THEN
    RETURN false;
  END IF;

  v_url := BTRIM(p_url, E' \t\n\r\f');
  IF v_url = ''
    OR v_url ~ E'[\t\n\r\f]'
    OR POSITION(pg_catalog.chr(92) IN v_url) > 0
  THEN
    RETURN false;
  END IF;

  -- Preserve the existing free-title HTTPS evidence rule for DNS-style hosts.
  IF v_url ~* '^https://[a-z0-9]' THEN
    RETURN true;
  END IF;

  -- Additionally accept bracketed IPv6 literals, with an optional numeric port.
  v_parts := pg_catalog.regexp_match(
    v_url,
    '^https://\[([0-9a-f:.]+)\](?::([0-9]+))?([/?#]|$)',
    'i'
  );
  IF v_parts IS NULL THEN
    RETURN false;
  END IF;

  BEGIN
    v_address := v_parts[1]::pg_catalog.inet;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN false;
  END;

  IF pg_catalog.family(v_address) <> 6 OR pg_catalog.masklen(v_address) <> 128 THEN
    RETURN false;
  END IF;

  IF v_parts[2] IS NOT NULL THEN
    IF length(v_parts[2]) > 5 OR v_parts[2]::integer NOT BETWEEN 1 AND 65535 THEN
      RETURN false;
    END IF;
  END IF;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION private.is_valid_https_evidence_url(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_valid_https_evidence_url(text)
  TO anon, authenticated, service_role;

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
      requires_premium IS TRUE
      AND private.premium_media_is_eligible(
        video_url,
        fallback_video_url,
        audio_url,
        audio_tracks,
        content_metadata->>'external_embed_url',
        content_metadata
      )
    )
    OR (
      requires_premium IS NOT TRUE
      AND content_metadata->>'commercial_reuse_permitted' = 'true'
      AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_basis'), '') IS NOT NULL
      AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
      AND (
        private.is_valid_https_evidence_url(content_metadata->>'license_url')
        OR private.is_valid_https_evidence_url(content_metadata->>'rights_evidence_url')
        OR private.is_valid_https_evidence_url(content_metadata->>'source_page_url')
      )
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
      video_url IS NULL
      AND fallback_video_url IS NULL
      AND audio_url IS NULL
      AND (audio_tracks IS NULL OR audio_tracks = '[]'::jsonb)
      AND NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL
    )
    OR (
      requires_premium IS TRUE
      AND private.premium_media_is_eligible(
        video_url,
        fallback_video_url,
        audio_url,
        audio_tracks,
        content_metadata->>'external_embed_url',
        content_metadata
      )
    )
    OR (
      requires_premium IS NOT TRUE
      AND content_metadata->>'commercial_reuse_permitted' = 'true'
      AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_basis'), '') IS NOT NULL
      AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
      AND (
        private.is_valid_https_evidence_url(content_metadata->>'license_url')
        OR private.is_valid_https_evidence_url(content_metadata->>'rights_evidence_url')
        OR private.is_valid_https_evidence_url(content_metadata->>'source_page_url')
      )
    )
  );
