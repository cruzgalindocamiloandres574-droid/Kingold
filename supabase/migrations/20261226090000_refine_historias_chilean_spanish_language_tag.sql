-- The catalogue's public audiovisual language gate requires a regional
-- Latin-American Spanish tag, not the generic ISO language "es".
-- The source identifies a Wikimedia Chile production and Chile-based creators;
-- three separated speech samples independently confirm Spanish. The ASR does
-- not classify accent, so es-CL is a provenance-based classification, not an
-- acoustic accent claim.

UPDATE public.movies
SET
  audio_languages = ARRAY['es-CL']::text[],
  has_latin_spanish = true,
  content_metadata = COALESCE(content_metadata, '{}'::jsonb)
    || jsonb_build_object(
      'language_verification_status', 'verified_spanish_chilean_provenance',
      'language_verification_note', 'Wikimedia Commons clasifica la obra como video en español y documenta una producción de Wikimedia Chile, con autores Carlos Valdés, Michelle Collipal y Katherine Bahamondes para Wikimedia Chile. Tres muestras de audio separadas (25 s, 240 s y 660 s) fueron detectadas como español por Whisper Base con probabilidades 0.942, 0.944 y 0.917. La etiqueta es-CL se asigna por la procedencia chilena de la producción y sus participantes; el modelo confirma español, pero no mide el acento regional. No se afirma que Whisper haya detectado la variante chilena.',
      'audio_language_verification_method', 'Commons Spanish video classification + three separated Whisper Base detections + Chilean production and creator provenance; regional tag based on provenance, not acoustic accent classification.',
      'audio_language_tag_basis', 'es-CL by Chilean production and participant provenance. Speech recognition independently confirms spoken Spanish (three samples); it does not classify accent.',
      'catalog_language_coverage_status', 'verified_latin_spanish_audio_by_chilean_provenance'
    )
WHERE id = '2a7a9709-a665-494e-a572-a7f6085d302a';
