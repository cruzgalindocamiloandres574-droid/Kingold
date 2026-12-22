-- Improve four public Colombian/Spanish-language Magic Markers shorts.
-- Their Wikimedia Commons source files are 1920x1080 and both 1080p/720p
-- transcodes are marked completed. Keep 720p as an explicit playback fallback.
UPDATE public.movies
SET
  video_url = CASE title
    WHEN 'Cuando las recompensas fallan' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm.1080p.vp9.webm'
    WHEN 'El Corredor Verde de Cali' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm.1080p.vp9.webm'
    WHEN '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm.1080p.vp9.webm'
    WHEN 'Qué es el fuera de lugar' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm.1080p.vp9.webm'
  END,
  fallback_video_url = CASE title
    WHEN 'Cuando las recompensas fallan' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm.720p.vp9.webm'
    WHEN 'El Corredor Verde de Cali' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm.720p.vp9.webm'
    WHEN '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm.720p.vp9.webm'
    WHEN 'Qué es el fuera de lugar' THEN 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm.720p.vp9.webm'
  END,
  duration = CASE title
    WHEN 'Cuando las recompensas fallan' THEN '4 min 45 s'
    WHEN 'El Corredor Verde de Cali' THEN '4 min 49 s'
    WHEN '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)' THEN '2 min 56 s'
    WHEN 'Qué es el fuera de lugar' THEN '3 min 52 s'
  END,
  runtime_minutes = CASE title
    WHEN 'Cuando las recompensas fallan' THEN 5
    WHEN 'El Corredor Verde de Cali' THEN 5
    WHEN '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)' THEN 3
    WHEN 'Qué es el fuera de lugar' THEN 4
  END,
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || CASE title
    WHEN 'Cuando las recompensas fallan' THEN jsonb_build_object(
      'direct_media_resolution', '1920x1080',
      'direct_media_file_format', 'WebM VP9/Opus',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm.1080p.vp9.webm',
      'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/8/86/Cuando_las_recompensas_fallan.webm/Cuando_las_recompensas_fallan.webm.720p.vp9.webm',
      'direct_media_bitrate_label', '1.49 Mbps',
      'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback'
    )
    WHEN 'El Corredor Verde de Cali' THEN jsonb_build_object(
      'direct_media_resolution', '1920x1080',
      'direct_media_file_format', 'WebM VP9/Vorbis',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm.1080p.vp9.webm',
      'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/3/38/El_Corredor_Verde_de_Cali.webm/El_Corredor_Verde_de_Cali.webm.720p.vp9.webm',
      'direct_media_bitrate_label', '2.56 Mbps',
      'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback'
    )
    WHEN '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)' THEN jsonb_build_object(
      'direct_media_resolution', '1920x1080',
      'direct_media_file_format', 'WebM VP9/Opus',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm.1080p.vp9.webm',
      'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/53/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm/%C2%BFC%C3%B3mo_funciona_un_vinilo-_%28%C2%BFY_por_qu%C3%A9_eso_funciona-%29.webm.720p.vp9.webm',
      'direct_media_bitrate_label', '1.61 Mbps',
      'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback'
    )
    WHEN 'Qué es el fuera de lugar' THEN jsonb_build_object(
      'direct_media_resolution', '1920x1080',
      'direct_media_file_format', 'WebM VP9/Vorbis',
      'direct_media_file_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm.1080p.vp9.webm',
      'direct_media_fallback_reference_url', 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6d/Qu%C3%A9_es_el_fuera_de_lugar.webm/Qu%C3%A9_es_el_fuera_de_lugar.webm.720p.vp9.webm',
      'direct_media_bitrate_label', '1.31 Mbps',
      'playback_mode', 'official_direct_video_file_1080p_with_720p_fallback'
    )
  END || jsonb_build_object(
    'direct_media_stream_validation', 'GitHub Actions HTTP range and video/webm validation for the 1080p and 720p transcodes.'
  )
WHERE title IN (
    'Cuando las recompensas fallan',
    'El Corredor Verde de Cali',
    '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)',
    'Qué es el fuera de lugar'
  )
  AND content_type = 'short'
  AND published = true
  AND status = 'available'
  AND license = 'CC BY 3.0'
  AND audio_languages && ARRAY['es-CO']::text[]
  AND has_latin_spanish = true
  AND video_url LIKE '%.480p.vp9.webm'
  AND fallback_video_url IS NULL;

-- In schema-only migration tests these catalogue rows may not exist. If they
-- are present, require each one to be served at 1080p with a 720p fallback.
DO $verify$
DECLARE
  expected_titles text[] := ARRAY[
    'Cuando las recompensas fallan',
    'El Corredor Verde de Cali',
    '¿Cómo funciona un vinilo? (¿Y por qué eso funciona?)',
    'Qué es el fuera de lugar'
  ];
  actual_title text;
BEGIN
  FOREACH actual_title IN ARRAY expected_titles LOOP
    IF EXISTS (
      SELECT 1 FROM public.movies WHERE title = actual_title
    ) AND NOT EXISTS (
      SELECT 1
      FROM public.movies
      WHERE title = actual_title
        AND content_type = 'short'
        AND published = true
        AND video_url LIKE '%.1080p.vp9.webm'
        AND fallback_video_url LIKE '%.720p.vp9.webm'
        AND content_metadata ->> 'direct_media_resolution' = '1920x1080'
    ) THEN
      RAISE EXCEPTION 'High-resolution video upgrade did not verify for %', actual_title;
    END IF;
  END LOOP;
END
$verify$;
