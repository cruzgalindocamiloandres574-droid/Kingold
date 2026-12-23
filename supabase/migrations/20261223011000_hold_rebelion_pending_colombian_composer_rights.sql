-- Keep La rebelión de los estudiantes out of public playback until the
-- separately credited musical-composition and subscription-streaming scope are
-- documented for Colombia. The Commons page evidences a CC BY 3.0 upload by
-- director Indira Gironza, but also credits composition to Eliseo Benavides.
-- This is a precautionary evidence hold, not a finding that the source license
-- is invalid or that the work cannot be cleared later.
UPDATE public.movies
SET
  published = false,
  status = 'soon',
  license = 'CC BY 3.0 (película); autorización de música y alcance de suscripción pendientes',
  credit = 'La rebelión de los estudiantes (2014). Dirección: Indira Gironza; montaje: Carlos Téllez; cámara: Julián Hernández; sonido directo: Ana Paola Ángulo; composición musical: Eliseo Benavides. Fuente: Wikimedia Commons / YouTube. La atribución y la licencia declarada de la película se conservan; autorización de la composición musical y alcance comercial de streaming por suscripción en Colombia pendientes de documentación.',
  video_url = NULL,
  fallback_video_url = NULL,
  audio_url = NULL,
  content_metadata = (
    COALESCE(content_metadata, '{}'::jsonb)
      - 'license_url'
      - 'direct_media_file_reference_url'
      - 'direct_media_fallback_reference_url'
      - 'external_embed_url'
      - 'storage_path'
  ) || jsonb_build_object(
    'rights_review_prior_status', 'verified_open_license',
    'catalog_availability', 'rights_review',
    'local_rights_review', 'required',
    'rights_review_status', 'pending_colombian_composer_and_subscription_media_scope_review',
    'rights_review_note', 'Retirada preventivamente de reproducción pública, sin borrar la ficha ni los créditos. Wikimedia Commons acredita que el video fue publicado en YouTube bajo CC BY 3.0 y atribuye la obra a Indira Gironza; la misma ficha identifica una composición musical de Eliseo Benavides. La Ley 23 de 1982 de Colombia incluye al autor de la música entre los coautores de la obra cinematográfica (artículo 95), reconoce la titularidad patrimonial del productor salvo estipulación en contrario (artículo 98) y exige autorización previa de autores e intérpretes para explotar la obra cinematográfica en medios no convenidos en el contrato inicial (artículo 104). No se encontró evidencia específica del acuerdo con el compositor ni de que la autorización original comprenda el streaming comercial por suscripción de NOIR VAULT en Colombia. Esta retención es preventiva; no constituye una conclusión legal de infracción ni invalida por sí misma la licencia CC BY declarada.',
    'commercial_reuse_permitted', false,
    'commercial_reuse_basis', NULL,
    'commercial_reuse_review_note', 'No habilitar reproducción ni explotación comercial por suscripción en Colombia hasta documentar la facultad de la persona licenciante para autorizar la composición musical incorporada y el alcance de la comunicación pública/puesta a disposición en este medio.',
    'playback_mode', 'rights_review_pending_no_playback',
    'candidate_source_media_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.1080p.vp9.webm',
    'candidate_fallback_media_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/95/La_Rebeli%C3%B3n_de_los_Estudiantes.webm/La_Rebeli%C3%B3n_de_los_Estudiantes.webm.720p.vp9.webm',
    'direct_media_unpublished_reason', 'Pending evidence for the separately credited musical composition and subscription-streaming media scope in Colombia.',
    'declared_source_license_url', 'https://creativecommons.org/licenses/by/3.0/',
    'rights_review_law_url', 'https://cancilleria.gov.co/normograma/compilacion/docs/ley_0023_1982.htm',
    'rights_review_commons_source_url', 'https://commons.wikimedia.org/wiki/File:La_Rebeli%C3%B3n_de_los_Estudiantes.webm'
  )
WHERE title = 'La rebelión de los estudiantes'
  AND content_type = 'documentary'
  AND catalog_source = 'wikimedia_commons'
  AND published = true;

DO $verify$
BEGIN
  IF EXISTS (SELECT 1 FROM public.movies WHERE title = 'La rebelión de los estudiantes')
     AND NOT EXISTS (
       SELECT 1 FROM public.movies
       WHERE title = 'La rebelión de los estudiantes'
         AND content_type = 'documentary'
         AND published = false
         AND status = 'soon'
         AND video_url IS NULL
         AND fallback_video_url IS NULL
         AND audio_url IS NULL
         AND content_metadata ->> 'rights_review_status' = 'pending_colombian_composer_and_subscription_media_scope_review'
         AND content_metadata ->> 'commercial_reuse_permitted' = 'false'
         AND content_metadata ->> 'playback_mode' = 'rights_review_pending_no_playback'
         AND content_metadata ->> 'candidate_source_media_url' LIKE 'https://upload.wikimedia.org/%'
     ) THEN
    RAISE EXCEPTION 'La rebelión de los estudiantes Colombia composer-rights hold did not verify';
  END IF;
END
$verify$;
