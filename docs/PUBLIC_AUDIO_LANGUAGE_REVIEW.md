# Revisión de evidencia de idioma — catálogo público

Fecha: 26 de diciembre de 2026 (hora de Colombia)
Entorno: Supabase Staging

## Caja Negra: El mito del voto electrónico

- La página oficial de Quilomba en YouTube describe la obra como documental en “Español”.
- La ficha del festival Creative Commons Uruguay identifica Argentina como país de producción y registra 2017 como año de estreno.
- NOIR VAULT conserva `audio_languages=['es-AR']` y `has_latin_spanish=true` como idioma regional declarado por fuente/procedencia.
- No se dispone todavía de muestras auditivas separadas persistidas para verificar que toda la pista sea español rioplatense.
- La metadata se actualizó a `language_verification_status='pending_audio_sample_review'`; no se cambió su estado publicado ni su fuente. El reproductor debe comunicar que la fuente declara español rioplatense y que la revisión auditiva sigue pendiente.

Fuentes:
- https://www.youtube.com/watch?v=zhjVVrVHsrQ
- https://festival.creativecommons.uy/caja-negra/

## Wayuu – Sol, Sal, Sed

- Wikimedia Commons categoriza la obra como “Videos in Spanish” y “Videos with Spanish subtitles”. La ficha identifica a la Comisión Interamericana de Derechos Humanos como autora y enlaza la publicación original del Canal CIDH.
- La fuente CIDH documenta que la obra se realizó en La Guajira, Colombia. Esto respalda la procedencia colombiana, pero no basta para afirmar que toda la pista esté hablada en español ni para identificar su dialecto.
- NOIR VAULT conserva `audio_languages=['es-CO']` y `has_latin_spanish=true` como idioma regional declarado por la fuente/procedencia.
- La ficha de NOIR VAULT no tiene una pista VTT española integrada. La categoría de Commons “Videos with Spanish subtitles” no autoriza a inventar una ruta de subtítulos ni a afirmar que la pista está disponible en el reproductor.
- La metadata se actualizó a `language_verification_status='pending_audio_sample_review'` con nota explícita. No se cambió su estado publicado ni su fuente. Falta revisar muestras de audio y, por separado, localizar y probar una pista de subtítulos utilizable si la obra no cumple el requisito de audio latino.

Fuentes:
- https://commons.wikimedia.org/wiki/File:WAYUU_-_Sol_Sal_Sed.webm
- https://www.canalcidh.org/wayuu

## Resultado

Ambas fichas siguen publicadas por la evidencia de idioma declarada en sus fuentes, pero ya no se presentan como auditadas mediante muestras de audio. Las notas del reproductor deben mostrar que la verificación auditiva sigue pendiente. No se añadieron subtítulos no verificados, no se reemplazó el audio y no se modificó Producción, DNS, Stripe o secretos.
