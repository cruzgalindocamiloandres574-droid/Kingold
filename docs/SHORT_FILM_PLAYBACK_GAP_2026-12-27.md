# Brecha de reproducción de cortometrajes — 27 de diciembre de 2026

Entorno: Supabase Staging `pyytoowwcmedwepwksqp`, rama `staging/noir-vault`.
Alcance: fichas de `public.movies` con `content_type='short'`, `status='available'`, `published=true` y sin `content_metadata.playback_verification_status`.

## Resultado

Se encontraron **12 cortometrajes** sin `playback_verification_status` guardado en su propia ficha. No se clasifican como fallidos. **El Corredor Verde de Cali** ya no forma parte de ese grupo: tras revisar los logs originales de CI #1636, su ficha de Staging conserva `verified_http_range_video_webm` para las variantes 1080p y 720p, con una nota que aclara que HTTP Range no equivale a reproducción completa. El sondeo separado de `Cuando las recompensas fallan` recibió HTTP 429 y quedó inconcluso; el script se detuvo y omitió los nueve sondeos restantes. Las fichas mantienen licencia abierta verificada en el campo de revisión de derechos; esta auditoría no vuelve a certificar los derechos ni el audio.

### Cobertura de idioma

Cinco fichas declaran idioma de audio regional latinoamericano:

| Título | Idioma declarado | Pista de subtítulos |
| --- | --- | --- |
| Cuando las recompensas fallan | es-CO | No |
| El Corredor Verde de Cali | es-CO | No; HTTP Range 206 en 1080p y 720p en CI #1636 (no es reproducción completa) |
| Pasión Oriental | es-AR | No |
| Qué es el fuera de lugar | es-CO | No |
| Qué es un algoritmo | es-CO | No |

Ocho fichas tienen pista de subtítulos en español:

| Título | Pista | Lo que acredita la revisión de metadatos/código |
| --- | --- | --- |
| BIG BUCK BUNNY | Español descriptivo | La película no tiene diálogo hablado; la pista describe efectos, vocalizaciones y el título en pantalla. No es doblaje. |
| CHARGE | Español descriptivo | La película no tiene idioma hablado; la pista tiene 23 cues descriptivos. No es doblaje. |
| COSMOS LAUNDROMAT: FIRST CYCLE | Español | 60 cues del origen más 50 cues traducidos para cubrir diálogo, apertura, efectos y cierre; el último cue está en 10:06.420. No es audio latino. |
| ELEPHANTS DREAM | es-419 | 77 cues; último diálogo a 09:00.000, comparado con la pista inglesa del mismo archivo. La ruta devuelve `x-subtitle-completeness: complete-dialogue`. |
| GLASS HALF | es-419 | La ruta comprueba al menos 75 cues y último cue a 193.16 s, respecto a una duración de 3:13; devuelve `x-subtitle-completeness: complete`. |
| SPRING | es-419 descriptivo | No hay diálogo hablado; 27 cues descriptivos hasta 07:44. No es doblaje. |
| SPRITE FRIGHT | Español | La ruta restaura dos cues de diálogo omitidos y comprueba el último cue a 08:55.417; devuelve `complete-dialogue-restored`. La etiqueta no identifica dialecto latinoamericano. |
| THE DEADLINE | Español | 18 cues hasta 54.853 s; la ruta devuelve `complete-dialogue-and-audio-cues`. El audio de la versión listada no es doblaje latinoamericano. |

La existencia de un objeto `subtitle_tracks` o del código de una ruta solo acredita configuración/revisión estática; no demuestra que el endpoint del deployment responda en este momento ni que los subtítulos aparezcan sincronizados en un teléfono real.

## Evidencia reciente de CI #1636

- `scripts/test-commons-rebelion-720p.mjs` registró HTTP 206, `video/webm` y Content-Range válido para El Corredor Verde de Cali en 1080p y 720p.
- `scripts/test-spanish-latin-shorts-streams.mjs` empezó por Cuando las recompensas fallan y recibió HTTP 429 en 1080p. Por su política de protección del proveedor, detuvo la ejecución antes de solicitar 720p o consultar los otros cuatro títulos del lote. Resultado: 0 variantes verificadas por ese script, 1 inconclusa y 9 no solicitadas.
- Por tanto, los estados Range y de reproducción continua siguen siendo conceptos distintos; no se deben convertir automáticamente en `verified playback`.

## Siguiente orden de pruebas

1. Ejecutar una sola prueba de entrega por título y endpoint de subtítulos, con pausa y límite por proveedor. No repetir solicitudes cuando haya HTTP 429; clasificarlas como inconclusas.
2. En los cinco títulos con audio declarado es-CO/es-AR, revisar muestras auditivas separadas (inicio, centro y final) y anotar el resultado por título.
3. En los ocho títulos subtitulados, comprobar el endpoint de subtítulos en el deployment y la sincronía durante reproducción; distinguir subtítulos descriptivos de subtítulos de diálogo.
4. Solo después de esas pruebas, actualizar `playback_verification_status`. No marcar como verificado un HTTP 200, una respuesta de rango o la mera existencia de la URL.
5. No ocultar ni eliminar automáticamente fichas por una falta de evidencia; separar «inconcluso» de «fallido» y tomar decisiones editoriales tras pruebas válidas.

## Límites

- No hubo reproducción física en Android durante esta revisión.
- El navegador de investigación no pudo abrir los endpoints API del preview; tampoco se dispone de conectividad de red desde el entorno de ejecución para probarlos directamente.
- No se hizo ninguna consulta adicional a Wikimedia durante esta revisión, para evitar repetir solicitudes tras respuestas 429 previas.
- No se alteró ninguna ficha de catálogo, licencia, audio, subtítulo ni estado de publicación.
- No se modificó Producción, DNS, Stripe Live ni la facturación.

## Evidencia de código revisada

- `app/api/subtitles/elephants-dream-es-419/route.ts`
- `app/api/subtitles/glass-half-es-419/route.ts`
- `app/api/subtitles/sprite-fright-es/route.ts`
- `app/api/subtitles/deadline-es/route.ts`
- `docs/STAGING_AUDIT_2026-12-27.md`
