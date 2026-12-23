-- Internal candidate only: Commons stores VRT-confirmed CC BY-SA 4.0 permission.
-- The spoken language has not yet been independently verified, so do not publish
-- or connect a player until audio and subtitles are reviewed.
INSERT INTO public.movies (
  title, synopsis, genre, release_year, runtime_minutes, duration, published,
  creator, license, credit, status, country_codes, catalog_source, content_type,
  video_url, fallback_video_url, audio_url, original_language, audio_languages,
  has_latin_spanish, subtitle_tracks, content_metadata, requires_premium
)
VALUES (
  'RAGCYT – Dora Barrancos',
  'Entrevista documental realizada por la Red Argentina de Género, Ciencia y Tecnología a la historiadora Dora Barrancos, como parte de una serie audiovisual sobre mujeres científicas.',
  'Documental · Ciencia · Entrevista',
  2016,
  10,
  '9 min 55 s',
  false,
  'Red Argentina de Género, Ciencia y Tecnología (RAGCyT).',
  'CC BY-SA 4.0',
  'RAGCYT – Dora Barrancos (2016), Red Argentina de Género, Ciencia y Tecnología. Licencia Creative Commons Atribución-CompartirIgual 4.0 Internacional.',
  'soon',
  ARRAY['AR']::text[],
  'https://commons.wikimedia.org/wiki/File:RAGCYT_-_Dora_Barrancos.webm',
  'documentary',
  NULL,
  NULL,
  NULL,
  NULL,
  ARRAY[]::text[],
  false,
  '[]'::jsonb,
  jsonb_build_object(
    'commercial_reuse_permitted', true,
    'commercial_reuse_basis', 'La ficha de Wikimedia Commons indica que Wikimedia recibió un correo del titular del derecho autorizando la publicación bajo CC BY-SA 4.0. Un miembro del Volunteer Response Team revisó la correspondencia y la conservó en el archivo de permisos, ticket #2018052810012679. La licencia permite compartir y adaptar incluso con fines comerciales, con atribución y ShareAlike.',
    'commercial_reuse_review_note', NULL,
    'license_basis', 'Autorización archivada en el sistema VRT de Wikimedia, ticket #2018052810012679, revisada por un voluntario de VRT; la página del archivo muestra CC BY-SA 4.0.',
    'license_url', 'https://creativecommons.org/licenses/by-sa/4.0/',
    'rights_evidence_url', 'https://commons.wikimedia.org/wiki/File:RAGCYT_-_Dora_Barrancos.webm',
    'source_page_url', 'https://commons.wikimedia.org/wiki/File:RAGCYT_-_Dora_Barrancos.webm',
    'catalog_provider', 'wikimedia_commons_vrt',
    'catalog_availability', 'source_pending',
    'rights_review_status', 'verified_open_license',
    'rights_review_note', NULL,
    'attribution_required', true,
    'attribution_requirement', 'Atribuir a la Red Argentina de Género, Ciencia y Tecnología (RAGCyT), enlazar CC BY-SA 4.0 e indicar cualquier modificación. Cualquier adaptación debe respetar ShareAlike. No sugerir respaldo de la entrevistada o de RAGCyT a NOIR VAULT.',
    'candidate_media_url', 'https://upload.wikimedia.org/wikipedia/commons/d/d3/RAGCYT_-_Dora_Barrancos.webm',
    'candidate_media_format', 'WebM VP9/Opus',
    'candidate_media_resolution', '1920x1080',
    'candidate_media_duration_seconds', 594.589,
    'candidate_media_size_bytes', 79587261,
    'candidate_stream_profiles', jsonb_build_array(
      jsonb_build_object('resolution','1080p','bitrate','1.78 Mbps','status','Commons transcode completed'),
      jsonb_build_object('resolution','720p','bitrate','1.1 Mbps','status','Commons transcode completed'),
      jsonb_build_object('resolution','480p','bitrate','596 kbps','status','Commons transcode completed')
    ),
    'language_verification_status', 'pending_audio_review',
    'source_language_evidence', 'La ficha describe entrevistas a mujeres científicas, identifica a RAGCyT como autora y categoriza el archivo en Interviews in Argentina. Eso no basta para afirmar que toda la pista hablada esté en español; falta revisión de audio.',
    'audio_languages', jsonb_build_array(),
    'subtitle_verification_status', 'no_verified_spanish_subtitle_track',
    'subtitle_review_note', 'No se encontró una pista española TimedText en la ficha consultada. No anunciar subtítulos hasta comprobar una pista completa.',
    'playback_verification_status', 'pending_stream_and_mobile_player_review',
    'playback_review_note', 'La ficha ofrece el original y transcodificaciones 1080p, 720p y 480p. Falta probar respuesta HTTP Range y reproducción real antes de asignar URL de reproductor.',
    'candidate_status', 'internal_only_pending_audio_and_playback_review',
    'vrt_permission_ticket', '2018052810012679'
  ),
  false
)
ON CONFLICT (title) DO NOTHING;