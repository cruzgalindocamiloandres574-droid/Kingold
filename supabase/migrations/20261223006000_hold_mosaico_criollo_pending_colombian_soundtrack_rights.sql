-- Withdraw Mosaico criollo pending a Colombia-specific review of the
-- soundtrack/performer rights. Wikimedia Commons establishes public-domain
-- status for the cinematographic work in Argentina and the United States, but
-- explicitly warns that this public-domain tag is not a sound-recording tag.
-- Colombian neighboring rights are separate, and NOIR VAULT has not verified
-- clearances for the musical performances embedded in this audiovisual copy.
UPDATE public.movies
SET
  published = false,
  status = 'soon',
  license = 'Dominio público del filme declarado en Argentina/EE. UU.; derechos conexos del audio pendientes en Colombia',
  credit = 'Mosaico criollo (1929). Dirección: Eleuterio Iribarren. Guion: Enrique Pedro Maroni. Interpretaciones musicales: Joaquina Carreras, Giménez y Suárez, Julio Perceval y Anita Palmero. Fuente: Cine Argentino / Wikimedia Commons. Mantener reconocimiento de autoría y procedencia; derechos conexos de interpretaciones pendientes de revisión para Colombia.',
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
    'rights_review_prior_status', 'verified_public_domain',
    'catalog_availability', 'rights_review',
    'local_rights_review', 'required',
    'rights_review_status', 'pending_colombian_related_rights_review',
    'rights_review_note', 'Retirado preventivamente de NOIR VAULT hasta aclarar derechos conexos del audio para Colombia. Wikimedia Commons marca el filme como dominio público en Argentina y Estados Unidos, pero indica expresamente que esa etiqueta no debe usarse para grabaciones sonoras. La copia audiovisual incluye interpretaciones musicales identificadas (Joaquina Carreras, Giménez y Suárez, Julio Perceval y Anita Palmero). La Ley 1915 de 2018, que modifica el artículo 29 de la Ley 23 de 1982, establece protección separada para artistas intérpretes o ejecutantes. No se ha acreditado autorización comercial para dichas interpretaciones en Colombia ni se ha verificado si existe una excepción aplicable.',
    'commercial_reuse_permitted', false,
    'commercial_reuse_basis', NULL,
    'commercial_reuse_review_note', 'No habilitar reproducción ni explotación comercial en Colombia hasta confirmar titularidad, plazo y autorización de derechos conexos de todas las interpretaciones sonoras incorporadas.',
    'playback_mode', 'rights_review_pending_no_playback',
    'candidate_source_media_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e1/Mosaico_criollo_-_1929.webm/Mosaico_criollo_-_1929.webm.1080p.vp9.webm',
    'direct_media_unpublished_reason', 'Soundtrack and performer rights not yet cleared for commercial availability in Colombia.',
    'rights_review_law_url', 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=87419',
    'rights_review_commons_warning_url', 'https://commons.wikimedia.org/wiki/File:Mosaico_criollo_-_1929.webm'
  )
WHERE title = 'Mosaico criollo (1929)'
  AND content_type = 'short'
  AND catalog_source = 'wikimedia_commons'
  AND published = true;

DO $verify$
BEGIN
  IF EXISTS (SELECT 1 FROM public.movies WHERE title = 'Mosaico criollo (1929)')
     AND NOT EXISTS (
       SELECT 1 FROM public.movies
       WHERE title = 'Mosaico criollo (1929)'
         AND published = false
         AND status = 'soon'
         AND video_url IS NULL
         AND fallback_video_url IS NULL
         AND audio_url IS NULL
         AND content_metadata ->> 'rights_review_status' = 'pending_colombian_related_rights_review'
         AND content_metadata ->> 'commercial_reuse_permitted' = 'false'
         AND content_metadata ->> 'playback_mode' = 'rights_review_pending_no_playback'
     ) THEN
    RAISE EXCEPTION 'Mosaico criollo Colombian related-rights hold did not verify';
  END IF;
END
$verify$;
