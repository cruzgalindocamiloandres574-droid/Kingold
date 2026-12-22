-- Withdraw El adiós del unitario until performer/neighbouring rights in
-- its original spoken soundtrack are cleared for commercial use in Colombia.
-- The film work may be public domain in Argentina/US, but this does not
-- automatically clear the embedded performances under Colombian related-rights law.
UPDATE public.movies
SET
  published = false,
  status = 'soon',
  license = 'Dominio público del filme declarado en Argentina/EE. UU.; derechos conexos de intérpretes pendientes en Colombia',
  credit = 'El adiós del unitario (1929). Dirección: Edmo Cominetti. Guion: Enrique Pedro Maroni. Interpretaciones habladas: Nedda Francy y Miguel Faust Rocha. Fuente: Filmoteca / Wikimedia Commons. Mantener atribución y procedencia; derechos conexos de intérpretes pendientes de revisión para Colombia.',
  video_url = NULL,
  fallback_video_url = NULL,
  audio_url = NULL,
  content_metadata = (
    COALESCE(content_metadata, '{}'::jsonb)
      - 'license_url'
      - 'direct_media_file_reference_url'
      - 'direct_media_source_url'
      - 'external_embed_url'
      - 'storage_path'
  ) || jsonb_build_object(
    'rights_review_prior_status', 'verified_public_domain',
    'catalog_availability', 'rights_review',
    'local_rights_review', 'required',
    'rights_review_status', 'pending_colombian_performer_rights_review',
    'rights_review_note', 'Retirado preventivamente del catálogo público hasta aclarar derechos conexos de las interpretaciones habladas incorporadas al audio. Wikimedia Commons marca la obra cinematográfica como dominio público en Argentina y Estados Unidos, pero eso no acredita por sí solo la expiración o autorización de las actuaciones. El archivo describe a Nedda Francy y Miguel Faust Rocha como intérpretes; las fuentes biográficas consultadas indican fallecimientos en 1982 y 1961, respectivamente. La Ley 1915 de 2018, que modifica el artículo 29 de la Ley 23 de 1982, reconoce derechos separados a artistas intérpretes o ejecutantes durante su vida y ochenta años más. No se ha acreditado autorización comercial de esas interpretaciones para Colombia.',
    'commercial_reuse_permitted', false,
    'commercial_reuse_basis', NULL,
    'commercial_reuse_review_note', 'No habilitar reproducción ni explotación comercial en Colombia hasta confirmar titularidad, plazo y autorización de derechos conexos de las interpretaciones de Nedda Francy y Miguel Faust Rocha.',
    'playback_mode', 'rights_review_pending_no_playback',
    'candidate_source_media_url', 'https://upload.wikimedia.org/wikipedia/commons/0/06/El_adi%C3%B3s_del_unitario_-_1929.webm',
    'direct_media_unpublished_reason', 'Colombia performer/neighbouring rights review pending for the spoken original soundtrack.',
    'rights_review_law_url', 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=87419',
    'rights_review_commons_source_url', 'https://commons.wikimedia.org/wiki/File:El_adi%C3%B3s_del_unitario_-_1929.webm',
    'rights_review_performer_source_1', 'https://es.wikipedia.org/wiki/Nedda_Francy',
    'rights_review_performer_source_2', 'https://es.wikipedia.org/wiki/Miguel_Faust_Rocha'
  )
WHERE title = 'El adiós del unitario (1929)'
  AND content_type = 'short'
  AND catalog_source = 'wikimedia_commons'
  AND published = true;

DO $verify$
BEGIN
  IF EXISTS (SELECT 1 FROM public.movies WHERE title = 'El adiós del unitario (1929)')
     AND NOT EXISTS (
       SELECT 1 FROM public.movies
       WHERE title = 'El adiós del unitario (1929)'
         AND published = false
         AND status = 'soon'
         AND video_url IS NULL
         AND fallback_video_url IS NULL
         AND audio_url IS NULL
         AND content_metadata ->> 'rights_review_status' = 'pending_colombian_performer_rights_review'
         AND content_metadata ->> 'commercial_reuse_permitted' = 'false'
         AND content_metadata ->> 'playback_mode' = 'rights_review_pending_no_playback'
     ) THEN
    RAISE EXCEPTION 'El adiós del unitario Colombian performer-rights hold did not verify';
  END IF;
END
$verify$;
