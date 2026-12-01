-- Keep audio without a verified commercial reuse basis off NOIR VAULT's player.
-- The catalogue can still surface the record and link visitors to the original source.
-- No media file is copied, embedded, or streamed by this change.
UPDATE public.movies
SET
  audio_url = NULL,
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'external_link_only', true,
    'playback_mode', 'external_link_only',
    'external_platform', CASE
      WHEN reader_url LIKE 'https://www.nasa.gov/%' THEN 'NASA'
      WHEN reader_url LIKE 'https://openaudiobooks.org/%' THEN 'Open Audiobooks'
      WHEN reader_url LIKE 'https://commons.wikimedia.org/%' THEN 'Wikimedia Commons'
      ELSE 'External source'
    END,
    'playback_note', 'La escucha se realiza en el sitio de la fuente original; NOIR VAULT no aloja ni reproduce este archivo.'
  )
WHERE content_type IN ('podcast', 'audiobook')
  AND published IS TRUE
  AND status = 'available'
  AND audio_url IS NOT NULL
  AND video_url IS NULL
  AND fallback_video_url IS NULL
  AND (audio_tracks IS NULL OR audio_tracks = '[]'::jsonb)
  AND NULLIF(BTRIM(content_metadata->>'external_embed_url'), '') IS NULL
  AND (
    reader_url LIKE 'https://www.nasa.gov/podcasts/%'
    OR reader_url LIKE 'https://openaudiobooks.org/books/%'
    OR reader_url LIKE 'https://commons.wikimedia.org/wiki/File:%'
  );
