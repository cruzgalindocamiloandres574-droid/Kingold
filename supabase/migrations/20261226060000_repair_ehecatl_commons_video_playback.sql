-- Replace three Commons source WebM files that returned 429 / failed in mobile Chromium
-- with verified 360p H.264/AAC MP4 mirrors. Keep each Commons file page as the
-- independent public CC BY-SA 4.0 grant; record the older Archive.org NC-SA
-- distribution notices instead of silently discarding those provenance notes.
-- The Commons page identifies the same creator as both uploader and artist.

UPDATE public.movies
SET
  video_url = 'https://archive.org/download/buscandolugar/lookingforaplace2_s.mp4',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e5/Buscando_lugar.webm/Buscando_lugar.webm.240p.vp9.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_host', 'Internet Archive H.264/AAC playback mirror',
    'direct_media_file_reference_url', 'https://archive.org/download/buscandolugar/lookingforaplace2_s.mp4',
    'direct_media_source_page_url', 'https://commons.wikimedia.org/wiki/File:Buscando_lugar.webm',
    'direct_media_resolution', '640x360',
    'direct_media_file_format', 'MP4 H.264/AAC stereo',
    'direct_media_codec', 'H.264',
    'direct_media_audio_codec', 'AAC stereo, 44.1 kHz',
    'direct_media_file_size_bytes', 100687099,
    'direct_media_duration_seconds', 967.874,
    'direct_media_video_bitrate_bits_per_second', 696079,
    'direct_media_audio_bitrate_bits_per_second', 129375,
    'fallback_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/e/e5/Buscando_lugar.webm/Buscando_lugar.webm.240p.vp9.webm',
    'fallback_media_resolution', '426x240',
    'playback_verification_status', 'verified_mobile_chromium_mp4_360p',
    'playback_verification_note', 'Probado en Chromium móvil: MP4 real H.264 640x360, readyState 4, el tiempo avanzó, sin error multimedia. El MP4 responde HTTP 206 y conserva el tamaño de 100687099 bytes. El respaldo Commons VP9 240p también respondió HTTP 206 y reprodujo en Chromium.',
    'rights_review_status', 'verified_open_license_creator_relicense_recorded',
    'rights_review_note', 'Discrepancia de distribución registrada: el elemento histórico de Internet Archive buscandolugar declara CC BY-NC-SA 3.0 y el contenedor del archivo original conserva ese comentario. La página de Wikimedia Commons File:Buscando_lugar.webm identifica a Ehécatl Cabrera como artista y a Ehecatl-c como cargador, y declara CC BY-SA 4.0 para obra propia. El permiso comercial se fundamenta exclusivamente en esa concesión CC BY-SA 4.0 independiente del titular en Commons, no en la licencia NC del registro de Archive.org. El MP4 de Archive.org se usa como espejo técnico de reproducción de la misma obra; la atribución y la licencia visible enlazan a la página Commons del titular.',
    'commercial_reuse_review_note', 'CC BY-SA 4.0 de Commons otorgada en la página de obra propia por el mismo titular acreditado como artista/cargador. Se conserva la advertencia de que el registro histórico de Archive.org presenta CC BY-NC-SA 3.0; el uso comercial depende de la licencia posterior e independiente CC BY-SA 4.0 de Commons.',
    'commercial_reuse_basis', 'La página Commons del titular identificado como artista y cargador publica la obra propia bajo CC BY-SA 4.0, que permite uso comercial sujeto a atribución y ShareAlike para adaptaciones. El registro histórico de Archive.org conserva una distribución NC-SA 3.0 diferente; no se usa esa licencia como fundamento comercial.',
    'playback_mode', 'archive_org_h264_mirror_with_commons_240p_fallback'
  )
WHERE id = '6915a860-b92c-4714-83aa-a05b94566318';

