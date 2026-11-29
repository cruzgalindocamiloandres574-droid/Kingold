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
BEGIN
  IF p_url IS NULL THEN
    RETURN false;
  END IF;

  v_url := BTRIM(p_url);
  IF v_url = '' OR v_url ~ '[[:space:]]' OR POSITION(chr(92) IN v_url) > 0 THEN
    RETURN false;
  END IF;

  -- The anchored authority pattern rejects userinfo, malformed hosts, empty
  -- ports, nonnumeric ports, and any authority delimiter other than / ? #.
  -- IDNs must be supplied as ASCII punycode; IPv6 literals are intentionally
  -- unsupported by this catalogue policy.
  v_parts := regexp_match(
    v_url,
    '^https://([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)(?::([0-9]+))?([/?#]|$)',
    'i'
  );
  IF v_parts IS NULL THEN
    RETURN false;
  END IF;

  v_host := v_parts[1];
  IF LENGTH(v_host) > 253 THEN
    RETURN false;
  END IF;

  v_labels := string_to_array(v_host, '.');
  FOREACH v_label IN ARRAY v_labels LOOP
    IF LENGTH(v_label) > 63 THEN
      RETURN false;
    END IF;
  END LOOP;

  -- WHATWG URL parsing treats a hostname whose final label parses as an IPv4
  -- number as an IPv4 candidate (including abbreviated forms such as 127.1).
  -- Reject candidates under this DNS-only policy, but allow digits in earlier
  -- labels and ordinary names such as cdn123.example.
  v_last_label := v_labels[array_length(v_labels, 1)];
  IF v_last_label ~ '^[1-9][0-9]*$'
    OR v_last_label ~ '^0[0-7]*$'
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~ '^0[0-7]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~* '^0x[0-9a-f]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~ '^0[0-7]*
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~ '^0[0-7]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~* '^0x[0-9a-f]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~* '^0x[0-9a-f]*
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~ '^0[0-7]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~* '^0x[0-9a-f]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~ '^0[0-7]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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

    OR v_last_label ~* '^0x[0-9a-f]*
  IF v_port IS NOT NULL THEN
    v_port := LTRIM(v_port, '0');
    IF v_port = '' THEN
      v_port := '0';
    END IF;
    IF LENGTH(v_port) > 5 OR v_port::integer > 65535 THEN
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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
    AND length(BTRIM(COALESCE(p_content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(p_content_metadata->>'license_basis'), '') IS NOT NULL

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
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(
        CASE
          WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
          ELSE '[]'::jsonb
        END
      ) AS audio_track(value)
      WHERE NULLIF(BTRIM(audio_track.value->>'url'), '') IS NOT NULL
        AND NOT private.is_valid_https_url(audio_track.value->>'url')
    )

    AND (
      private.is_valid_https_url(p_video_url)
      OR private.is_valid_https_url(p_fallback_video_url)
      OR private.is_valid_https_url(p_audio_url)
      OR private.is_valid_https_url(p_external_embed_url)
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE private.is_valid_https_url(audio_track.value->>'url')
      )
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
