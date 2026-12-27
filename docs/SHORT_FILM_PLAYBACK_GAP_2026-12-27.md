# Brecha de reproducción de cortometrajes — 27 de diciembre de 2026

Entorno: Supabase Staging `pyytoowwcmedwepwksqp`, rama `staging/noir-vault`.
Alcance: fichas de `public.movies` con `content_type='short'`, `status='available'`, `published=true` y sin `content_metadata.playback_verification_status`.

## Resultado

La consulta de Staging del 27 de diciembre de 2026 devuelve **19 cortometrajes publicados y disponibles**. De ellos, **4** siguen sin `playback_verification_status` individual: `Cuando las recompensas fallan`, `Pasión Oriental`, `Qué es el fuera de lugar` y `Qué es un algoritmo`. Las cuatro fuentes son de Wikimedia Commons y los sondeos de CI recibieron HTTP 429; quedaron inconclusos, no se clasificaron como fallidos y no se insistió con nuevas solicitudes.

**El Corredor Verde de Cali** conserva `verified_http_range_video_webm` para 1080p y 720p desde CI #1636. Otras **8 fichas** (BIG BUCK BUNNY, CHARGE, COSMOS LAUNDROMAT: FIRST CYCLE, ELEPHANTS DREAM, GLASS HALF, SPRING, SPRITE FRIGHT y THE DEADLINE) ya conservan `verified_http_range_video_mp4` tras CI #1640. Esta verificación confirma entrega parcial por rangos HTTP y el MIME del archivo; no equivale a reproducción continua, sincronización de subtítulos ni compatibilidad Android.

### Cobertura de idioma

Cinco fichas declaran idioma de audio regional latinoamericano:

| Título | Idioma declarado | Pista de subtítulos |
| --- | --- | --- |
| Cuando las recompensas fallan | es-CO | Sí: `/api/subtitles/cuando-recompensas-fallan-es-419` (es-419, opcional; HTTP 200 confirmado en Preview) |
| El Corredor Verde de Cali | es-CO | No; HTTP Range 206 en 1080p y 720p en CI #1636 (no es reproducción completa) |
| Pasión Oriental | es-AR | No |
| Qué es el fuera de lugar | es-CO | Sí: `/api/subtitles/fuera-de-lugar-es-419` (es-419, opcional; HTTP 200 confirmado en Preview) |
| Qué es un algoritmo | es-CO | No |

Diez cortometrajes tienen una pista de subtítulos en español asociada en Staging:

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

## Evidencia reciente de CI #1636, #1640 y #1641

- CI #1636: `scripts/test-commons-rebelion-720p.mjs` registró HTTP 206, `video/webm` y Content-Range válido para El Corredor Verde de Cali en 1080p y 720p.
- CI #1640: `scripts/test-blender-open-shorts.mjs` comprobó 8/8 fuentes (siete de Blender Studio y una de Able Player). Las ocho respondieron HTTP 206, `video/mp4` y Content-Range válido:
  - BIG BUCK BUNNY: 110,916,740 bytes.
  - CHARGE: 100,635,721 bytes.
  - COSMOS LAUNDROMAT: FIRST CYCLE: 201,297,066 bytes.
  - ELEPHANTS DREAM: 117,134,159 bytes.
  - GLASS HALF: 41,836,933 bytes.
  - SPRING: 97,446,257 bytes.
  - SPRITE FRIGHT: 102,392,846 bytes.
  - THE DEADLINE: 12,769,545 bytes.
- CI #1641: se confirmó otra vez la entrega de las ocho fuentes anteriores. Además, `Historias de conocimiento libre` respondió HTTP 206, `video/webm` en 1080p (295,792,380 bytes) y 480p (79,015,170 bytes).
- CI #1641 también comprobó las fuentes primarias Archive.org de tres documentales existentes: `Buscando lugar` (100,687,099 bytes), `Nuestras maestras` (124,806,792 bytes) y `Tragedia dorada` (34,263,508 bytes). Las tres respondieron HTTP 206 y `video/mp4`. Los espejos de Wikimedia de Buscando lugar y Nuestras maestras recibieron 429; los sondeos restantes a ese host se omitieron.
- La ficha de Staging de cada uno de esos cuatro títulos adicionales (`Historias de conocimiento libre`, `Buscando lugar`, `Nuestras maestras` y `Tragedia dorada`) conserva la evidencia de rango en `direct_media_range_verification_status`, sin reemplazar el historial de reproducción Chromium móvil que ya tenía la ficha.
- CI #1641 incluye el cambio de scripts para hacer **un solo intento por URL** y dejar de sondear un host después de HTTP 429/5xx o un error de red. La prueba de Ehécatl registró 3 fuentes Archive.org verificadas, un espejo Wikimedia inconcluso y otro omitido; `Historias de conocimiento libre` verificó sus dos variantes sin reintentos.
- Los sondeos Wikimedia de Cuando las recompensas fallan, Pasión Oriental, Qué es el fuera de lugar y Qué es un algoritmo siguen inconclusos por HTTP 429. No se alteraron sus URLs, idiomas, licencias ni estados.
- Por tanto, una respuesta Range 206 acredita entrega parcial del recurso, no reproducción completa. No debe convertirse automáticamente en `verified playback`.

