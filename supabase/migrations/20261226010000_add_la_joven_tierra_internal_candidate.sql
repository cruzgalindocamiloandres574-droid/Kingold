-- Internal-only candidate. The author and Commons page confirm CC BY-SA 4.0,
-- Spanish-language categorization, 1080p/720p transcodes and Mexican setting.
-- Do not publish or attach media URLs until the spoken audio is independently
-- sampled and classified as Latin American Spanish.
INSERT INTO public.movies (
  title, synopsis, genre, release_year, runtime_minutes, duration, published,
  creator, license, credit, status, country_codes, catalog_source, content_type,
  video_url, fallback_video_url, audio_url, original_language, audio_languages,
  has_latin_spanish, subtitle_tracks, content_metadata, requires_premium
)
VALUES (
  'La joven tierra',
  'Cortometraje documental ambientado en Puebla, México. Una joven maestra comparte su experiencia de trabajo colectivo, ayuda mutua y lucha cotidiana por la equidad.',
  'Documental · Comunidad · Cultura · México',
  2012,
  12,
  '11 min 39 s',
  false,
  'Ehécatl Cabrera',
  'CC BY-SA 4.0',
  'La joven tierra (2012), Ehécatl Cabrera, CC BY-SA 4.0. Se debe atribuir al autor, enlazar la licencia e indicar cualquier modificación; las adaptaciones deben conservar ShareAlike.',
  'soon',
  ARRAY['MX']::text[],
  'https://commons.wikimedia.org/wiki/File:La_joven_tierra.webm',
  'short',
  NULL,
  NULL,
  NULL,
  'es',
  ARRAY[]::text[],
  false,
  '[]'::jsonb,
  jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'La página del archivo de Wikimedia Commons identifica a Ehécatl Cabrera como autor y declara que él mismo publica la obra bajo CC BY-SA 4.0. Esta licencia permite compartir y adaptar, incluso con fines comerciales, con atribución, enlace a la licencia e indicación de cambios; las adaptaciones deben aplicar la misma licencia o una compatible.',
    'commercial_reuse_review_note', NULL,
    'license_basis', 'Declaración directa del titular del derecho en la página del archivo de Wikimedia Commons.',
    'license_url', 'https://creativecommons.org/licenses/by-sa/4.0/legalcode',
    'rights_evidence_url', 'https://commons.wikimedia.org/wiki/File:La_joven_tierra.webm',
    'source_page_url', 'https://commons.wikimedia.org/wiki/File:La_joven_tierra.webm',
    'catalog_provider', 'wikimedia_commons',
    'catalog_availability', 'source_pending',
    'rights_review_status', 'verified_open_license',
    'rights_review_note', NULL,
    'attribution_required', true,
    'attribution_requirement', 'Atribuir a Ehécatl Cabrera; enlazar CC BY-SA 4.0 e indicar cualquier modificación. Las adaptaciones deben mantenerse bajo CC BY-SA 4.0 o una licencia compatible. No sugerir respaldo del autor a NOIR VAULT.',
    'candidate_media_source_url', 'https://upload.wikimedia.org/wikipedia/commons/5/5e/La_joven_tierra.webm',
    'candidate_media_1080p_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5e/La_joven_tierra.webm/La_joven_tierra.webm.1080p.vp9.webm',
    'candidate_media_720p_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/5e/La_joven_tierra.webm/La_joven_tierra.webm.720p.vp9.webm',
    'candidate_media_format', 'WebM VP9/Opus',
    'candidate_media_resolution', '1920x1080',
    'candidate_media_duration_seconds', 699,
    'candidate_media_size_bytes', 33150000,
    'candidate_stream_profiles', jsonb_build_array(
      jsonb_build_object('resolution','1080p','bitrate','2.11 Mbps','status','Commons transcode completed'),
      jsonb_build_object('resolution','720p','bitrate','1.66 Mbps','status','Commons transcode completed'),
      jsonb_build_object('resolution','480p','bitrate','1.05 Mbps','status','Commons transcode completed')
    ),
    'language_verification_status', 'pending_audio_sample_review',
    'source_language_evidence', 'Wikimedia Commons categorizes the file under Videos in Spanish. The film is set in Puebla, Mexico and the Spanish description identifies its Mexican subject and author. The spoken regional variety has not yet been independently sampled; do not assert verified es-MX or Latin Spanish audio.',
    'audio_language_candidate', 'es-MX',
    'subtitle_verification_status', 'no_verified_subtitle_track',
    'subtitle_review_note', 'The TimedText page has no existing subtitle track. Do not advertise subtitles until a complete track is independently found and checked.',
    'playback_verification_status', 'pending_mobile_player_and_range_test',
    'playback_review_note', 'Commons lists completed VP9 1080p and 720p transcodes. Direct URLs remain in internal candidate metadata only until HTTP range responses and playback compatibility are checked.',
    'candidate_status', 'internal_only_pending_audio_verification'
  ),
  false
)
ON CONFLICT (title) DO NOTHING;
