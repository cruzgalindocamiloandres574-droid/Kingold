-- Keep Tears of Steel out of the published/available catalogue until
-- soundtrack, performer/portrait and other third-party component rights are
-- reviewed for the exact film and its intended commercial streaming use.
--
-- Preserve the original media URL only as private admin review evidence.
-- The public player fields are cleared so this record cannot accidentally
-- become playable simply because an admin changes its publication status.

UPDATE public.movies AS movie
SET
  published = false,
  status = 'soon',
  requires_premium = false,
  license = 'Pendiente de verificación',
  video_url = NULL,
  fallback_video_url = NULL,
  audio_url = NULL,
  audio_tracks = '[]'::jsonb,
  content_metadata = COALESCE(movie.content_metadata, '{}'::jsonb)
    || jsonb_strip_nulls(jsonb_build_object(
      'catalog_availability', 'source_pending',
      'rights_review_video_source_url',
        COALESCE(
          NULLIF(BTRIM(movie.video_url), ''),
          movie.content_metadata->>'rights_review_video_source_url'
        ),
      'rights_review_note',
        'The official project lists Creative Commons licensing, but soundtrack/music and performer/portrait-image rights have not been verified for this exact film.',
      'commercial_reuse_review_note',
        'Keep unpublished and disable playback until soundtrack/music, performers/portraits and third-party components are reviewed and cleared for commercial streaming.'
    ))
WHERE upper(BTRIM(movie.title)) = 'TEARS OF STEEL'
  AND NOT (
    movie.content_metadata->>'commercial_reuse_permitted' = 'true'
    AND length(BTRIM(COALESCE(movie.content_metadata->>'commercial_reuse_basis', ''))) >= 40
    AND NULLIF(BTRIM(movie.content_metadata->>'license_basis'), '') IS NOT NULL
    AND (
      COALESCE(movie.content_metadata->>'license_url', '') LIKE 'https://%'
      OR COALESCE(movie.content_metadata->>'rights_evidence_url', '') LIKE 'https://%'
      OR COALESCE(movie.content_metadata->>'source_page_url', '') LIKE 'https://%'
    )
    AND NULLIF(BTRIM(movie.content_metadata->>'rights_review_note'), '') IS NULL
    AND NULLIF(BTRIM(movie.content_metadata->>'commercial_reuse_review_note'), '') IS NULL
  );
