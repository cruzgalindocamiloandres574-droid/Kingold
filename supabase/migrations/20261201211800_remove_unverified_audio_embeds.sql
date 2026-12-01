-- Do not expose third-party audio embeds without reviewed commercial rights.
-- Preserve the official source page as a link-only catalogue destination.
UPDATE public.movies
SET content_metadata = (COALESCE(content_metadata, '{}'::jsonb) - 'external_embed_url')
  || jsonb_build_object(
    'external_link_only', true,
    'playback_mode', 'external_link_only',
    'playback_note', 'Abre la página de la fuente original; NOIR VAULT no inserta ni reproduce el audio.'
  )
WHERE content_type IN ('podcast', 'audiobook')
  AND published IS TRUE
  AND status = 'available'
  AND reader_url LIKE 'https://%'
  AND audio_url IS NULL
  AND video_url IS NULL
  AND fallback_video_url IS NULL
  AND (audio_tracks IS NULL OR audio_tracks = '[]'::jsonb)
  AND NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NOT NULL
  AND content_metadata->>'external_link_only' = 'true';
