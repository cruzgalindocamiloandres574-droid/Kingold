-- Promote the already-vetted Wikimedia Chile microdocumentary after
-- mobile playback, multi-point Spanish-audio, and exact license checks.
-- This Commons version is explicitly the no-music/no-subtitle edit, licensed
-- by its creators under CC BY-SA 4.0.

UPDATE public.movies
SET
  synopsis = 'Microdocumental sobre la comunidad Wikimedia Chile, realizado en el marco de la celebración de sus 15 años y los 25 años de Wikipedia. Esta versión fue publicada sin música ni subtítulos para facilitar su reutilización.',
  genre = 'Microdocumental · Cultura digital · Conocimiento libre · Chile',
  release_year = 2026,
  duration = '12 min 34 s',
  runtime_minutes = 13,
  poster_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/960px-Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.jpg',
  video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.1080p.vp9.webm',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.480p.vp9.webm',
  creator = 'Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile',
  license = 'CC BY-SA 4.0',
  credit = 'Historias de conocimiento libre (2026), realizado por Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile. Archivo original publicado bajo Creative Commons Atribución-CompartirIgual 4.0.',
  published = true,
  status = 'available',
  original_language = 'es',
  audio_languages = ARRAY['es']::text[],
  has_latin_spanish = true,
  subtitle_tracks = '[]'::jsonb,
  content_metadata =
    (COALESCE(content_metadata, '{}'::jsonb)
      - 'playback_review_note'
      - 'candidate_status'
      - 'candidate_media_url'
      - 'candidate_media_format'
      - 'candidate_media_resolution'
      - 'candidate_media_size_bytes'
      - 'candidate_media_duration_seconds')
    || jsonb_build_object(
      'commercial_reuse_permitted', true,
      'commercial_reuse_basis', 'La página de Wikimedia Commons identifica a Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile como autores y declara que la versión sin música ni subtítulos se publica bajo CC BY-SA 4.0. La licencia permite compartir y adaptar, incluso con fines comerciales, con atribución, enlace a la licencia e indicación de cambios. Si se publica una adaptación, debe respetarse ShareAlike. NOIR VAULT transmite la obra sin modificar.',
      'license_basis', 'Declaración explícita del titular en la página de Wikimedia Commons: “I, the copyright holder of this work, hereby publish this work under CC BY-SA 4.0”. La ficha identifica los créditos y a Wikimedia Chile como fuente.',
      'license_url', 'https://creativecommons.org/licenses/by-sa/4.0/',
      'rights_evidence_url', 'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
      'source_page_url', 'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
      'catalog_provider', 'wikimedia_commons',
      'playback_mode', 'wikimedia_commons_vp9_1080p_with_480p_fallback',
      'rights_review_status', 'verified_open_license',
      'rights_review_note', NULL,
      'commercial_reuse_review_note', NULL,
      'attribution_required', true,
      'attribution_text', 'Historias de conocimiento libre (2026), Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile, CC BY-SA 4.0.',
      'attribution_requirement', 'Atribuir a Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile; enlazar CC BY-SA 4.0 e indicar cambios. Si se distribuye una adaptación, debe conservarse la misma licencia o una compatible. No sugerir respaldo de los autores a NOIR VAULT.',
      'direct_media_host', 'Wikimedia Commons',
      'direct_media_source_page_url', 'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
      'direct_media_source_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.1080p.vp9.webm',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.1080p.vp9.webm',
      'direct_media_file_format', 'WebM VP9/Opus',
      'direct_media_codec', 'VP9',
      'direct_media_audio_codec', 'Opus stereo, 48 kHz',
      'direct_media_resolution', '1920x1080',
      'direct_media_file_size_bytes', 295792380,
      'direct_media_duration_seconds', 753.867,
      'direct_media_bitrate_bits_per_second', 3138934,
      'fallback_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/4/4a/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm/Historias_de_conocimiento_libre_%28sin_m%C3%BAsica_ni_subt%C3%ADtulos%29.webm.480p.vp9.webm',
      'fallback_media_resolution', '854x480',
      'fallback_media_file_size_bytes', 79015170,
      'language_verification_status', 'verified_original_spanish_audio_latin_region',
      'language_verification_note', 'La página de Commons clasifica la obra como video en español y describe una producción de Wikimedia Chile. Tres muestras de audio separadas (25 s, 240 s y 660 s) fueron detectadas como español por Whisper Base con probabilidades 0.942, 0.944 y 0.917, respectivamente. El modelo detecta idioma, no acento; por eso el audio se registra como español latino general y no se afirma una identificación automática de variante regional.',
      'audio_language_verification_method', 'Wikimedia Commons Spanish video category plus Whisper Base language detection and transcription of three separated audio samples across the 12m34 source.',
      'subtitle_verification_status', 'source_version_without_subtitles',
      'subtitle_review_note', 'El propio título y la descripción de la fuente especifican versión sin música ni subtítulos. No se declara ni se adjunta ninguna pista de subtítulos.',
      'playback_verification_status', 'verified_mobile_chromium_1080p_and_480p',
      'playback_verification_note', 'Prueba directa con Chromium móvil: el flujo VP9 1080p y su variante 480p cargaron y reprodujeron; el tiempo avanzó, readyState 4, sin error multimedia ni errores de consola. Ambos flujos respondieron HTTP 206 a solicitudes Range. El original Commons es AV1/Opus 1920x1080; se selecciona el transcode VP9 1080p por compatibilidad observada con Chromium móvil.',
      'poster_source_url', 'https://commons.wikimedia.org/wiki/File:Historias_de_conocimiento_libre_(sin_m%C3%BAsica_ni_subt%C3%ADtulos).webm',
      'poster_credit', 'Fotograma oficial de Historias de conocimiento libre (2026), Wikimedia Chile, CC BY-SA 4.0.',
      'catalog_candidate_status', 'verified_and_published'
    )
WHERE id = '2a7a9709-a665-494e-a572-a7f6085d302a';
