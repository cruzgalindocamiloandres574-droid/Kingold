-- Reconcile Silvia regardless of whether the database already contains an
-- older Wikidata-only row or the earlier private candidate seed was inserted
-- during a fresh migration chain. Always leave the candidate hidden and
-- non-playable until the full Latin-Spanish audio check is complete.
INSERT INTO public.movies (
  title, synopsis, genre, release_year, runtime_minutes, duration, published,
  creator, license, credit, status, country_codes, catalog_source, content_type,
  video_url, fallback_video_url, audio_url, original_language, audio_languages,
  has_latin_spanish, subtitle_tracks, content_metadata, requires_premium
)
VALUES (
  'Silvia',
  'Documental argentino dirigido por Paula Kuschnir que reconstruye la vida y la lucha por justicia de Silvia Suppo, militante social de Rafaela, Santa Fe.',
  'Documental · Memoria histórica · Derechos humanos',
  2015,
  67,
  '1 h 6 min 50 s',
  false,
  'Paula Kuschnir; producción: Wayruro Comunicación Popular.',
  'CC BY 3.0',
  'Silvia (2015), dirección: Paula Kuschnir; producción: Wayruro Comunicación Popular. Licencia CC BY 3.0.',
  'soon',
  ARRAY['AR']::text[],
  'https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
  'documentary',
  NULL,
  NULL,
  NULL,
  'es',
  ARRAY[]::text[],
  false,
  '[]'::jsonb,
  jsonb_build_object(
    'catalog_availability', 'source_pending',
    'catalog_provider', 'wikimedia_commons',
    'source_page_url', 'https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
    'rights_evidence_url', 'https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
    'original_source_url', 'https://www.youtube.com/watch?v=1h8wjUJyaN4',
    'original_source_channel', 'Paula Kuschnir / Wayruro Comunicación Popular',
    'original_source_channel_id', 'UC31zJlJndbGYKjxTMBk7lLg',
    'rights_review_status', 'verified_open_license',
    'rights_review_note', NULL,
    'license', 'CC BY 3.0',
    'license_url', 'https://creativecommons.org/licenses/by/3.0/',
    'license_basis', 'La página de Wikimedia Commons atribuye la obra a Paula Kuschnir de Wayruro Comunicación Popular, identifica como origen el canal de YouTube de Paula Kuschnir y registra una revisión de licencia realizada el 8 de junio de 2019 que confirmó CC BY 3.0.',
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'La copia archivada en Wikimedia Commons identifica al creador Paula Kuschnir y el canal original de la autora; la licencia CC BY 3.0 permite reutilización comercial con atribución, enlace a la licencia e indicación de cambios.',
    'commercial_reuse_review_note', NULL,
    'attribution_required', true,
    'attribution_requirement', 'Atribuir a Paula Kuschnir y Wayruro Comunicación Popular; enlazar CC BY 3.0 e indicar cualquier modificación. No sugerir respaldo de la directora o productora a NOIR VAULT.',
    'language_verification_status', 'pending_full_audio_review',
    'audio_language_verification_status', 'pending',
    'language_review_note', 'La ficha de Commons clasifica la obra como española y la producción es argentina. Aún no se han inspeccionado muestras de audio en distintos puntos del largometraje para verificar español latino rioplatense. No asignar es-AR ni habilitar publicación hasta completar esa comprobación.',
    'subtitle_verification_status', 'no_subtitle_track_listed',
    'subtitle_source_page_url', 'https://commons.wikimedia.org/wiki/TimedText:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
    'subtitle_review_note', 'La página TimedText de Commons ofrece crear una traducción nueva y no muestra pistas de subtítulos existentes. Si el audio no queda verificado como español latino, será necesario conseguir y validar una pista completa en español antes de publicarlo.',
    'playback_mode', 'pending_audio_language_and_stream_validation',
    'direct_media_source_page_url', 'https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
    'direct_media_resolution', '1280x720',
    'direct_media_file_format', 'WebM VP8/Vorbis (source); VP9 transcodes available',
    'transcode_status', 'Commons lists completed 720p and lower-resolution transcodes; direct player URL not yet validated.',
    'candidate_duration_seconds', 4010,
    'candidate_release_year', 2015,
    'candidate_production_year', 2014
  ),
  false
)
ON CONFLICT (title) DO UPDATE SET
  synopsis = EXCLUDED.synopsis,
  genre = EXCLUDED.genre,
  release_year = EXCLUDED.release_year,
  runtime_minutes = EXCLUDED.runtime_minutes,
  duration = EXCLUDED.duration,
  published = false,
  creator = EXCLUDED.creator,
  license = EXCLUDED.license,
  credit = EXCLUDED.credit,
  status = 'soon',
  country_codes = EXCLUDED.country_codes,
  catalog_source = EXCLUDED.catalog_source,
  content_type = 'documentary',
  video_url = NULL,
  fallback_video_url = NULL,
  audio_url = NULL,
  original_language = EXCLUDED.original_language,
  audio_languages = ARRAY[]::text[],
  has_latin_spanish = false,
  subtitle_tracks = '[]'::jsonb,
  content_metadata = EXCLUDED.content_metadata,
  requires_premium = false;

DO $verify$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.movies
    WHERE title = 'Silvia'
      AND content_type = 'documentary'
      AND published = false
      AND status = 'soon'
      AND video_url IS NULL
      AND fallback_video_url IS NULL
      AND audio_url IS NULL
      AND audio_languages = ARRAY[]::text[]
      AND has_latin_spanish = false
      AND subtitle_tracks = '[]'::jsonb
      AND content_metadata ->> 'rights_review_status' = 'verified_open_license'
      AND content_metadata ->> 'language_verification_status' = 'pending_full_audio_review'
  ) THEN
    RAISE EXCEPTION 'Silvia candidate reconciliation did not verify';
  END IF;
END
$verify$;
