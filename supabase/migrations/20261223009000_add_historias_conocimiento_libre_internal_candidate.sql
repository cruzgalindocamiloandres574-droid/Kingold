-- Keep this promising Spanish-language Commons microdocumentary internal until
-- its spoken regional variant and playback behavior have been independently checked.
-- Commons lists the file under Videos in Spanish and declares CC BY-SA 4.0.
-- The file title says "sin música ni subtítulos"; do not invent a subtitle track.
INSERT INTO public.movies (
  title, synopsis, genre, release_year, runtime_minutes, duration, published,
  creator, license, credit, status, country_codes, catalog_source, content_type,
  video_url, fallback_video_url, audio_url, original_language, audio_languages,
  has_latin_spanish, subtitle_tracks, content_metadata, requires_premium
)
VALUES (
  'Historias de conocimiento libre',
  'Microdocumental sobre la comunidad Wikimedia Chile, realizado en el marco de la celebración de sus 15 años y los 25 años de Wikipedia.',
  'Documental · Cultura digital · Conocimiento libre',
  2026,
  13,
  '12 min 34 s',
  false,
  'Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile.',
  'CC BY-SA 4.0',
  'Historias de conocimiento libre (2026), realizado por Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile. Archivo original publicado bajo Creative Commons Atribución-CompartirIgual 4.0.',
  'soon',
  ARRAY['CL']::text[],
  'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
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
    'commercial_reuse_basis', 'La página del archivo en Wikimedia Commons identifica a Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile como autores, declara que la obra se publica bajo CC BY-SA 4.0 y enlaza el texto legal. La licencia permite compartir y adaptar, incluso con fines comerciales, con atribución y ShareAlike.',
    'commercial_reuse_review_note', NULL,
    'license_basis', 'Declaración explícita de licencia CC BY-SA 4.0 en la página del archivo de Wikimedia Commons; la ficha identifica autores y a Wikimedia Chile como fuente.',
    'license_url', 'https://creativecommons.org/licenses/by-sa/4.0/legalcode',
    'rights_evidence_url', 'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
    'source_page_url', 'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
    'catalog_provider', 'wikimedia_commons',
    'catalog_availability', 'source_pending',
    'rights_review_status', 'verified_open_license',
    'rights_review_note', NULL,
    'attribution_required', true,
    'attribution_requirement', 'Atribuir a Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile; enlazar CC BY-SA 4.0 e indicar cualquier cambio. Cualquier adaptación debe respetar la condición ShareAlike. No sugerir respaldo de los autores a NOIR VAULT.',
    'candidate_media_url', 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm',
    'candidate_media_format', 'WebM AV1/Opus',
    'candidate_media_resolution', '1920x1080',
    'candidate_media_duration_seconds', 753.867,
    'candidate_media_size_bytes', 231270000,
    'language_verification_status', 'pending_regional_audio_review',
    'source_language_evidence', 'Wikimedia Commons categorizes the file under Videos in Spanish. The source is a Chilean production, but the regional spoken variant has not yet been independently listened to or confirmed; no es-CL audio track is asserted.',
    'audio_language_candidate', 'es',
    'subtitle_verification_status', 'not_available_source_file_has_no_subtitles',
    'subtitle_review_note', 'The file name and description explicitly identify this as the version without subtitles. Do not add or claim a Spanish subtitle track.',
    'playback_verification_status', 'pending_mobile_player_review',
    'playback_review_note', 'The original 1080p AV1/Opus file is 231 MB. Keep the media URL in internal metadata only until mobile playback and a suitable fallback rendition are tested.',
    'candidate_status', 'internal_only_pending_audio_and_mobile_playback_review'
  ),
  false
)
ON CONFLICT (title) DO NOTHING;