## Siguiente orden de pruebas

1. Mantener en pausa las cuatro variantes Wikimedia pendientes mientras el proveedor responda HTTP 429. Cuando sea apropiado repetir, hacer una sola solicitud por host/variante, con límite y sin reintentos automáticos.
2. En los cuatro títulos pendientes con audio declarado es-CO/es-AR, revisar muestras auditivas separadas (inicio, centro y final) antes de modificar cualquier etiqueta de idioma.
3. Probar en el deployment los ocho endpoints WebVTT y sincronización durante reproducción real; distinguir subtítulos descriptivos de subtítulos de diálogo.
4. Realizar una sesión de reproducción sostenida en un teléfono Android físico, con sonido, avance, 1080p/720p y selección de subtítulos.
5. Solo después de esas pruebas, actualizar estados de reproducción completa. No confundir HTTP Range 206 con decodificación, continuidad o subtítulos sincronizados.
6. No ocultar ni eliminar automáticamente fichas por una falta de evidencia; separar «inconcluso» de «fallido» y mantener la revisión editorial de calidad y derechos.

## Vinculación de subtítulos en Staging — 27 de diciembre de 2026

- Se asociaron en `public.movies.subtitle_tracks` las rutas internas `/api/subtitles/cuando-recompensas-fallan-es-419` y `/api/subtitles/fuera-de-lugar-es-419` con sus fichas respectivas. Las dos pistas quedan con idioma `es-419`, `verified=true` por la revisión de metadatos/código e `isDefault=false`; el usuario puede activarlas desde los controles del reproductor.
- La aplicación ya normaliza estas pistas como rutas same-origin (`lib/safe-subtitle-track.ts`) y el reproductor mantiene `selectedSubtitleIndex=-1` al abrir un título salvo que una pista esté marcada como predeterminada. No se activa ninguna automáticamente.
- `Pasión Oriental` (es-AR) y `Qué es un algoritmo` (es-CO) siguen sin pista VTT asociada, pero tienen audio original declarado en español latinoamericano. No necesitan doblaje ni subtítulos para cumplir el criterio de idioma.
- Esta modificación no cambia las URLs de vídeo, audio, licencias, derechos, idioma ni estado de publicación. Los cuatro siguen sin `playback_verification_status`; la entrega de vídeo permanece inconclusa por HTTP 429. Las dos rutas WebVTT asociadas ya respondieron HTTP 200 en Preview; la sincronización en Android sigue pendiente.

## Smoke test de subtítulos en Preview — 27 de diciembre de 2026

Las ocho rutas siguientes se consultaron en el Preview de Vercel. Todas devolvieron **HTTP 200** y `Content-Type: text/vtt; charset=utf-8`. Los conteos y tiempos finales proceden del cuerpo WebVTT:

| Título | Ruta | Idioma | Cues | Último cue | Indicador de cobertura |
| --- | --- | --- | ---: | --- | --- |
| Cuando las recompensas fallan | `/api/subtitles/cuando-recompensas-fallan-es-419` | es-419 | 91 | 00:04:44.600 | `complete-dialogue` |
| Qué es el fuera de lugar | `/api/subtitles/fuera-de-lugar-es-419` | es-419 | 111 | 00:03:52.160 | `complete` |
| THE DEADLINE | `/api/subtitles/deadline-es` | es | 18 | 00:00:54.853 | `complete-dialogue-and-audio-cues` |
| MOREVNA: EPISODIO 3 — UNDERGROUND | `/api/subtitles/morevna-ep3-es` | Español | 59 | 00:09:36.040 | `complete` |
| MOREVNA: EPISODIO 4 — DEATH(LESS) | `/api/subtitles/morevna-ep4-es` | Español | 61 | 00:10:11.720 | `complete` |
| PEPPER & CARROT — EPISODIO 3 | `/api/subtitles/pepper-carrot-ep3` | es-419 | 20 | 00:02:22.952 | `complete` |
| PEPPER & CARROT — EPISODIO 4 | `/api/subtitles/pepper-carrot-ep4` | es-419 | 22 | 00:02:38.780 | `complete` |
| PEPPER & CARROT — EPISODIO 6 | `/api/subtitles/pepper-carrot-ep6` | Español | 98 | 00:06:36.420 | `complete` |

