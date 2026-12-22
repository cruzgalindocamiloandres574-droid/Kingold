-- Register Las Bestias as an internal candidate only.
-- The UBA audiovisual catalogue and the full-film upload both state CC BY-SA 4.0,
-- but the uploader's authority and the exact Spanish audio/caption tracks still
-- need final verification. Keep all playback fields inactive and unpublished.
INSERT INTO public.movies (
  title, synopsis, genre, release_year, runtime_minutes, duration, published,
  creator, license, credit, status, country_codes, catalog_source, content_type,
  video_url, audio_url, original_language, audio_languages, has_latin_spanish,
  subtitle_tracks, content_metadata, requires_premium
)
VALUES (
  'Las Bestias',
  'Thriller argentino en el que Amalia encuentra a un joven sordo viviendo en el bosque detrás de su casa. Cuando aparece otro hombre buscándolo, decide ocultarlo sin saber si está en peligro ni quién es realmente el desconocido.',
  'Suspenso · Thriller',
  2015,
  107,
  '1 h 47 min',
  false,
  'Leo Basilico, Nicolás Longinotti y Pablo Rodríguez Pandolfi.',
  'CC BY-SA 4.0 (declaración de fuente; revisión pendiente)',
  'Las Bestias (2015), dirección, guion y producción general: Leo Basilico, Nicolás Longinotti y Pablo Rodríguez Pandolfi. Reparto: Yanina Martino, Carlos Reynoso y Matías Corradino. Licencia declarada por las fuentes: Creative Commons Atribución-CompartirIgual 4.0.',
  'soon',
  ARRAY['AR']::text[],
  'https://www.youtube.com/watch?v=pjdyQvwFJ8I',
  'movie',
  NULL,
  NULL,
  NULL,
  ARRAY[]::text[],
  false,
  '[]'::jsonb,
  jsonb_build_object(
    'catalog_availability', 'source_pending',
    'catalog_provider', 'uba_audiovisual_catalog_and_full_film_youtube',
    'source_page_url', 'https://catalogodiys.wordpress.com/tag/campos-trilnick/',
    'rights_evidence_url', 'https://catalogodiys.wordpress.com/tag/campos-trilnick/',
    'rights_review_status', 'pending_uploader_authorization_review',
    'rights_review_note', 'El catálogo audiovisual de Diseño de Imagen y Sonido de la UBA atribuye la película a Leo Basilico, Nicolás Longinotti y Pablo Rodríguez Pandolfi y declara CC BY-SA 4.0. La publicación del largometraje completo en YouTube por Gratingrado repite esa licencia. Falta confirmar de forma independiente que el canal que aloja la copia completa está autorizado por los titulares de derechos y que los derechos de todos los componentes incluidos están cubiertos.',
    'license_url', 'https://creativecommons.org/licenses/by-sa/4.0/',
    'license_basis', 'La cátedra de Diseño de Imagen y Sonido de la UBA y la descripción del video completo declaran CC BY-SA 4.0; el alcance sobre la copia alojada por el canal y todos sus componentes queda pendiente de corroboración.',
    'commercial_reuse_permitted', false,
    'commercial_reuse_review_note', 'No habilitar reutilización comercial en NOIR VAULT hasta confirmar la procedencia/autorización de la copia y el alcance de la licencia sobre la película completa.',
    'external_embed_url', 'https://www.youtube-nocookie.com/embed/pjdyQvwFJ8I',
    'playback_mode', 'youtube_embed_pending_rights_and_language_review',
    'attribution_required', true,
    'attribution_requirement', 'Si se confirma la licencia, atribuir a Leo Basilico, Nicolás Longinotti y Pablo Rodríguez Pandolfi; enlazar CC BY-SA 4.0 e indicar cualquier modificación. No sugerir respaldo de los creadores a NOIR VAULT.',
    'language_verification_status', 'pending_full_playback_audio_review',
    'audio_language_verification_status', 'pending',
    'language_review_note', 'La ficha audiovisual y el reparto corresponden a una producción argentina, y la publicación afirma que la película está en español. Falta escuchar y confirmar el audio del largometraje completo antes de catalogarlo como es-AR o español latino.',
    'subtitle_verification_status', 'uploader_claimed_spanish_sdh_captions_pending_track_review',
    'subtitle_source_page_url', 'https://www.youtube.com/watch?v=pjdyQvwFJ8I',
    'subtitle_review_note', 'La descripción del video declara subtítulos en español para personas sordas e inglés, pero no se ha obtenido ni inspeccionado una pista SRT/VTT completa ni comprobado su sincronización durante los 107 minutos.',
    'candidate_duration_minutes', 107,
    'candidate_country', 'Argentina'
  ),
  false
)
ON CONFLICT (title) DO NOTHING;