-- Hold the Venezuelan feature film outside the public catalogue until
-- its audiovisual copyright status and commercial reuse rights are confirmed
-- for Colombia. The previously cited Venezuelan LOTTT Article 325 sits inside
-- the chapter on inventions, innovations and improvements; it is not enough,
-- by itself, to establish a general film copyright licence in Colombia.
UPDATE public.movies AS movie
SET
  status = 'soon',
  published = false,
  license = 'Derechos audiovisuales por verificar en Colombia',
  content_metadata = (
    COALESCE(movie.content_metadata, '{}'::jsonb) - 'license_url'
  ) || jsonb_build_object(
    'rights_review_prior_basis',
      movie.content_metadata->>'license_basis',
    'catalog_availability',
      'rights_review',
    'local_rights_review',
      'required',
    'commercial_reuse_permitted',
      false,
    'rights_review_note',
      'Retirado temporalmente del catálogo público. La ficha citaba el artículo 325 de la LOTTT venezolana como fundamento de dominio público; el texto oficial ubica ese artículo en el capítulo sobre invenciones, innovaciones y mejoras. No se ha acreditado una licencia audiovisual ni el estado de derechos para explotación comercial en Colombia. Mantener oculto hasta obtener autorización escrita o un análisis jurídico colombiano específico.'
  )
WHERE movie.title = 'Er relajo del loro'
  AND movie.catalog_source = 'wikimedia_commons'
  AND movie.content_type = 'movie'
  AND movie.published IS TRUE
  AND movie.status = 'available';