- `/api/catalog?type=short&page=1` respondió HTTP 200 y devolvió 19 cortos; las pistas nuevas de Cuando las recompensas fallan y Qué es el fuera de lugar aparecen asociadas a sus fichas con `verified=true` y `isDefault=false`. La página 2 respondió HTTP 200 sin registros adicionales.
- Las ocho rutas se revalidaron en el deployment READY actual `dpl_2Pp9mgqVwaStDgq6ueRMRSJ67xNJ` (commit `322f450`); la portada y el catálogo también dieron HTTP 200. Los dos endpoints de detalle devolvieron las páginas canónicas seguras de las fichas.
- La prueba confirma entrega del WebVTT y su estructura declarada; no valida sincronización visual/audio durante reproducción continua.
- Hay 16 pistas asociadas en el catálogo; 8 rutas han tenido este smoke test en vivo y 8 siguen pendientes (7 adaptadores Blender/Commons y el adaptador del documental de Bogotá). No se reintentó Wikimedia durante esta comprobación.
- No se ha realizado reproducción física sostenida ni prueba de sincronización en Android.

## Deployment de Staging y smoke test posterior — 27 de diciembre de 2026

- **Vercel Staging actual:** deployment `dpl_2Pp9mgqVwaStDgq6ueRMRSJ67xNJ`, estado **READY**, commit `322f450f93d4bd7ee2edd76b5c5e5d90e6af6956`. Preview: https://noir-vault-9ibvched9-cruzgalindocamiloandres574-8998.vercel.app/ Alias de rama: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/
- Portada `/` respondió HTTP 200. `/api/catalog?type=short&page=1` respondió HTTP 200, devolvió 19 cortos y `hasMore=false`.
- Los dos endpoints de detalle `/api/catalog?id=...` de **Cuando las recompensas fallan** y **Qué es el fuera de lugar** respondieron HTTP 200 y devolvieron sus páginas canónicas en `content_metadata.source_page_url`, junto con las pistas es-419.
- Las ocho rutas de subtítulos enumeradas en la tabla de smoke test se volvieron a comprobar en este deployment nuevo: las ocho respondieron HTTP 200 y `text/vtt; charset=utf-8`, con los conteos y últimos cues indicados. Total actual: 8 rutas comprobadas en vivo de 16 pistas asociadas; 8 siguen pendientes, todas ligadas a adaptadores Wikimedia.
- La prueba del helper de fuente original pasó en CI #1645. El reproductor prioriza `content_metadata.source_page_url` y usa `catalog_source` como respaldo seguro; esto resuelve 15 fichas que tenían página canónica registrada pero un identificador de proveedor en `catalog_source`.
- No hubo logs de runtime con nivel error, warning o fatal en los 30 minutos consultados para este deployment.
- Límites: HTTP 200/WebVTT no demuestra sincronización real; no hubo reproducción física en Android. No se consultaron de nuevo los endpoints restantes que dependen de Wikimedia, para respetar los límites del proveedor.
- No se promovió Producción, no se cambió DNS, Supabase Production ni Stripe Live; no se compraron servicios.
## Revisión editorial y revalidación en Staging — 27 de diciembre de 2026

