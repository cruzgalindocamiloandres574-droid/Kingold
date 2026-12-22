-- Keep the Venezuelan feature out of NOIR VAULT until audiovisual rights
-- for commercial exploitation in Colombia are documented. This reconciliation
-- also removes any previously configured media URL from the hidden candidate.
UPDATE public.movies
SET
  published = false,
  status = 'soon',
  license = 'Derechos audiovisuales por verificar en Colombia',
  credit = 'Er relajo del loro (2012), dirección: John Petrizzelli; autoría institucional atribuida a CNAC, Villa del Cine y PDVSA La Estancia. Derechos audiovisuales pendientes de verificación para Colombia.',
  video_url = NULL,
  fallback_video_url = NULL,
  audio_url = NULL,
  content_metadata = (
    COALESCE(content_metadata, '{}'::jsonb)
      - 'license_url'
      - 'license_basis'
      - 'commercial_reuse_basis'
      - 'direct_media_file_reference_url'
      - 'direct_media_source_url'
      - 'external_embed_url'
      - 'storage_path'
  ) || jsonb_build_object(
    'rights_review_prior_status', 'verified_public_domain',
    'catalog_availability', 'rights_review',
    'local_rights_review', 'required',
    'rights_review_status', 'pending_colombian_rights_review',
    'rights_review_note', 'Retirado temporalmente del catálogo público y sin reproducción activa. La ficha citaba el artículo 325 de la LOTTT venezolana como fundamento de dominio público; ese artículo está en el capítulo de invenciones, innovaciones y mejoras y no acredita por sí solo una licencia audiovisual general ni el estado de derechos para explotación comercial en Colombia. Mantener oculto hasta obtener autorización escrita o una revisión jurídica específica.',
    'commercial_reuse_permitted', false,
    'commercial_reuse_basis', NULL,
    'commercial_reuse_review_note', 'No habilitar reproducción ni explotación comercial en Colombia hasta confirmar el titular y obtener autorización escrita o un análisis jurídico aplicable.',
    'playback_mode', 'rights_review_pending_no_playback',
    'candidate_source_media_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d5/Er_relajo_del_loro_%282012%29.webm/Er_relajo_del_loro_%282012%29.webm.480p.vp9.webm',
    'direct_media_unpublished_reason', 'Rights review pending for Colombia; active media URLs intentionally cleared.'
  )
WHERE title = 'Er relajo del loro'
  AND catalog_source = 'wikimedia_commons'
  AND content_type = 'movie'
  AND published = false;

DO $verify$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE title = 'Er relajo del loro'
  ) AND NOT EXISTS (
    SELECT 1
    FROM public.movies
    WHERE title = 'Er relajo del loro'
      AND published = false
      AND status = 'soon'
      AND video_url IS NULL
      AND fallback_video_url IS NULL
      AND audio_url IS NULL
      AND content_metadata ->> 'rights_review_status' = 'pending_colombian_rights_review'
      AND content_metadata ->> 'commercial_reuse_permitted' = 'false'
      AND content_metadata ->> 'playback_mode' = 'rights_review_pending_no_playback'
  ) THEN
    RAISE EXCEPTION 'Er relajo del loro Colombia rights hold did not verify';
  END IF;
END
$verify$;