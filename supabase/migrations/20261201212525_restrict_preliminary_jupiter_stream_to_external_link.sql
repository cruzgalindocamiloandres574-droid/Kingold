-- Keep the Le Voyage sur Jupiter catalogue entry visible, but do not stream it internally
-- while its own rights note still requires documentary verification before commercial use.
-- The official Wikimedia Commons file page remains available as an external source.

begin;

update public.movies
set
  video_url = null,
  fallback_video_url = null,
  reader_url = coalesce(nullif(reader_url, ''), content_metadata->>'source_page_url'),
  content_metadata = (
    coalesce(content_metadata, '{}'::jsonb)
      - 'streaming_url'
      - 'fallback_url'
      - 'original_file_url'
  ) || jsonb_build_object(
    'commercial_reuse_permitted', false,
    'rights_review_pending', true,
    'playback_mode', 'official_external_link_only',
    'rights_review_note',
      'La ficha contiene una revisión documental preliminar, no un dictamen jurídico, y solicita confirmar la primera comunicación pública, el titular/productor y la ausencia de derechos independientes sobre restauraciones o música añadida antes de la explotación comercial. Se conserva la ficha y el enlace a la fuente de Wikimedia Commons, pero se desactiva la reproducción interna hasta completar esa verificación.'
  )
where id = 'cc970a4c-bdfe-4710-8c96-40f9b8768764'
  and content_type = 'movie'
  and content_metadata->>'commercial_reuse_permitted' = 'true'
  and coalesce(content_metadata->>'rights_review_note', '') <> '';

commit;