- **CI #1646** (run 52124370597, commit `783641bff29b1c40401811623afe1a68e915e983`) terminó **SUCCESS**; pasaron build, TypeScript, lint y todas las suites, incluida la prueba nueva de 24 correcciones editoriales.
- Vercel Staging deployment `dpl_ERYX7DqCvFiMzCMTc7di8k1jprmB` terminó **READY** con ese commit. Preview: https://noir-vault-oqpjbtlvr-cruzgalindocamiloandres574-8998.vercel.app/ .
- La ruta `/api/subtitles/cuando-recompensas-fallan-es-419` respondió HTTP 200, `text/vtt; charset=utf-8`, idioma `es-419`, cobertura `complete-dialogue` y encabezado `x-subtitle-editorial-review: reviewed-orthography-and-transcription`.
- El WebVTT de **Cuando las recompensas fallan** contiene 91 cues; el último termina a `00:04:44.600` (284.6 s). Comparado con el deployment anterior, se conservaron exactamente los 91 identificadores y las 91 líneas de tiempo.
- Se corrigieron 24 errores claros de ortografía, concordancia y transcripción. El crédito original de Janelle C. y la referencia a CC BY-SA 4.0 permanecen en la nota WebVTT; la adaptación se atribuye a NOIR VAULT y mantiene las condiciones share-alike.
- **Qué es el fuera de lugar** también recibió 4 correcciones editoriales de gramática y redacción regional. Su WebVTT conserva 111 cues, IDs y tiempos; el último termina a `00:03:52.160` (232.16 s).
- La portada y el catálogo público de cortos respondieron HTTP 200; se devolvieron 19 cortos. El alias estable de rama también sirvió las pistas editoriales corregidas.
- En el deployment actual `dpl_2Pp9mgqVwaStDgq6ueRMRSJ67xNJ` se revalidaron las ocho rutas asociadas: Cuando las recompensas fallan (91 cues), Qué es el fuera de lugar (111), THE DEADLINE (18), Morevna episodios 3 y 4 (59 y 61), Pepper & Carrot episodios 3, 4 y 6 (20, 22 y 98). Todas respondieron HTTP 200 y `text/vtt; charset=utf-8`.
- La segunda pista `/api/subtitles/fuera-de-lugar-es-419` también devuelve HTTP 200, 111 cues y `x-subtitle-editorial-review: reviewed-orthography-and-transcription`. Sus correcciones son: «sigamos la norma al pie de la letra», «¿Y eso qué quiere decir?», «Desde 2005, los rebotes no reinician la jugada» y «¿Dónde estaba el atacante cuando salió el pase?».
- La comparación entre la versión anterior y la nueva confirma que los 111 IDs y los 111 tiempos no cambiaron. La atribución de colaboradores originales, la licencia CC BY-SA 4.0 y la indicación de adaptación por NOIR VAULT se mantienen.
- Los dos endpoints corregidos fueron comprobados también a través del alias estable de Staging; ambos devuelven HTTP 200, la marca editorial y sus cue counts/timestamps.
- No se encontraron logs Vercel de error, warning ni fatal en los 30 minutos consultados para este deployment. No se probó sincronización física en Android.
- No se modificaron Producción, DNS, Supabase Production ni Stripe Live.
### Filtros públicos de idioma en el deployment READY — 27 de diciembre de 2026

- `/api/catalog?type=short&audio=latin&page=1` respondió HTTP 200 con **11** fichas; `/api/catalog?type=short&audio=spanish&page=1` respondió HTTP 200 con **10** fichas.
- Dos cortos aparecen en ambos filtros (Cuando las recompensas fallan y Qué es el fuera de lugar); la unión cubre los **19** cortometrajes publicados/disponibles.
- Los filtros representan metadatos de audio o pista de subtítulos. No certifican por sí mismos una escucha de toda la pista; `Wayuu – Sol, Sal, Sed` permanece con `pending_audio_sample_review` y el reproductor mantiene esa advertencia.
- Los títulos anime (2) y series (3) también se devolvieron por sus secciones correctas con las pistas de subtítulos asociadas y el idioma original identificado en el título/ficha.
## Límites

- No hubo reproducción física en Android durante esta revisión.
- El navegador de investigación no pudo abrir los endpoints API del preview; tampoco se dispone de conectividad de red desde el entorno de ejecución para probarlos directamente.
- CI #1640/1641 hizo pruebas controladas de Blender Studio, Able Player, Archive.org y Wikimedia Commons. Las fuentes Wikimedia con 429 se clasificaron como inconclusas; CI #1641 eliminó los reintentos y omitió variantes del host limitado.
- Se actualizaron claves de evidencia técnica en 8 fichas de cortos y 4 fichas adicionales (un corto y tres documentales), y se asociaron dos pistas de subtítulos ya revisadas a fichas de Staging. No se alteraron licencias, URLs de vídeo/audio, idioma, publicación ni elegibilidad Premium.
- No hubo reproducción física en Android ni verificación en vivo de sincronización de WebVTT.
- No se modificó Producción, DNS, Stripe Live ni la facturación.

## Evidencia de código revisada

- `app/api/subtitles/big-buck-bunny-es/route.ts`
- `app/api/subtitles/charge-es/route.ts`
- `app/api/subtitles/cosmos-laundromat-es/route.ts`
- `app/api/subtitles/elephants-dream-es-419/route.ts`
- `app/api/subtitles/glass-half-es-419/route.ts`
- `app/api/subtitles/spring-es/route.ts`
- `app/api/subtitles/sprite-fright-es/route.ts`
- `app/api/subtitles/deadline-es/route.ts`
- `app/api/subtitles/cuando-recompensas-fallan-es-419/route.ts`
- `app/api/subtitles/fuera-de-lugar-es-419/route.ts`
- `docs/STAGING_AUDIT_2026-12-27.md`
