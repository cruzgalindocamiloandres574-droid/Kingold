-- Keep Premium catalogue visibility and payment readiness on one database predicate.
-- This prevents checkout from accepting media that the member catalogue policy rejects.
-- The version column orders provider snapshots so delayed Mercado Pago webhooks cannot
-- overwrite newer pause, cancellation, or authorization states.

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS mercadopago_preapproval_version bigint;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'subscriptions_mercadopago_preapproval_version_nonnegative'
      AND conrelid = 'public.subscriptions'::regclass
  ) THEN
    ALTER TABLE public.subscriptions
      ADD CONSTRAINT subscriptions_mercadopago_preapproval_version_nonnegative
      CHECK (
        mercadopago_preapproval_version IS NULL
        OR mercadopago_preapproval_version >= 0
      );
  END IF;
END
$$;

COMMENT ON COLUMN public.subscriptions.mercadopago_preapproval_version IS
  'Latest Mercado Pago preapproval version observed by a canonical provider read; older webhook snapshots must not overwrite newer state.';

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

    -- Require at least one HTTPS rights-evidence URL with a nonempty host.
    AND (
      BTRIM(COALESCE(p_content_metadata->>'license_url', '')) ~* '^https://[a-z0-9]'
      OR BTRIM(COALESCE(p_content_metadata->>'rights_evidence_url', '')) ~* '^https://[a-z0-9]'
      OR BTRIM(COALESCE(p_content_metadata->>'source_page_url', '')) ~* '^https://[a-z0-9]'
    )

    -- Any populated evidence URL must also be HTTPS. Empty optional values are allowed.
    AND (
      NULLIF(BTRIM(p_content_metadata->>'license_url'), '') IS NULL
      OR BTRIM(p_content_metadata->>'license_url') ~* '^https://[a-z0-9]'
    )
    AND (
      NULLIF(BTRIM(p_content_metadata->>'rights_evidence_url'), '') IS NULL
      OR BTRIM(p_content_metadata->>'rights_evidence_url') ~* '^https://[a-z0-9]'
    )
    AND (
      NULLIF(BTRIM(p_content_metadata->>'source_page_url'), '') IS NULL
      OR BTRIM(p_content_metadata->>'source_page_url') ~* '^https://[a-z0-9]'
    )

    -- Every populated media URL must be HTTPS, including all audio tracks.
    AND (
      NULLIF(BTRIM(p_video_url), '') IS NULL
      OR BTRIM(p_video_url) ~* '^https://[a-z0-9]'
    )
    AND (
      NULLIF(BTRIM(p_fallback_video_url), '') IS NULL
      OR BTRIM(p_fallback_video_url) ~* '^https://[a-z0-9]'
    )
    AND (
      NULLIF(BTRIM(p_audio_url), '') IS NULL
      OR BTRIM(p_audio_url) ~* '^https://[a-z0-9]'
    )
    AND (
      NULLIF(BTRIM(p_external_embed_url), '') IS NULL
      OR BTRIM(p_external_embed_url) ~* '^https://[a-z0-9]'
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
        AND BTRIM(audio_track.value->>'url') !~* '^https://[a-z0-9]'
    )

    -- There must be at least one actual playable media source.
    AND (
      BTRIM(COALESCE(p_video_url, '')) ~* '^https://[a-z0-9]'
      OR BTRIM(COALESCE(p_fallback_video_url, '')) ~* '^https://[a-z0-9]'
      OR BTRIM(COALESCE(p_audio_url, '')) ~* '^https://[a-z0-9]'
      OR BTRIM(COALESCE(p_external_embed_url, '')) ~* '^https://[a-z0-9]'
      OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(p_audio_tracks) = 'array' THEN p_audio_tracks
            ELSE '[]'::jsonb
          END
        ) AS audio_track(value)
        WHERE BTRIM(COALESCE(audio_track.value->>'url', '')) ~* '^https://[a-z0-9]'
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

-- A SECURITY INVOKER RPC is called only by the server's service_role client.
-- It counts exactly the Premium entries that the restrictive member policy allows.
CREATE OR REPLACE FUNCTION public.count_checkout_eligible_premium_content()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $function$
  SELECT COUNT(*)::integer
  FROM public.movies AS movie
  WHERE movie.published IS TRUE
    AND movie.status = 'available'
    AND movie.requires_premium IS TRUE
    AND private.premium_media_is_eligible(
      movie.video_url,
      movie.fallback_video_url,
      movie.audio_url,
      movie.audio_tracks,
      movie.content_metadata->>'external_embed_url',
      movie.content_metadata
    );
$function$;

REVOKE ALL ON FUNCTION public.count_checkout_eligible_premium_content()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_checkout_eligible_premium_content()
  TO service_role;

-- Preserve the legacy no-media exception and free-title evidence rules.
-- Strict all-field HTTPS validation applies only to Premium entries.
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
        BTRIM(COALESCE(content_metadata->>'license_url', '')) ~* '^https://[a-z0-9]'
        OR BTRIM(COALESCE(content_metadata->>'rights_evidence_url', '')) ~* '^https://[a-z0-9]'
        OR BTRIM(COALESCE(content_metadata->>'source_page_url', '')) ~* '^https://[a-z0-9]'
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
        BTRIM(COALESCE(content_metadata->>'license_url', '')) ~* '^https://[a-z0-9]'
        OR BTRIM(COALESCE(content_metadata->>'rights_evidence_url', '')) ~* '^https://[a-z0-9]'
        OR BTRIM(COALESCE(content_metadata->>'source_page_url', '')) ~* '^https://[a-z0-9]'
      )
    )
  );
