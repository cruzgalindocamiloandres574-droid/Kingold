-- Attach the already implemented and live-tested complete Latin American
-- Spanish subtitle adapter to the Bogotá documentary as an optional caption
-- track. The original audio remains verified Colombian Spanish; this is not
-- a dub and is not used to replace its audio-language classification.
UPDATE public.movies
SET
  subtitle_tracks = jsonb_build_array(
    jsonb_build_object(
      'src', '/api/subtitles/bogota-transporte-es-419',
      'label', 'Español latinoamericano (subtítulos completos)',
      'language', 'es-419',
      'verified', true,
      'isDefault', false
    )
  ),
  content_metadata = COALESCE(content_metadata, '{}'::jsonb) || jsonb_build_object(
    'subtitle_note', 'Audio original en español colombiano (es-CO). Opción adicional de subtítulos completos en español latinoamericano (es-419) para accesibilidad: 212 cues revisados, desde 00:00:00.950 hasta 00:10:14.030 frente a 00:10:15.107 de duración del video. No es doblaje.',
    'subtitle_credit', 'Texto de subtítulos: colaboradores de Wikimedia Commons TimedText, CC BY-SA 4.0. Se conserva atribución, enlace a la licencia y términos ShareAlike. Película original: La triste historia del transporte público en Bogotá (2015), Magic Markers, CC BY 3.0.',
    'subtitle_verification_status', 'verified_complete_latin_spanish',
    'subtitle_language', 'es-419',
    'subtitle_source_url', 'https://commons.wikimedia.org/wiki/TimedText:La_triste_historia_del_transporte_p%C3%BAblico_en_Bogot%C3%A1.webm.es-419.srt',
    'subtitle_source_history_url', 'https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:La_triste_historia_del_transporte_p%C3%BAblico_en_Bogot%C3%A1.webm.es-419.srt',
    'subtitle_source_license', 'CC BY-SA 4.0',
    'subtitle_source_license_url', 'https://creativecommons.org/licenses/by-sa/4.0/',
    'subtitle_adapter_path', '/api/subtitles/bogota-transporte-es-419',
    'subtitle_cue_count', 212,
    'subtitle_last_cue_seconds', 614.03,
    'subtitle_completeness_review', 'Last dialogue cue ends at 00:10:14.030; file runtime is 00:10:15.107. Adapter checks source availability, valid WEBVTT, at least 212 cues and final cue within 0.5 seconds of the reviewed endpoint.'
  )
WHERE title = 'La triste historia del transporte público en Bogotá'
  AND content_type = 'documentary'
  AND published = true
  AND status = 'available'
  AND license = 'CC BY 3.0'
  AND audio_languages && ARRAY['es-CO']::text[]
  AND video_url IS NOT NULL;

DO $verify$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE title = 'La triste historia del transporte público en Bogotá'
  ) AND NOT EXISTS (
    SELECT 1
    FROM public.movies
    WHERE title = 'La triste historia del transporte público en Bogotá'
      AND published = true
      AND subtitle_tracks @> '[{"src":"/api/subtitles/bogota-transporte-es-419","language":"es-419","verified":true}]'::jsonb
      AND content_metadata ->> 'subtitle_verification_status' = 'verified_complete_latin_spanish'
      AND content_metadata ->> 'subtitle_cue_count' = '212'
  ) THEN
    RAISE EXCEPTION 'Bogotá transport documentary complete es-419 subtitle track did not verify';
  END IF;
END
$verify$;