UPDATE public.movies
SET
  video_url = 'https://archive.org/download/nuestras-maestras_201806/nuestras-maestras.mp4',
  fallback_video_url = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cb/Nuestras_maestras.webm/Nuestras_maestras.webm.240p.vp9.webm',
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_host', 'Internet Archive H.264/AAC playback mirror',
    'direct_media_file_reference_url', 'https://archive.org/download/nuestras-maestras_201806/nuestras-maestras.mp4',
    'direct_media_source_page_url', 'https://commons.wikimedia.org/wiki/File:Nuestras_maestras.webm',
    'direct_media_resolution', '640x360',
    'direct_media_file_format', 'MP4 H.264/AAC stereo',
    'direct_media_codec', 'H.264',
    'direct_media_audio_codec', 'AAC stereo, 44.1 kHz',
    'direct_media_file_size_bytes', 124806792,
    'direct_media_duration_seconds', 1200.0,
    'direct_media_video_bitrate_bits_per_second', 697159,
    'direct_media_audio_bitrate_bits_per_second', 130238,
    'fallback_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/cb/Nuestras_maestras.webm/Nuestras_maestras.webm.240p.vp9.webm',
    'fallback_media_resolution', '426x240',
    'playback_verification_status', 'verified_mobile_chromium_mp4_360p',
    'playback_verification_note', 'Probado en Chromium móvil: MP4 real H.264 640x360, readyState 4, el tiempo avanzó, sin error multimedia. El MP4 responde HTTP 206 y conserva el tamaño de 124806792 bytes. El respaldo Commons VP9 240p también respondió HTTP 206 y reprodujo en Chromium.',
    'rights_review_status', 'verified_open_license_creator_relicense_recorded',
    'rights_review_note', 'Discrepancia de distribución registrada: el elemento histórico de Internet Archive nuestras-maestras_201806 declara CC BY-NC-SA 4.0 y el contenedor del archivo original conserva ese comentario. La página de Wikimedia Commons File:Nuestras_maestras.webm identifica a Ehécatl Cabrera como artista y a Ehecatl-c como cargador, y declara CC BY-SA 4.0 para obra propia. El permiso comercial se fundamenta exclusivamente en esa concesión CC BY-SA 4.0 independiente del titular en Commons, no en la licencia NC del registro de Archive.org. El MP4 de Archive.org se usa como espejo técnico de reproducción de la misma obra; la atribución y la licencia visible enlazan a la página Commons del titular.',
    'commercial_reuse_review_note', 'CC BY-SA 4.0 de Commons otorgada en la página de obra propia por el mismo titular acreditado como artista/cargador. Se conserva la advertencia de que el registro histórico de Archive.org presenta CC BY-NC-SA 4.0; el uso comercial depende de la licencia posterior e independiente CC BY-SA 4.0 de Commons.',
    'commercial_reuse_basis', 'La página Commons del titular identificado como artista y cargador publica la obra propia bajo CC BY-SA 4.0, que permite uso comercial sujeto a atribución y ShareAlike para adaptaciones. El registro histórico de Archive.org conserva una distribución NC-SA 4.0 diferente; no se usa esa licencia como fundamento comercial.',
    'playback_mode', 'archive_org_h264_mirror_with_commons_240p_fallback'
  )
WHERE id = '8c1f78f9-3e26-4375-94db-0ee12c81a345';

UPDATE public.movies
SET
  video_url = 'https://archive.org/download/tragedia-dorada/tragedia-dorada.mp4',
  fallback_video_url = NULL,
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'direct_media_host', 'Internet Archive H.264/AAC playback mirror',
    'direct_media_file_reference_url', 'https://archive.org/download/tragedia-dorada/tragedia-dorada.mp4',
    'direct_media_source_page_url', 'https://commons.wikimedia.org/wiki/File:Tragedia_dorada.webm',
    'direct_media_resolution', '640x360',
    'direct_media_file_format', 'MP4 H.264/AAC stereo',
    'direct_media_codec', 'H.264',
    'direct_media_audio_codec', 'AAC stereo, 44.1 kHz',
    'direct_media_file_size_bytes', 34263508,
    'direct_media_duration_seconds', 366.404,
    'direct_media_video_bitrate_bits_per_second', 613357,
    'direct_media_audio_bitrate_bits_per_second', 128237,
    'playback_verification_status', 'verified_mobile_chromium_mp4_360p',
    'playback_verification_note', 'Probado en Chromium móvil: MP4 real H.264 640x360, readyState 4, el tiempo avanzó, sin error multimedia. El MP4 responde HTTP 206 y conserva el tamaño de 34263508 bytes. El original WebM y su fallback Commons 240p tuvieron respuestas 429 intermitentes; se omiten para evitar una ruta de respaldo inestable.',
    'rights_review_status', 'verified_open_license_creator_relicense_recorded',
    'rights_review_note', 'Discrepancia de distribución registrada: la ficha histórica de Internet Archive no declara licenseurl y su descripción indica licencia de producción de pares con cláusula no capitalista. La página de Wikimedia Commons File:Tragedia_dorada.webm identifica a Ehécatl Cabrera como artista y a Ehecatl-c como cargador, y declara CC BY-SA 4.0 para obra propia. El permiso comercial se fundamenta exclusivamente en esa concesión CC BY-SA 4.0 independiente del titular en Commons, no en la distribución no capitalista indicada en el registro histórico de Archive.org. El MP4 de Archive.org se usa como espejo técnico de reproducción de la misma obra; la atribución y la licencia visible enlazan a la página Commons del titular.',
    'commercial_reuse_review_note', 'CC BY-SA 4.0 de Commons otorgada en la página de obra propia por el mismo titular acreditado como artista/cargador. Se conserva la advertencia de que el registro histórico de Archive.org indica licencia de producción de pares no capitalista; el uso comercial depende de la licencia posterior e independiente CC BY-SA 4.0 de Commons.',
    'commercial_reuse_basis', 'La página Commons del titular identificado como artista y cargador publica la obra propia bajo CC BY-SA 4.0, que permite uso comercial sujeto a atribución y ShareAlike para adaptaciones. El registro histórico de Archive.org señala una distribución no capitalista diferente; no se usa esa licencia como fundamento comercial.',
    'playback_mode', 'archive_org_h264_mirror'
  )
WHERE id = '4b2c60e0-2bc8-42b7-81ec-cdd5be9e5ca8';
