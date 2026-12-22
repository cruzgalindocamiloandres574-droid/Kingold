-- Preserve Silvia as a private documentary candidate while provenance is reviewed.
-- The Commons file lists Spanish-language audio and CC BY 3.0, but its license
-- evidence is a historical YouTube upload; do not expose or stream it publicly yet.
INSERT INTO public.movies (
  title, synopsis, genre, release_year, runtime_minutes, duration, published,
  creator, license, credit, status, country_codes, catalog_source, content_type,
  video_url, audio_url, original_language, audio_languages, has_latin_spanish,
  subtitle_tracks, content_metadata, requires_premium
)
VALUES (
  'Silvia',
  'Documental argentino dirigido por Paula Kuschnir que reconstruye la vida de Silvia Suppo y su búsqueda de justicia.',
  'Documental · Historia · Derechos humanos',
  2014,
  67,
  '66 min',
  false,
  'Paula Kuschnir; Wayruro Comunicación Popular.',
  'CC BY 3.0',
  'Silvia (2014), documental de Paula Kuschnir / Wayruro Comunicación Popular. Licencia declarada: Creative Commons Atribución 3.0.',
  'soon',
  ARRAY['AR']::text[],
  'https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
  'documentary',
  NULL,
  NULL,
  'es',
  ARRAY['es']::text[],
  false,
  '[]'::jsonb,
  jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'La ficha de Wikimedia Commons identifica CC BY 3.0, licencia que permite reutilización comercial con atribución. La ficha indica que el video fue publicado originalmente en YouTube y que la licencia fue revisada el 8 de junio de 2019.',
    'license_url', 'https://creativecommons.org/licenses/by/3.0/',
    'rights_evidence_url', 'https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm',
    'source_page_url', 'https://www.youtube.com/watch?v=1h8wjUJyaN4',
    'external_embed_url', NULL,
    'playback_mode', 'pending_provenance_and_playback_review',
    'catalog_availability', 'source_pending',
    'rights_review_status', 'pending_source_provenance_review',
    'rights_review_note', 'La licencia CC BY 3.0 aparece en Wikimedia Commons y la ficha registra una revisión histórica del origen en YouTube. Antes de publicar, confirmar que la autorización cubre la obra completa y que no hay material de terceros excluido.',
    'attribution_required', true,
    'attribution_requirement', 'Atribuir a Paula Kuschnir y Wayruro Comunicación Popular; enlazar CC BY 3.0 e indicar modificaciones. No sugerir respaldo de los autores a NOIR VAULT.',
    'language_verification_status', 'source_listed_spanish_audio_pending_playback_review',
    'audio_language_verification_status', 'pending',
    'language_review_note', 'La ficha clasifica el archivo como video en español. Confirmar la pista de audio del archivo completo antes de habilitarlo.',
    'subtitle_verification_status', 'not_required_if_spanish_audio_confirmed',
    'catalog_provider', 'wikimedia_commons_candidate',
    'candidate_duration_minutes', 67,
    'candidate_quality', '720p source listed; full playback and quality review pending'
  ),
  false
)
ON CONFLICT (title) DO NOTHING;