-- Validate complete HTTPS authorities consistently for Premium media and rights URLs.
-- Policy: ASCII DNS hostnames only; no userinfo or IPv6 literals; optional decimal
-- ports are allowed only in the inclusive range 0..65535.
CREATE OR REPLACE FUNCTION private.is_valid_https_url(p_url text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $function$
DECLARE
  v_url text;
  v_parts text[];
  v_host text;
  v_labels text[];
  v_label text;
  v_last_label text;
  v_port text;
  v_port_number integer;
BEGIN
  IF p_url IS NULL THEN
    RETURN false;
  END IF;

  -- Trim outer whitespace while rejecting tabs/newlines inside the URL.
  -- Literal spaces in a path are accepted for legacy catalogue rows; browsers
  -- encode them when requesting the resource. Authority spaces still fail
  -- the anchored hostname pattern below.
  v_url := BTRIM(p_url, E' \t\n\r\f');
  IF v_url = '' OR v_url ~ E'[\t\n\r\f]' OR POSITION(chr(92) IN v_url) > 0 THEN
    RETURN false;
  END IF;

  -- The anchored authority pattern rejects userinfo, malformed hosts, empty
  -- ports, nonnumeric ports, and any authority delimiter other than / ? #.
  -- IDNs must be supplied as ASCII punycode; IPv6 literals are intentionally
  -- unsupported by this catalogue policy.
  v_parts := regexp_match(
    v_url,
    '^https://([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.?)(?::([0-9]+))?([/?#]|$)',
    'i'
  );
  IF v_parts IS NULL THEN
    RETURN false;
  END IF;

  v_host := regexp_replace(v_parts[1], '[.]$', '');
  IF LENGTH(v_host) > 253 THEN
    RETURN false;
  END IF;

  v_labels := string_to_array(v_host, '.');
  FOREACH v_label IN ARRAY v_labels LOOP
    IF LENGTH(v_label) > 63 THEN
      RETURN false;
    END IF;
  END LOOP;

  -- This catalogue intentionally supports ASCII DNS names only. Reject
  -- Punycode labels until IDNA validation is implemented end-to-end.
  IF EXISTS (SELECT 1 FROM unnest(v_labels) AS label WHERE label ~* '^xn--') THEN
    RETURN false;
  END IF;

  -- WHATWG URL parsing treats a hostname whose final label parses as an IPv4
  -- number as an IPv4 candidate (including abbreviated forms such as 127.1).
  -- Reject candidates under this DNS-only policy, but allow digits in earlier
  -- labels and ordinary names such as cdn123.example.
  v_last_label := v_labels[array_length(v_labels, 1)];
  IF v_last_label ~ '^[0-9]+$'
    OR v_last_label ~* '^0x[0-9a-f]*$'
  THEN
    RETURN false;
  END IF;

  v_port := v_parts[2];
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
      RETURN false;
    END IF;
    v_port_number := v_port::integer;
    -- Fetch blocks these ports in browser requests, so they cannot be counted
    -- as playable Premium sources even when a server accepts the TCP port.
    IF v_port_number = ANY (ARRAY[
      0, 1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53,
      69, 77, 79, 87, 95, 101, 102, 103, 104, 109, 110, 111, 113, 115, 117,
      119, 123, 135, 137, 139, 143, 161, 179, 389, 427, 465, 512, 513, 514,
      515, 526, 530, 531, 532, 540, 548, 554, 556, 563, 587, 601, 636, 989,
      990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061,
      6000, 6566, 6665, 6666, 6667, 6668, 6669, 6697, 10080
    ]::integer[]) THEN
      RETURN false;
    END IF;
  END IF;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION private.is_valid_https_url(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_valid_https_url(text)
  TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.premium_media_is_eligible(
  p_video_url text,
  p_fallback_video_url text,
  p_audio_url text,
  p_audio_tracks jsonb,
  p_external_embed_url text,
  p_content_metadata jsonb
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
SET search_path = ''
AS $function$
  SELECT COALESCE(
    p_content_metadata->>'commercial_reuse_permitted' = 'true'
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''), E' \t\n\r\f')) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis', E' \t\n\r\f'), '') IS NOT NULL

    AND (
      private.is_valid_https_url(p_content_metadata->>'license_url')
      OR private.is_valid_https_url(p_content_metadata->>'rights_evidence_url')
      OR private.is_valid_https_url(p_content_metadata->>'source_page_url')
    )

    AND (
      NULLIF(BTRIM(p_content_metadata->>'license_url'), '') IS NULL
      OR private.is_valid_https_url(p_content_metadata->>'license_url')
    )
    AND (
      NULLIF(BTRIM(p_content_metadata->>'rights_evidence_url'), '') IS NULL
      OR private.is_valid_https_url(p_content_metadata->>'rights_evidence_url')
    )
    AND (
      NULLIF(BTRIM(p_content_metadata->>'source_page_url'), '') IS NULL
      OR private.is_valid_https_url(p_content_metadata->>'source_page_url')
    )

    AND (
      NULLIF(BTRIM(p_video_url), '') IS NULL
      OR private.is_valid_https_url(p_video_url)
    )
    AND (
      NULLIF(BTRIM(p_fallback_video_url), '') IS NULL
      OR private.is_valid_https_url(p_fallback_video_url)
    )
    AND (
      NULLIF(BTRIM(p_audio_url), '') IS NULL
      OR private.is_valid_https_url(p_audio_url)
    )
    AND (
      NULLIF(BTRIM(p_external_embed_url), '') IS NULL
      OR private.is_valid_https_url(p_external_embed_url)
    )
    AND (p_audio_tracks IS NULL OR jsonb_typeof(p_audio_tracks) = 'array')
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE jsonb_typeof(audio_track.value) <> 'object'
        OR NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR (jsonb_typeof(p_audio_tracks) = 'array' AND private.is_valid_https_url(p_audio_tracks->0->>'url'))
    ),
    false
  );
$function$;

REVOKE ALL ON FUNCTION private.premium_media_is_eligible(
  text, text, text, jsonb, text, jsonb
) FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.premium_media_is_eligible(
  text, text, text, jsonb, text, jsonb
) TO anon, authenticated, service_role;
