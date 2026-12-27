# Plan de lanzamiento — NOIR VAULT

## Dos subtítulos latinoamericanos revisados y despliegue READY — 27 de diciembre de 2026

- **CI #1648** (run 52125201144, commit `322f450f93d4bd7ee2edd76b5c5e5d90e6af6956`) terminó **SUCCESS**. Pasaron build, TypeScript, lint, la prueba de revisión de subtítulos y todas las demás suites.
- **Vercel Staging** deployment `dpl_2Pp9mgqVwaStDgq6ueRMRSJ67xNJ`, commit `322f450f93d4bd7ee2edd76b5c5e5d90e6af6956`, terminó **READY**. Preview: https://noir-vault-9ibvched9-cruzgalindocamiloandres574-8998.vercel.app/
- **Cuando las recompensas fallan**: 24 correcciones editoriales; 91 cues; último 00:04:44.600. Se conservaron exactamente IDs y tiempos. Crédito Janelle C., CC BY-SA 4.0 y aviso de adaptación preservados.
- **Qué es el fuera de lugar**: cuatro correcciones editoriales; 111 cues; último 00:03:52.160. Se conservaron exactamente IDs y tiempos. Atribución original y CC BY-SA 4.0 preservadas.
- Ambos endpoints corregidos respondieron HTTP 200 y `text/vtt; charset=utf-8` en el deployment nuevo y en el alias estable, con encabezado `reviewed-orthography-and-transcription`.
- Los ocho endpoints WebVTT asociados fueron verificados en este mismo deployment: Cuando las recompensas fallan (91 cues), Qué es el fuera de lugar (111), The Deadline (18), Morevna 3 y 4 (59 y 61), Pepper & Carrot 3, 4 y 6 (20, 22 y 98). Todos devolvieron HTTP 200 y `text/vtt; charset=utf-8`.
- La portada y el catálogo respondieron HTTP 200; se devolvieron 19 cortos. No se encontraron logs de error, warning ni fatal en los 30 minutos consultados.
- La entrega WebVTT y los tiempos están verificados; la sincronización en reproducción continua de Android físico sigue pendiente. Ocho rutas Wikimedia adicionales siguen en pausa debido a los límites 429.
- Solo se desplegó `staging/noir-vault`; Producción, DNS, Supabase Production y Stripe Live no se modificaron ni promovieron.

## CI #1646 y despliegue de Staging verificado — 27 de diciembre de 2026
## Subtítulos es-419 revisados y despliegue READY — 27 de diciembre de 2026

- **CI #1646** (run 52124370597, commit `783641bff29b1c40401811623afe1a68e915e983`) terminó **SUCCESS**. Pasaron build, TypeScript, lint y todas las suites, incluida la nueva prueba de 24 correcciones editoriales.
- **Vercel Staging** deployment `dpl_ERYX7DqCvFiMzCMTc7di8k1jprmB`, commit `783641bff29b1c40401811623afe1a68e915e983`, terminó **READY**. Preview: https://noir-vault-oqpjbtlvr-cruzgalindocamiloandres574-8998.vercel.app/
- El adaptador es-419 de Cuando las recompensas fallan ahora corrige 24 errores ortográficos/gramaticales/de transcripción; mantiene 91 cues, los 91 IDs y exactamente los mismos 91 tiempos que la fuente anterior. El último cue sigue en 00:04:44.600.
- La respuesta incluye atribución original, crédito de Janelle C., CC BY-SA 4.0, declaración de adaptación NOIR VAULT y encabezado `x-subtitle-editorial-review`.
- El smoke test final devolvió HTTP 200 para la portada, el catálogo de 19 cortos y el endpoint de subtítulos corregido. No se encontraron logs de error, warning o fatal en los 30 minutos consultados.
- Esto valida entrega WebVTT y consistencia de tiempos, no sincronización en un Android físico. Ocho rutas Wikimedia siguen pendientes y no se repitieron mientras el proveedor conserva límites 429.
- Solo se desplegó `staging/noir-vault`; no se promovió Producción ni se modificaron DNS, Supabase Production o Stripe Live.

## CI #1645 y despliegue de Staging verificado — 27 de diciembre de 2026

- **CI #1645** (run 52122389494, commit `8848ce8d53c1c4d61c50e3a03b4ade20cbdc3172`) terminó **SUCCESS**. Build, TypeScript, lint y suites automatizadas pasaron, incluidas las nuevas pruebas de selección segura de página fuente.
- **Vercel Staging** deployment `dpl_EoymYfRpFmyCqLHN445G9GPsK135`, commit `e25b76edf672eb1781c051446cdca014cd8c6b8d`, terminó **READY**. Preview: https://noir-vault-8lm26btrx-cruzgalindocamiloandres574-8998.vercel.app/ .
- Portada y API de catálogo de cortos respondieron HTTP 200; 19 cortos se devolvieron en una sola página. Los dos detalles de cortos conectados devuelven correctamente sus páginas canónicas de origen.
- Las ocho rutas WebVTT comprobadas dieron HTTP 200, `text/vtt; charset=utf-8` y los conteos de cues revisados. Quedan ocho de las 16 rutas sin prueba en vivo; siete adaptadores dependen de Wikimedia y no se reintentaron por los límites 429.
- El reproductor ahora obtiene primero la página canónica HTTPS de `content_metadata.source_page_url`; `catalog_source` queda como fallback validado. La corrección se aplica a las 15 fichas que tenían fuente canónica pero un identificador de proveedor en el otro campo.
- No hay logs de error, warning o fatal de Vercel en los 30 minutos consultados. No hubo reproducción física Android ni sincronización continua demostrada.
- Los filtros públicos de idioma devolvieron 11 cortos en `audio=latin` y 10 en `audio=spanish`, con dos títulos en ambos grupos; la unión cubre los 19 cortos. `Wayuu – Sol, Sal, Sed` conserva la revisión auditiva pendiente, por lo que el filtro no debe confundirse con una escucha humana de cada pista.
- Solo se desplegó `staging/noir-vault`; Producción, DNS, Supabase Production y Stripe Live no se modificaron ni promovieron.
## Subtítulos latinoamericanos conectados en dos cortos — 27 de diciembre de 2026

- Se vincularon en Supabase Staging las pistas es-419 de **Cuando las recompensas fallan** y **Qué es el fuera de lugar** con las rutas same-origin ya implementadas. Ambas se ofrecen en los controles de subtítulos y no se activan por defecto.
- **Pasión Oriental** conserva audio original es-AR y **Qué es un algoritmo** es-CO; ambas cumplen el criterio de audio latino sin necesitar doblaje.
- Los cuatro cortos siguen pendientes de verificación de entrega de vídeo. El último sondeo Wikimedia quedó inconcluso por HTTP 429 y no se registró como fallo ni como reproducción confirmada.
- Los dos endpoints WebVTT ya se comprobaron en vivo con HTTP 200; la sincronización durante reproducción en Android físico continúa pendiente. No se alteraron derechos, URL de medios, audio, idioma, publicación ni producción.

## Auditoría de fuentes y reducción de reintentos — 27 de diciembre de 2026

- **CI #1640** (run 52119393570, commit `83a990bc63ad0e9dfd254aa9be7863a90881a97e`) terminó **SUCCESS**. La prueba dedicada registró HTTP 206 y `video/mp4` para 8/8 cortos Blender Studio/Able Player. No descarga el archivo completo; verifica solo un byte mediante Range.
- **CI #1641** (run 52120006876, commit `a6b4f9a7719dd7a54b7b312850ed7a3a241ba99d`) terminó **SUCCESS**. Build, TypeScript, lint y las suites de catálogo, autenticación, licencias, importación y Premium pasaron.
- **Respeto de límites:** se quitaron los reintentos automáticos de los sondeos de Ehécatl y de Historias de conocimiento libre. Un HTTP 429/5xx o error de red ahora se registra como inconcluso y detiene más solicitudes al host limitado. CI #1641 comprobó Archive.org de forma independiente y omitió el espejo de Wikimedia al recibir 429, sin repetirlo.
- **Resultados adicionales de CI #1641:** Historias de conocimiento libre 1080p/480p respondió HTTP 206 video/webm; los MP4 primarios de Buscando lugar, Nuestras maestras y Tragedia dorada respondieron HTTP 206. Los espejos Commons de Buscando lugar y Nuestras maestras quedaron inconclusos por 429.
- **Staging:** se añadieron notas técnicas de rango a las fichas de Historias de conocimiento libre, Buscando lugar, Nuestras maestras y Tragedia dorada, conservando sus estados de publicación, licencias, idioma, URLs, pistas de audio/subtítulos y sus pruebas previas de Chromium móvil.
- **Recuento Supabase Staging:** 32 audiovisuales públicos/disponibles; 20 fichas con evidencia HTTP Range guardada; 11 con pruebas Chromium móvil simulado; 1 con un endpoint embed HTTP 200. Las categorías se solapan y no representan pruebas de reproducción completa. De los 19 cortos publicados/disponibles, 4 siguen sin prueba individual porque Wikimedia devolvió HTTP 429.
- **NOIR VAULT de cortos:** ocho fichas ya guardan `verified_http_range_video_mp4`; El Corredor Verde de Cali conserva `verified_http_range_video_webm`. Las otras cuatro variantes pendientes siguen inconclusas, no fallidas.
- **Límites:** ni HTTP 206 ni la existencia de una ruta WebVTT certifican reproducción continua, sonido, sincronización de subtítulos o compatibilidad física con Android. Sigue pendiente la prueba sostenida en un teléfono Android.
- Los commits de esta etapa modifican los scripts de CI, datos técnicos de Staging y documentación; no cambian el runtime de la aplicación, no requieren despliegue web y no han sido promovidos a Producción. Producción, DNS, Supabase Production, Stripe Live, secretos y facturación siguen intactos.

## Refuerzo de derechos Premium y nueva publicación de Staging — 27 de diciembre de 2026

- **Seguridad Premium:** `hasSafePremiumPlayback` ahora exige de forma autocontenida permiso de reutilización comercial afirmativo, fundamento comercial no vacío, fundamento/licencia no vacíos, al menos una URL pública HTTPS de evidencia validada, ausencia de notas de revisión pendientes y una fuente multimedia admitida. Una URL de vídeo reproducible por sí sola ya no satisface la compuerta Premium.
- **Pruebas:** GitHub Actions NOIR VAULT CI #1638 (run 52118711407), commit `f55bc93af759a996ad55405369b9be745ad92e95`, terminó **SUCCESS**. Pasaron build de Next.js, TypeScript, lint y todas las suites automatizadas, incluidas reproducción Premium, URLs de evidencia y elegibilidad administrativa.
- **Staging:** deployment `dpl_2KZf5cc7Qcv3zjihRUk4VQoexFoa`, commit `f55bc93af759a996ad55405369b9be745ad92e95`, alcanzó **READY** en el target `staging`. Next.js completó 51/51 páginas estáticas. Preview: https://noir-vault-4v88c2dwi-cruzgalindocamiloandres574-8998.vercel.app. Alias de rama: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app. No se promovió a Producción.
- **Runtime:** no aparecieron registros de nivel error/warning/fatal para el deployment en la consulta de los últimos 30 minutos; Vercel tampoco informó errores de runtime agrupados en la última hora. Esto no sustituye una prueba HTTP externa ni una sesión real.
- **Límite de smoke externo:** las herramientas disponibles no pudieron resolver el host del Preview para probar HTTP; no se afirma que `/`, `/login`, `/registro`, `/planes` o `/api/catalog` hayan devuelto 200 en esta revisión. La prueba manual en un Android físico, incluyendo reproducción sostenida, sonido, búsqueda y subtítulos, sigue pendiente.
- **Catálogo de cortos (recuento actualizado tras CI #1640/1641):** en Staging hay 19 cortometrajes publicados/disponibles; 4 siguen sin prueba individual por respuestas HTTP 429 de Wikimedia. Ocho fichas conservan `verified_http_range_video_mp4` y El Corredor Verde de Cali `verified_http_range_video_webm`. Las respuestas 206 acreditan entrega parcial por rangos, no reproducción completa ni prueba Android.
- **Protección de proveedor:** los sondeos de Wikimedia que recibieron HTTP 429 se registraron como inconclusos y se detuvieron; no se insistió ni se marcaron los archivos como rotos.
- Producción, DNS, dominio personalizado, Supabase Production, Stripe Live, claves y facturación no se modificaron. No se contrató ningún servicio.

## Corrección de mensajes de audio y validación del nuevo Preview — 26 de diciembre de 2026

- **Hallazgo corregido:** la portada y el filtro de catálogo respetaban la bandera de idioma y los subtítulos, pero el reproductor solo reconocía una pista de audio alternativa verificada. Como resultado, algunas fichas con audio original latino verificado por muestras y procedencia mostraban un aviso incorrecto de “pista no verificada”.
- **Cambio en código:** se añadió getPlayerAudioLanguageNote en lib/catalog-language-coverage.ts. El reproductor distingue pista directa verificada, audio original latino verificado por evidencia de la fuente, idioma latino declarado con comprobación pendiente, español genérico y fallback de idioma desconocido. La metadata language_verification_status ahora se conserva en el objeto Film para esa decisión.
- **Pruebas:** lib/catalog-language-coverage.test.ts suma cuatro escenarios nuevos; la suite completa de cobertura de idioma pasó 16/16 en ejecución local. GitHub Actions NOIR VAULT CI #1633 (run 52005533301), commit bdc445c1f3058e217eea58616b039b1593a3480a, terminó SUCCESS. Incluyó build, TypeScript, lint y suites automatizadas del repositorio.
- **Vercel Staging:** deployment dpl_F8xyrFyu3T7nLEZosi2vjFBDWzDL, commit bdc445c1f3058e217eea58616b039b1593a3480a, alcanzó READY. Build de Next.js completado; se generaron 51/51 páginas estáticas. Alias de Staging: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app. No se promovió a Producción.
- **Smoke web:** portada, /login, /registro y /planes responden HTTP 200. La API pública devuelve Atormentados y Wayuu en sus secciones correspondientes.
- **Validación del mensaje real del reproductor:** Chromium headless con viewport móvil 390×844 abrió Atormentados y Amapola; ambos mostraron “Audio original latinoamericano verificado por la evidencia de la fuente.” No hubo errores de página. La corrección ya está servida por el deployment nuevo.
- **Reproducción en Chromium móvil simulado:** Amapola llegó a readyState=4, avanzó a 2.15 s de 186.04 s, 1920×1080, sin MediaError, errores de página ni fallas de solicitudes. Esto no certifica reproducción continua ni prueba en el teléfono físico del usuario.
- **Otros cuatro ensayos de player anteriores:** Atormentados, Amapola, ¿Cómo funciona un vinilo? y Pepper & Carrot episodio 3 alcanzaron readyState=4 en Chromium móvil simulado. Pepper & Carrot 3 cargó su pista de subtítulos es-419 con 20 cues y mode=showing. Se conserva la distinción de que esto es emulación de navegador móvil, no dispositivo Android real.
- **Ensayo inconcluso:** Morevna episodio 3 cargó sus 59 cues de subtítulos en modo visible, pero el video no alcanzó readyState suficiente ni avanzó. La descarga de fuente falló con respuesta 4XX; se detuvieron los reintentos. No se declara averiada ni reproducible hasta repetir con una fuente accesible.
- **Reservas de idioma:** la consulta pública todavía encuentra dos fichas con has_latin_spanish=true pero sin language_verification_status ni muestras auditivas registradas: Caja Negra (es-AR) y Wayuu (es-CO). El reproductor debe mostrarlas como verificación pendiente o como reproductor oficial externo, no como audio probado por NOIR.
- **Cobertura del catálogo tras la sesión:** 32 fichas audiovisuales públicas/disponibles; 19 con alguna evidencia individual de entrega o reproducción registrada; 11 con prueba identificada como móvil/Chromium móvil; 7 con estado HTTP Range; 1 con prueba de endpoint embed. Los estados son categorías de evidencia guardadas, no 19 pruebas de reproducción completa. El filtro de idioma sigue en 19 audio latino declarado y 13 subtítulos completos verificados, sin fichas que carezcan de ambas opciones según la metadata.
- No se cambiaron estados published/status, licencias, URLs, subtítulos ni permisos de ninguna ficha como parte del fix UI. Producción, DNS, Stripe Live, secretos y configuración de facturación permanecen intactos.

Resultado: corrección del mensaje de audio integrada, pruebas locales y CI aprobadas, deployment de Staging READY y validación del mensaje en el reproductor confirmada. Sigue pendiente la prueba de un Android físico y la verificación auditiva de Caja Negra y Wayuu.


## Nuevas pruebas de cuatro cortometrajes en Staging — 26 de diciembre de 2026

- Se probaron por HTTP Range las fuentes originales de **Atormentados (2025)**, **Amapola: Los campesinos no son criminales**, **¿Cómo funciona un vinilo?** y **Wayuu – Sol, Sal, Sed**. Las cuatro respondieron HTTP 206, Content-Type video/webm y Content-Range válido.
- Se comprobaron también dos respaldos: Atormentados 480p y Amapola 720p; ambos respondieron HTTP 206 con video/webm.
- ffprobe inspeccionó Atormentados, Amapola, Vinilo y Wayuu: los cuatro tienen VP9 1920×1080 + Opus. Duraciones observadas: 221.870 s, 186.041 s, 176.207 s y 391.635 s, respectivamente. Es metadata del stream remoto; no se descargó ni alojó una copia nueva.
- Se actualizaron únicamente las claves de evidencia técnica playback_verification_status y playback_verification_note de las cuatro filas existentes en Staging. No se cambiaron status, published, licencia, URL, idioma ni subtítulos. Para Atormentados y Amapola el texto del estado señala expresamente sus respaldos comprobados; para Vinilo y Wayuu solo se marca verificación del archivo principal.
- Estas pruebas no equivalen a reproducción sostenida en un teléfono Android, sincronización de subtítulos ni experiencia del reproductor de NOIR VAULT; las notas lo dejan explícito.
- Recuento posterior en las 32 fichas audiovisuales disponibles: **12** tienen alguna evidencia individual de reproducción/entrega registrada; **7** incluyen prueba móvil/navegador móvil, y **5** tienen evidencia HTTP Range. Por sección: anime 0/2, documentales 5/7, película 1/1, series 0/3 y cortos 6/19.
- El filtro de idioma permanece sin brechas: 19 fichas con audio latino y 13 con subtítulos completos verificados.
- Producción, DNS, Stripe Live, secretos y permisos de facturación no se tocaron. No hubo coste de servicio nuevo.

Resultado: cuatro cortometrajes más tienen evidencia técnica concreta de entrega y metadatos de archivo; la cobertura total documentada sube de 8 a 12 fichas. Sigue pendiente reproducción continua real en Android.


## Comprobación de las 14 rutas de subtítulos en Staging — 26 de diciembre de 2026

- Se probaron las 14 rutas /api/subtitles/* asociadas a las pistas de subtítulos de contenido audiovisual publicado y disponible en el alias estable de Staging. Las 14 respondieron HTTP 200 con Content-Type text/vtt; el cuerpo empieza con WEBVTT.
- La comprobación estructural encontró entre 18 y 212 cues por archivo. Todas las pistas tienen timestamps en orden no decreciente y cada cue tiene duración positiva. Se verificaron Morevna episodios 3–4; La triste historia del transporte público en Bogotá; Pepper & Carrot episodios 3, 4 y 6; Big Buck Bunny; Charge; Cosmos Laundromat; Elephants Dream; Glass Half; Spring; Sprite Fright y The Deadline.
- Esta prueba confirma entrega HTTP y estructura VTT; no confirma por sí misma que cada frase esté bien traducida, que los subtítulos cubran absolutamente todos los sonidos relevantes, ni que se sincronicen visualmente en el reproductor de Android. Se conserva esa prueba de dispositivo como pendiente.
- No se cambiaron rutas, archivos de subtítulos ni filas de catálogo. Producción, DNS, Stripe Live y secretos siguen intactos.

Resultado: 14/14 endpoints VTT responden y las 14 pistas pasan la validación estructural básica.


## Auditoría de idioma y estado de pruebas móviles — 26 de diciembre de 2026

- Consulta de solo lectura a public.movies sobre fichas audiovisuales públicas con published=true y status=available (películas, documentales, cortos, series y anime): 32 registros.
- Política de idioma: 19 registran audio latino y 13 registran subtítulos en español completos y verificados. La consulta no encontró ningún registro que carezca de ambas opciones. Esto comprueba metadata y el estado verified de las pistas; no sustituye una revisión humana de sincronía o visualización en cada dispositivo.
- Evidencia de reproducción guardada por ficha: 8 de 32 tienen algún playback_verification_status; 7 de esas 8 fichas tienen verificación identificada como móvil/navegador móvil. Una más conserva prueba HTTP Range + ffprobe. 24 no tienen una prueba individual documentada en ese campo.
- Por tipo: anime 0/2 con prueba registrada; documentales 5/7; película 1/1; series 0/3; cortos 2/19. Las cifras significan evidencia registrada, no que el resto esté roto. Los tests de CI #1627 fueron representativos y limitaron las consultas al detectar HTTP 429, por lo que tampoco certifican todas las fuentes.
- El test de red actual para cortos de Wikimedia (scripts/test-spanish-latin-shorts-streams.mjs) prueba cinco títulos y sus versiones 1080p/720p; el test de Commons (scripts/test-commons-rebelion-720p.mjs) comprueba cuatro títulos representativos. Ambos se detienen ante 429/5xx y registran la limitación como inconclusa, evitando insistir contra el proveedor. No se hizo un barrido masivo para no provocar bloqueos.
- Prioridad de verificación siguiente: tres episodios de la serie Pepper & Carrot, dos episodios Morevna, el embed de Caja Negra, el archivo directo de La triste historia del transporte público en Bogotá y los streams de cortos que todavía no tienen evidencia individual. Se deben comprobar pistas/subtítulos en el player y, cuando el origen lo permita, HTTP Range y Content-Type; solo una prueba sostenida en Android permite afirmar playback continuo en ese dispositivo.
- No se modificaron estados de catálogo, fuentes, subtítulos ni filas. No se ocultó ni retiró contenido por falta de una marca de prueba. Staging, Producción, DNS, Stripe Live y secretos permanecen sin cambios.

Resultado: el catálogo público cumple la regla de idioma según su metadata (19 audio latino, 13 subtítulos completos; cero brechas encontradas), pero la cobertura de pruebas móviles es insuficiente y queda registrada como trabajo pendiente, no como fallo confirmado.


## Nuevos prospectos de animación cubana y documentales Pressenza — 26 de diciembre de 2026

### Animación cubana: Animados ICAIC

- El canal **Animados ICAIC** se describe como productor de dibujos animados cubanos; el canal institucional **Cine cubano ICAIC** lo incluye entre sus canales destacados. Una fuente académica de la Universidad de Florida identifica *El Hombre Agradecido* como animación dirigida por Tulio Raggi y producida por ICAIC. Fuentes: https://www.youtube.com/@AnimadosICAIC, https://www.youtube.com/@CinecubanoICAIC y https://cubanstudies.history.ufl.edu/joyas-del-archivo-es/el-hombre-agradecido-the-grateful-man-1991/.
- **El Hombre Agradecido** (Tulio Raggi, 1990; remake de *El tipo agradecido*, 1966): copia Commons de 6 min 38 s, WebM VP9/Opus, 640×480; Commons declara CC BY 3.0 y atribución a Animados ICAIC. La misma ficha avisa expresamente que el permiso de la copia externa aún no ha sido confirmado por un revisor de Commons. Fuente: https://commons.wikimedia.org/wiki/File:El_Hombre_Agradecido.webm.
- **Elpidio Valdés fuerza la Trocha**: corto de 8 min 38 s, WebM 720×480, subido al canal Animados ICAIC en junio de 2024; Commons declara CC BY 3.0, pero marca la licencia como pendiente de revisión. Fuente: https://commons.wikimedia.org/wiki/File:Elpidio_Vald%C3%A9s_fuerza_la_Trocha.webm.
- **El Profesor Bluff**: corto de Tulio Raggi, copia WebM de 5 min 31 s, 640×480, subido al canal Animados ICAIC en junio de 2024; Commons declara CC BY 3.0 y también marca la licencia como pendiente de revisión. Fuente: https://commons.wikimedia.org/wiki/File:El_Profesor_Bluff.webm.
- **Decisión para los tres cortos:** no crear filas ni publicar todavía. La presencia del canal productor y la declaración CC BY 3.0 son indicios útiles, pero Commons todavía no verificó la licencia en esas copias. Antes de la admisión se debe obtener confirmación documental de que Animados ICAIC/ICAIC controla los derechos de la obra, música y demás elementos, que la licencia comercial cubre la versión íntegra exacta, y que la pista de audio es español latino completo. Las copias localizadas son SD (640×480 o 720×480), por lo que no se usarán como destacado premium hasta evaluar calidad visual y de audio. No se infiere una aprobación por parte del estudio ni de ICAIC.
- *Los Pueblos Dormidos* (1947), copia del Museo del Cine Pablo Ducrós Hicken, se deja fuera de la selección actual: Commons marca su CC BY 3.0 como pendiente de revisión y la metadata describe 20 minutos, mientras la copia WebM dura 22 min 55 s. Hay que resolver derechos de archivo, música y duración antes de considerar una ficha. Fuente: https://commons.wikimedia.org/wiki/File:Los_Pueblos_Dormidos_%281947%2C_Leo_Fleider%29.webm.

### Documentales latinoamericanos de Pressenza

- Pressenza presenta *Ellas sienten que amanecerá* (2019), 56 min, HD, versión original en español, narración en español e inglés, subtítulos en español y rodaje en Chile, Perú, Ecuador, Colombia y México. Está dirigido por Aníbal Feres. Pressenza dice que quedó liberado para difusión por otros canales y facilita el contacto de Pía Figueroa para solicitar el documental. Fuentes: https://www.pressenza.com/es/catalogo-de-documentales/ y https://www.pressenza.com/es/2020/05/documental-ellas-sienten-que-amanecera-se-estrena-en-colombia/.
- *Tupac Amaru, algo está cambiando* (2012), 65 min, HD, versión original y narración en español, rodado en Argentina, de Federico Palumbo y Magalí Buj. Pressenza publica tráiler y contacto de Magalí Buj para solicitar la película. Fuente: https://www.pressenza.com/es/catalogo-de-documentales/.
- Pressenza describe su catálogo de documentales como disponible bajo una “Licencia Creative Commons 4.0” y menciona la difusión gratuita por canales de televisión; su página institucional también habla de CC 4.0 sin identificar la variante exacta. No debe suponerse que esto autoriza una suscripción de pago, VOD comercial o la reutilización de música/terceros. La propia entidad indica que se soliciten los documentales a sus responsables. Antes de importar se requiere copia exacta, versión de licencia completa y permiso escrito para streaming comercial por suscripción en Colombia, además de revisar audio, subtítulos, créditos y derechos de participantes/música. Fuente: https://www.pressenza.com/es/acerca-de-nosotros/.
- **Orden de contacto sugerido:** primero Pía Figueroa por *Ellas sienten que amanecerá* (mejor coincidencia con historias latinoamericanas y versión original en español); después Magalí Buj por *Tupac Amaru, algo está cambiando*. No se envió ningún mensaje ni se creó contenido. La clasificación de audio latino se mantiene pendiente de escucha: “versión original en español” por sí sola no prueba dialecto latino ni continuidad de la pista.
- Consulta de solo lectura a `public.movies`: ninguno de los seis títulos prospecto (los tres ICAIC, *Los Pueblos Dormidos*, *Ellas sienten que amanecerá* y *Tupac Amaru, algo está cambiando*) figura actualmente en la base de datos de Staging. No se insertaron ni se modificaron filas.

**Resultado:** quedan tres cortos cubanos de animación y dos documentales latinoamericanos como pistas de adquisición, con los permisos y la revisión de audio claramente pendientes. No se amplía el catálogo visible con contenido de derechos inciertos o calidad insuficientemente evaluada.


## Auditoría del candidato colombiano y smoke de Staging — 26 de diciembre de 2026

- **La rebelión de los estudiantes (2014)** ya tiene una ficha en `public.movies` (ID `e478e468-3f31-4623-b30e-627a684e67d2`), tipo documental. No se duplicó ni se publicó: sigue `published=false`, `status=soon`, sin URL de reproducción activa y con `commercial_reuse_permitted=false`.
- **Idioma:** conserva audio original colombiano (`es-CO`), marcado como español latino verificado. La metadata registra dos muestras separadas del documental detectadas como español. No necesita doblaje ni subtítulos para cumplir la preferencia de idioma.
- **Archivo y duración:** Commons registra WebM VP9/Vorbis, 1920×1080, duración exacta del archivo 1 h 7 min 14 s. La Universidad del Valle describe la obra como documental de 70 minutos. Se conserva la duración del archivo fuente en la ficha y no se publica una duración redondeada como si fuera exacta. Fuentes: https://commons.wikimedia.org/wiki/File:La_Rebeli%C3%B3n_de_los_Estudiantes.webm y https://www.univalle.edu.co/lo-que-pasa-en-la-u/rebelion-estudiantes.
- **Licencia:** Wikimedia Commons declara CC BY 3.0, atribuye la obra a Indira Gironza y registra que un revisor verificó la licencia original de YouTube en noviembre de 2015. La ficha conserva atribución y enlace. Fuente: https://creativecommons.org/licenses/by/3.0/.
- **Bloqueo de derechos:** la propia ficha acredita composición musical de Eliseo Benavides. No se encontró evidencia independiente del acuerdo del compositor ni de que la autorización original cubra puesta a disposición comercial por suscripción de NOIR VAULT en Colombia. Se mantiene la reproducción bloqueada hasta documentar el alcance del permiso de todos los titulares pertinentes; esto es una reserva preventiva, no una declaración de infracción. La revisión interna registra la referencia a la Ley 23 de 1982 de Colombia y requiere evaluación de alcance antes de habilitar la obra.
- **Prueba del Preview:** búsqueda pública de `La Rebelión de los Estudiantes` devuelve cero resultados. Consultas de reproducción por tipo devolvieron 1 película, 7 documentales, 19 cortos, 3 registros de serie y 2 de anime. Las consultas de Ulises y Caja Negra devuelven sus fichas, pero sus mecanismos de reproducción son distintos (archivo MP4 y embed externo respectivamente).
- **Smoke HTTP adicional:** `/`, `/login`, `/registro` y `/planes` responden HTTP 200. El deployment Staging `dpl_GQzsknxCXqRye5E4ySNCvHnB9kkE` continúa `READY` sobre el commit `c41b59a0884c0d89091ca90a170ed300fe58496c`. La consulta de Vercel de los últimos 30 minutos no mostró eventos `error/fatal`; el plan Hobby no permitió consultar una ventana más larga. Estos resultados HTTP no demuestran una sesión real de usuario ni reproducción continua en Android.
- **Alcance:** no se modificaron filas, migraciones ni código de la aplicación. Producción, DNS, Stripe Live y secretos permanecen intactos.

**Resultado:** la ficha colombiana queda conservada como candidata interna con audio regional verificado y archivo identificado, pero oculta por la revisión de derechos musicales y de streaming comercial. No se añade contenido nuevo mientras la autorización no esté documentada.




## Filtro de licencias comerciales: obras descartadas — 26 de diciembre de 2026

- **La Educación Prohibida:** la propia publicación oficial declara CC BY-NC-SA 3.0 y permite compartir/adaptar sólo sin fines de lucro. No entra en la suscripción de pago sin licencia comercial adicional. Fuente: https://www.youtube.com/watch?v=-1Y9OqSJKCc.
- **Iximulew, Tierra Revuelta:** VacaBonsai enlaza la película completa en Internet Archive bajo CC BY-NC-SA; la condición NC impide usar esa licencia para el catálogo comercial. No importar salvo autorización comercial escrita. Fuente: https://vacabonsai.org/2018/08/27/iximulew-tierra-revuelta/.
- **Jugando en la naturaleza:** Creative Commons Uruguay registra CC BY-NC-SA; descartado para membresía comercial sin permiso adicional. Fuente: https://festival.creativecommons.uy/rios-libres-jugando-en-la-naturaleza/.
- **Toca rápido o muere:** Creative Commons Uruguay registra CC BY-NC-SA; descartado para membresía comercial sin permiso adicional. Fuente: https://festival.creativecommons.uy/toca-rapido-o-muere/.
- **Hard as Indie:** Creative Commons Uruguay registra CC BY-NC-SA 4.0; descartado para membresía comercial sin permiso adicional. Fuente: https://festival.creativecommons.uy/hard-as-indie/.
- La revisión distingue CC BY-ND 4.0 (permite compartir comercialmente copias sin adaptar) de las licencias NC (no permiten uso comercial bajo esa licencia). No se añade ni se publica ninguno de estos títulos descartados.

## Nuevo candidato documental latino: Ríos Libres — 26 de diciembre de 2026

- **Ríos Libres: Se hace camino al marchar** (Argentina, 2014), realizado por Gustavo Adolfo Carbonell y Elián Guerín, es un documental sobre la movilización contra las represas en Misiones. La ficha de Creative Commons Uruguay declara 54 minutos y licencia CC BY-ND; su reproductor enlaza un vídeo de YouTube titulado con el nombre de la obra. Fuentes: https://festival.creativecommons.uy/rios-libres-jugando-en-la-naturaleza/ y https://youtu.be/FPNLIL-YWIo.
- Creative Commons identifica la licencia enlazada como **CC BY-ND 4.0**. Esta permite compartir la obra incluso con fines comerciales, exige atribución, y no permite distribuir versiones modificadas. Para NOIR VAULT sólo sería aceptable enlazar/reproducir la copia íntegra y sin alteraciones, conservando créditos y licencia; no se recodificará, doblará, subtitulará encima, editará ni recortará el archivo sin un permiso adicional. Fuente: https://creativecommons.org/licenses/by-nd/4.0/deed.es.
- Fuentes en español adicionales confirman que la obra es un documental argentino y que su lengua es español; algunos catálogos consignan 55 o 56 minutos. Existe por tanto una variación de 54–56 minutos entre fichas. Fuentes: https://www.biodiversidadla.org/Multimedia/Video/Video-Argentina-Rios-Libres, https://festiver.org/historia-festiver-2015/ y https://mubi.com/es/us/films/free-rivers-the-way-is-done-when-leaving.
- **Decisión:** candidato prometedor, aún no admitido ni insertado en la base de datos. La página original del proyecto no pudo verificarse en esta revisión; el enlace de vídeo está en una ficha del festival y no se confirmó independientemente la titularidad del canal ni que la licencia abarque música, imágenes de archivo, intérpretes y demás elementos de terceros. Antes de importarlo se necesita confirmación de los realizadores o del titular, fijar la copia exacta y duración, comprobar que el audio completo es español latino y probar reproducción continua en Android.
- La consulta del Preview confirma que la obra aún no está en el catálogo público (búsqueda `Ríos Libres`: cero resultados). La ficha de `15M: Excelente. Revulsivo. Importante` también continúa oculta (`15M`: cero resultados); `Ulises` y `Caja Negra` siguen respondiendo en la API pública de reproducción interna.
- No se creó una fila de catálogo para Ríos Libres y no se alteró el contenido de Producción. No se descargó ni alojó el archivo del tercero.

**Resultado:** nuevo candidato regional localizado y filtrado por licencia; se mantiene en revisión hasta confirmar derechos de todos los elementos de la copia exacta, audio e integridad del vídeo.


## CI #1629, Preview Staging y filtro estricto de idioma — 26 de diciembre de 2026

- **GitHub Actions:** CI #1629, run `51998271692`, commit `c41b59a0884c0d89091ca90a170ed300fe58496c`, terminó **SUCCESS**; las 60 etapas finalizaron correctamente, incluidas la nueva prueba del límite de duración de Internet Archive, build/TypeScript, derechos, idioma y lint.
- **Vercel Staging:** el commit se desplegó manualmente en el target `staging`, deployment `dpl_GQzsknxCXqRye5E4ySNCvHnB9kkE`, estado **READY**. Alias asignado: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app. No se promovió a Producción.
- **Smoke HTTP del nuevo Preview:** portada HTTP 200; `/api/catalog?page=1` HTTP 200 con 20 fichas de esa página. Las consultas de reproducción interna por sección devolvieron HTTP 200 y 1 película, 7 documentales, 19 cortos, 3 episodios de series y 2 de anime. Esto confirma que el API entrega fichas filtradas, pero no sustituye la reproducción física en Android.
- **Política de idioma aplicada en Staging:** `15M: Excelente. Revulsivo. Importante` se retiró de publicación (`published=false`, `status=soon`) porque su audio es es-ES y la pista sólo cubre los diálogos, sin transcribir la canción final. Se conservó el archivo y la pista existente, marcada no verificada; se registró que necesita una versión completa de subtítulos antes de volver a publicarse.
- **Estado de la biblioteca larga:** tras ese filtro quedan 8 largometrajes/documentales disponibles con `has_latin_spanish=true`. La película `Ulises`, `El trabajo del futuro`, `Caja Negra` y el resto deben conservar su verificación individual de reproducción; el resultado HTTP 200 del catálogo no demuestra reproducción completa en Android.
- **Duraciones de archivo:** consulta posterior confirma 0 registros no-audiolibro sobre 24 horas; los 215 casos sobre 24 horas pertenecen a audiolibros. La ficha Gould permanece oculta y con la duración vacía, en revisión pendiente (`runtime_review_required=true`).
- **Candidato Silvia (2014):** Commons describe la copia completa de Paula Kuschnir / Wayruro Comunicación Popular como WebM 1280×720, 66 min 50 s, CC BY 3.0, y enlaza al vídeo original de Paula Kuschnir. Aún no se ha confirmado el dialecto del audio a lo largo del filme ni se ha probado el reproductor; permanece `soon`. Fuentes: https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm y https://creativecommons.org/licenses/by/3.0/.
- **Candidato Freenet (2016):** Creative Commons Uruguay describe una versión de 94 minutos con subtítulos en español, declara CC BY y enlaza el reproductor Vimeo `176197742`. El vídeo de `161511483` publicado por Molotov Filmes declara CC BY 4.0, pero es otra versión subtitulada en portugués; sirve como evidencia de la licencia declarada por el productor para la obra, no como prueba independiente de los derechos de esa pista/traducción española concreta. Antes de publicar hay que confirmar la autorización y versión exactas del embed español, la integridad de subtítulos y la reproducción continua. Fuentes: https://festival.creativecommons.uy/freenet-2/ y https://vimeo.com/161511483.
- **Caja Negra:** la página del festival CC Uruguay registra CC BY-SA 4.0; el vídeo de Quilomba describe audio en español y la producción argentina (es-AR). Se mantiene como candidato reproducible por embed, pero falta prueba completa de player/Android y resolver la diferencia de duración publicada entre la ficha de 55 minutos y la descripción del vídeo de 47:50. Fuentes: https://festival.creativecommons.uy/caja-negra/ y https://www.youtube.com/watch?v=zhjVVrVHsrQ.
- Producción, DNS, Stripe Live y secretos productivos sin cambios. No se crearon cuentas, no se habilitó cobro ni se contrató un servicio nuevo.

**Resultado:** CI y Preview de Staging aprobados; el filtro de idioma sacó de publicación una obra cuya subtitulación está incompleta; las fichas candidatas siguen ocultas hasta superar idioma, derechos y reproducción real.


## Auditoría de duraciones de archivo y nuevo candidato latino — 26 de diciembre de 2026

- **Defecto de importación corregido:** un registro privado de Prelinger, `[Gould can S-8: San Francisco Transportation Scenes]`, había recibido `runtime_seconds=575848023` y por eso mostraba 9.597.467 minutos. El valor supera cualquier duración razonable para un programa del catálogo. Se limpió únicamente su `runtime_minutes` y `duration`, se invalidó la revisión anterior y se volvió a poner en la cola de verificación del metadato de vídeo. La ficha sigue `published=false`, `status=soon`, sin reproducción y sin autorización comercial.
- **Prevención en código:** `lib/internet-archive-import.ts` rechaza ahora duraciones superiores a 24 horas, tanto numéricas como textuales, y permite que el parser pruebe después los campos de duración de los archivos de vídeo. El límite evita interpretar cantidades arbitrarias, por ejemplo tamaños de archivo, como segundos. Pruebas nuevas cubren el valor erróneo, el máximo de 24 horas y la recuperación mediante la longitud del MP4.
- **Cambio de código:** parser `5570ecaa61cbd533e60b00f4305117220f3969a5`; pruebas `c41b59a0884c0d89091ca90a170ed300fe58496c`. CI #1629, run `51998271692`, se lanzó automáticamente para el commit de pruebas; su resultado se registra al finalizar.
- **Control de alcance:** una consulta posterior encontró que los otros 215 registros con más de 24 horas son audiolibros; no se tocaron. No se alteraron estados de publicación, enlaces, licencias ni duraciones de las demás fichas.
- **Nuevo candidato, aún no publicado — Silvia (2014):** Wikimedia Commons identifica a Paula Kuschnir / Wayruro Comunicación Popular, registra la obra completa en WebM de 1 h 06 min 50 s, 1280×720 y licencia CC BY 3.0. La página documenta la publicación original en el canal YouTube de Paula Kuschnir y la revisión de licencia. La ficha de NOIR VAULT permanece `soon`: falta revisar muestras de audio repartidas por el largometraje y validar el stream en el reproductor móvil. Fuentes: https://commons.wikimedia.org/wiki/File:Silvia_-_2014_-_Documental_de_Paula_Kuschnir_de_Wayruro_Comunicaci%C3%B3n.webm y https://creativecommons.org/licenses/by/3.0/.
- **Otros candidatos:** `Freenet` sigue pendiente porque la copia documentada usa audio alemán con subtítulos en español y aún no se validó la pista completa en el reproductor; `Caja Negra` conserva el embed del canal de Quilomba y la licencia CC BY-SA 4.0 confirmada por Creative Commons Uruguay. No se abrió ni publicó ninguna ficha nueva.
- No se modificó Producción, DNS, Stripe Live, secretos ni configuración de facturación. No se contrató ningún servicio.

**Resultado:** se eliminó una duración imposible de una ficha oculta y se incorporó un límite preventivo al importador; el trabajo sobre nuevos largometrajes mantiene los filtros de derechos, idioma y reproducción real.

## CI #1627: validación final con parada ante límites del proveedor — 26 de diciembre de 2026

- GitHub Actions #1627, run `51997156535`, commit `39a91da81c0caf5393a2f6afea5ec93900c5e0bf`, terminó **SUCCESS**. Build/TypeScript, migraciones PostgreSQL, pruebas de idioma y filtros, seguridad de autenticación/origen, derechos, Stripe guard y lint pasaron.
- **Commons representativo:** 2 variantes verificadas por HTTP 206 y MIME `video/webm`; la tercera consulta obtuvo HTTP 429 y la auditoría detuvo las 5 consultas restantes. Resultado: 2 verificadas, 1 inconclusa, 5 omitidas por límite del proveedor.
- **Cinco cortometrajes latinos:** la primera solicitud recibió HTTP 429; el test paró de inmediato. Resultado: 0 verificadas en esta ejecución, 1 inconclusa y 9 omitidas. No significa que los nueve archivos estén rotos; simplemente no se volvieron a consultar para respetar el límite.
- **Otros streams:** `Ulises` volvió a responder HTTP 206 con `video/mp4`, Content-Range total 3.888.170.753 bytes; `El trabajo del futuro` respondió HTTP 206 con `video/mp4`, total 480.590.614 bytes. Las respuestas parciales confirman disponibilidad de rango y MIME, no reproducción completa.
- Las dos pruebas de Wikimedia ya frenan nuevas consultas tras 429, 5xx o error de red. No se modificó el estado de disponibilidad, las fuentes, las notas de derechos ni los campos de verificación móvil de ninguna ficha.
- Staging sigue siendo el entorno de trabajo. La ejecución CI no despliega una nueva versión web ni demuestra reproducción real en el teléfono del propietario. Producción, DNS, Stripe Live y secretos productivos permanecieron sin cambios.

**Resultado:** CI aprobado y los chequeos multimedia ahora respetan los límites de Wikimedia. Se mantienen como pendientes la verificación completa de las fuentes con respuestas 429, la reproducción sostenida en Android y la incorporación de nuevos largometrajes con licencia comercial y audio latino o subtítulos completos en español.


## Candidatos de largometraje revisados; no incorporados — 26 de diciembre de 2026

- **El Cosmonauta (2013):** la página oficial actual de Riot Cinema declara que la película y el material del proyecto se distribuyen bajo Creative Commons, con atribución y compartir igual, y que el uso comercial está permitido. Fuentes: https://thecosmonaut.org/creative-commons/ y https://www.thecosmonaut.org/proyecto/. Creative Commons Wiki identifica CC BY-SA 3.0: https://wiki.creativecommons.org/wiki/Case_Studies/El_Cosmonauta.
- **Puntos pendientes de El Cosmonauta:** Promofest describe la versión de 99 minutos con audio original italiano e inglés y subtítulos en inglés/español: https://www.promofest.org/films/el-cosmonauta. Una página histórica de Creative Commons Chile la describe como hablada en castellano: https://creativecommons.cl/vitrina/. La película tuvo distribución gratuita online, pero el blog del proyecto registró que esa ventana se retiró en 2015 por costes de mantenimiento y que el visionado pasó a Vimeo On Demand: https://www.thecosmonaut.org/blog/. No se ha identificado un flujo oficial actual de reproducción continua ni se ha resuelto qué versión exacta de idioma/master corresponde. **Decisión:** prospecto para investigación; no publicar ni habilitar reproducción hasta confirmar el master, idioma/subtítulos del archivo y una fuente actual autorizada.
- **Turistas y Play (Cinépata):** la vitrina de Creative Commons Chile los cita como obras libres, pero el enlace de licencia de esa sección conduce a CC BY-NC 3.0: https://creativecommons.org/licenses/by-nc/3.0/. Esa licencia prohíbe el uso comercial. **Decisión:** no incorporar al catálogo de una suscripción salvo autorización comercial separada y documentada del titular.
- No se crearon filas, no se cambiaron derechos ni estados de disponibilidad y no se reutilizaron archivos de terceros. El filtro de admisión conserva como requisitos: fuente verificable, versión completa, derechos comerciales documentados, crédito y audio latino o subtítulos completos en español.


## Resultado de CI #1623 y límites por Wikimedia — 26 de diciembre de 2026

- GitHub Actions #1623, run `51995745244`, commit `38bf41e89bd213d555990528feb14689e368024f`, terminó **SUCCESS**. Build/TypeScript, lint, filtros de catálogo, autenticación, seguridad, derechos y suites automatizadas concluyeron correctamente.
- **Auditoría adicional de cortos latinos:** 1 de 10 variantes recibió verificación concluyente: `Cuando las recompensas fallan`, flujo VP9 1080p, HTTP 206, `video/webm`, Content-Range `bytes 0-0/53333727`. Las otras 9 variantes devolvieron HTTP 429 después de los reintentos: quedan **INCONCLUSAS**, no se clasifican como fuentes rotas ni como reproducción verificada.
- **Prueba Commons representativa anterior:** 3 variantes verificadas; 5 inconclusas por HTTP 429. Las otras pruebas de largometraje/documental ejecutadas en el mismo CI confirmaron HTTP 206 y el MIME declarado para `Ulises` (MP4, 3.888.170.753 bytes) y `El trabajo del futuro` (MP4, 480.590.614 bytes).
- El resultado SUCCESS del workflow significa que las pruebas y sus reglas de clasificación funcionaron; no convierte una respuesta HTTP 429 en una verificación multimedia. Ninguno de estos chequeos de rango sustituye reproducción completa, audio, subtítulos, búsqueda temporal y estabilidad en un Android físico.
- No se actualizaron los campos de verificación de reproducción de los 9 casos inconclusos ni se cambió su disponibilidad. Se conserva el límite de peticiones del proveedor; futuras auditorías deben espaciarse y detenerse al recibir límites de tasa repetidos.

**Resultado:** integración continua aprobada con un registro explícito de los límites del proveedor. Solo la variante de 1080p de `Cuando las recompensas fallan` quedó verificada mediante rango HTTP en esta prueba. No se autoriza promoción a Producción ni venta de suscripciones con base en este resultado.


## Auditoría de catálogo y nuevas pruebas de cortometrajes — 26 de diciembre de 2026

- **Supabase Staging (consulta de solo lectura):** 43.185 registros; 36.742 publicados; 71 con estado `available`. Los 71 no equivalen a 71 películas reproducibles: 33 tienen vídeo/audio/embed registrado y 38 pertenecen a manga.
- **Idioma de los 33 registros audiovisuales con medio:** 19 declaran audio latinoamericano; 14 cumplen mediante subtítulos completos verificados en español; 1 tiene audio latino y subtítulos. La consulta de cobertura no encontró registros audiovisuales sin ninguna de esas dos opciones.
- **Administración e importadores:** se observa 1 perfil administrador y 10 checkpoints de importación. El origen `internet_archive_prelinger_short` registra 1.001 elementos importados y continúa sin marcarse como completado; esto no implica que todas esas fichas tengan derechos o reproducción habilitados.
- **Prueba añadida a la rama `staging/noir-vault`:** `scripts/test-spanish-latin-shorts-streams.mjs` valida solicitudes HTTP Range para 5 cortometrajes con audio en español latino y sus variantes 1080p/720p: Cuando las recompensas fallan, Qué es el fuera de lugar, Qué es un algoritmo, ¿Cómo funciona un vinilo? y Pasión Oriental. Requiere HTTP 206, `video/webm`, Content-Range correcto y redirección final al host oficial de Wikimedia.
- **CI:** ejecución #1623, run `51995745244`, asociada al commit `38bf41e89bd213d555990528feb14689e368024f`. En el momento de registrar esta nota, la etapa de prueba adicional de fuentes seguía en curso; no se declara aprobada.
- **Límites:** HTTP 206 acredita soporte de entrega parcial/rangos, no reproducción continua ni decodificación real en Android. No se cambiaron estados de disponibilidad, campos de verificación móvil, importaciones ni derechos; no se tocó Producción, DNS, Stripe Live ni secretos.

**Resultado:** mejora añadida en CI para detectar enlaces directos y respaldos de cortometrajes latinos sin habilitar automáticamente fuentes no probadas. La publicación comercial y la promoción a Producción siguen bloqueadas por las verificaciones manuales y de derechos aún pendientes.






## Corrección final de atribución — Glass Half — 6 de diciembre de 2026

- Una auditoría de consistencia detectó que dos campos internos de `content_metadata` aún describían Glass Half como CC BY 4.0 y citaban Wikimedia Commons, pese a que el campo principal, el crédito y la página oficial indicaban CC BY 3.0.
- Se corrigieron en Supabase Staging `attribution_text` y `commercial_reuse_basis` para que coincidan con la página oficial de Blender Studio: CC BY 3.0; crédito `(CC) Blender Foundation | studio.blender.org`; quedan excluidos logos, marcas y material claramente de terceros.
- Verificación posterior: la API pública devuelve `license: CC BY 3.0`, la URL legal CC BY 3.0, el crédito oficial y las notas de reutilización corregidas. Se revisaron las otras cinco fichas disponibles y sus campos principales de licencia/atribución coinciden.
- No se cambió el estado de disponibilidad ni la fuente de reproducción. Solo metadatos en Staging; sin despliegue de aplicación, Producción, DNS, secretos, Stripe Live ni costes.
- Fuente oficial: https://studio.blender.org/projects/glass-half/pages/licensing/.

**Resultado:** la ficha de Glass Half ya no contiene la contradicción de versión de licencia en sus metadatos de atribución. Esto mejora la trazabilidad, pero no sustituye una revisión jurídica integral de todos los elementos audiovisuales ni confirma por sí solo los derechos de cualquier uso concreto.

## Comprobación final de alias y separación de entornos — 6 de diciembre de 2026

- **Alias estable de Staging:** `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` resuelve al deployment Preview `dpl_G5nAtKg7mKjNYNepqsQZbxp9Y99n`, SHA `5c8954200c36e27c9a13d83af89b7856826faa5a`, estado READY. La API consultada a través del propio alias estable devuelve HTTP 200, 10 fichas, 6 disponibles y 4 pendientes; ninguna pendiente contiene vídeo, audio, embed o pista reproducible.
- **Alias de Producción:** `noir-vault-psi.vercel.app` continúa resolviendo al deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, SHA de `main` `731e51c96796c1b05ff767847d18f33543789b79`, estado READY. Staging no se promovió.
- **Supabase Staging:** proyecto `noir-vault-staging`, ref `pyytoowwcmedwepwksqp`, estado `ACTIVE_HEALTHY`. La revisión conjunta de seguridad, rendimiento y salud no mostró hallazgos. En Vercel no se encontraron logs de error/warning/fatal durante la ventana de 30 minutos consultada.
- **Costes y alcance:** no se modificaron el alias productivo, DNS, credenciales de Production ni Stripe Live. No se ejecutaron importaciones ni se crearon cuentas; no se generaron costes nuevos.

**Resultado:** queda comprobada la separación de Staging y Producción, y el alias de pruebas sirve el catálogo esperado. El primer administrador, la sincronización de catálogo, la reproducción real en Android, el correo/Auth público, los derechos comerciales y la auditoría de Producción siguen pendientes.

## Smoke ampliado del Preview y guía segura para el primer administrador — 6 de diciembre de 2026

- **Rutas públicas:** en el deployment exacto `dpl_G5nAtKg7mKjNYNepqsQZbxp9Y99n`, las rutas `/`, `/registro`, `/login`, `/recuperar`, `/confirmar-correo`, `/restablecer`, `/cuenta`, `/mi-lista`, `/planes`, `/privacidad`, `/terminos`, `/aviso-legal`, `/contacto`, `/admin`, `/robots.txt` y `/sitemap.xml` devolvieron HTTP 200.
- **Detalles de catálogo:** los diez endpoints consultados por ID devolvieron HTTP 200. Los seis títulos disponibles responden con `status=available` y embed oficial Blender Video. Agent 327, Cosmos Laundromat, Caminandes y Elephants Dream responden con `status=soon`, sin URL de vídeo, audio o embed; sus notas de revisión de derechos siguen visibles para administración y no se exponen al visitante como contenido reproducible.
- **Inventario confirmado:** 10 publicados (6 disponibles, 4 pendientes), 1 no publicado y 0 registros pendientes con medio reproducible. El catálogo aún es una pequeña selección de obras abiertas, no una biblioteca comercial grande.
- **Primera cuenta administradora:** consulta SQL confirma 0 usuarios Auth y 0 perfiles antes del primer alta. El trigger `on_auth_user_created` crea el perfil con `role='user'` por defecto. Se añadió `docs/STAGING_ADMIN_BOOTSTRAP.md` con instrucciones para que el propietario cree una cuenta en Authentication → Users → Add user → Create new user, marque Auto confirm únicamente para su propia cuenta de Staging y cambie explícitamente ese perfil a `admin` desde el SQL Editor de Staging. No se creó ni promovió ninguna cuenta.
- **Política de correo:** para el propietario inicial se documentó la creación directa de usuario (no la invitación que envía un correo); las confirmaciones globales de correo no se desactivan. El alta pública continúa sujeta a la configuración de SMTP propia y Auth.
- **Estado de despliegue:** la aplicación sigue en Preview READY en el deployment `dpl_G5nAtKg7mKjNYNepqsQZbxp9Y99n`; CI #1111 está en SUCCESS. Los cambios posteriores a este commit son solo documentación y no requieren reconstrucción.
- **Producción y costes:** no se cambió alias de Producción, DNS, datos productivos ni Stripe Live. Sin servicios nuevos ni costes.

**Resultado:** el Preview y sus rutas esenciales están verificados por HTTP, y existe un procedimiento documentado para crear de forma controlada el primer administrador. Siguen pendientes la ejecución del bootstrap por el propietario, la primera sincronización, la prueba real de reproducción en Android, SMTP/Auth público, la revisión completa de derechos y la auditoría de Producción.

## Sincronización manual de catálogo bajo RLS y Preview publicado — 6 de diciembre de 2026

- **Cambio de acceso manual:** `app/api/catalog/sync/route.ts` usa ahora el cliente Supabase de la sesión verificada para una sincronización manual `POST` de administrador. Las lecturas, checkpoints e inserciones quedan sujetas a las políticas RLS; la solicitud sigue exigiendo sesión administradora y origen del mismo sitio. No hay fallback a una clave de servicio para peticiones manuales.
- **Cron aislado:** las tareas programadas conservan su ruta independiente: requieren `CRON_SECRET` y una clave privada de Supabase en el servidor. No se copiaron secretos de Producción al entorno Preview ni se activaron cron jobs.
- **Migración Staging:** `20261206180643_admin_session_catalog_import_state_insert.sql` aplicada y registrada en Supabase Staging. Concede `INSERT` en `catalog_import_state` a `authenticated`, pero la política nueva `Admins insert catalog import state` exige `private.is_admin()`. Verificación SQL: RLS activo; `authenticated` puede insertar/leer/actualizar sujeto a políticas; `anon` no puede insertar. Las políticas de lectura y actualización de checkpoints siguen restringidas a administradores.
- **CI:** GitHub Actions #1111, run `47683297077`, commit `5c8954200c36e27c9a13d83af89b7856826faa5a`, terminó **SUCCESS**. Pasaron build/TypeScript, lint, la cadena y el orden de migraciones y todas las pruebas del workflow, incluida la nueva selección de sesión para la sincronización manual. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47683297077.
- **Vercel Preview:** deployment `dpl_G5nAtKg7mKjNYNepqsQZbxp9Y99n`, estado **READY**, SHA `5c8954200c36e27c9a13d83af89b7856826faa5a`. URL directa: https://noir-vault-oww26irb7-cruzgalindocamiloandres574-8998.vercel.app. El alias estable `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` quedó asociado al deployment.
- **Smoke HTTP del Preview exacto:** portada, registro y administración respondieron 200; `/api/catalog?page=1` respondió 200 con 10 fichas (6 disponibles y 4 pendientes); la ruta de sincronización GET anónima respondió 401, como se espera para una ruta reservada; `/api/checkout` respondió 503 deliberadamente porque no se ha verificado el catálogo Premium. El HTML de registro muestra el aviso de SMTP integrado, limitado a miembros del equipo y 2 correos por hora.
- **Inventario de reproducción:** consulta de la API pública: 6 disponibles, todos con embed oficial; 4 pendientes (Agent 327, Cosmos Laundromat, Caminandes y Elephants Dream); 0 pendientes con vídeo, audio, embed o pistas reproducibles. Tears of Steel sigue sin publicar. No se habilitaron nuevas obras.
- **Identidad administrativa aún pendiente:** la base Staging tiene 0 usuarios de Auth y 0 perfiles administradores. Por tanto, aunque la ruta manual ya no necesita una clave de servicio, no puede ejecutarse hasta crear la primera cuenta de forma legítima y asignar su rol administrador mediante el panel/control de propietario. No se creó una cuenta ficticia ni se abrió el alta de administradores.
- **Seguridad y costes:** Supabase Staging no muestra hallazgos en el control de seguridad, rendimiento o salud. No se tocó Producción, DNS, secretos productivos ni Stripe Live; no se crearon usuarios ni se activaron servicios de pago. Sin costes nuevos.

**Resultado:** la sincronización manual quedó técnicamente preparada para administradores bajo RLS y su Preview se encuentra READY con CI verde. La importación real continúa bloqueada por la ausencia de una cuenta administradora en Staging; el cron sigue sin credenciales aisladas y permanece desactivado. El registro público, la prueba real en Android, los derechos comerciales, el correo y la auditoría productiva aún impiden el lanzamiento comercial.

## Revisión documentada de derechos en las fichas pendientes — 6 de diciembre de 2026

- **Big Buck Bunny y Sintel:** en Supabase Staging se completaron las URLs oficiales de evidencia de derechos que faltaban y se guardaron los requisitos de atribución. Para la exhibición o retransmisión de la obra completa se debe conservar el rollo íntegro de créditos finales.
- **Agent 327:** la ficha conserva estado `soon`. Se registró la página oficial del proyecto y el anuncio de Blender Studio que identifica el archivo de la película como CC BY-ND (sin asumir una versión que la fuente no especifica). También se dejó constancia de que el personaje se basa en un cómic de terceros y que la música/alcance de derechos deben revisarse antes de cualquier uso comercial.
- **Cosmos Laundromat: First Cycle:** se añadieron la página oficial del proyecto y la ficha del episodio de 12 minutos como fuente documental. Blender describe la obra como disponible bajo una licencia permisiva; aún falta confirmar la versión exacta aplicable al máster completo, sus atribuciones y la mezcla de sonido.
- **Caminandes: Llamigos:** se añadieron la página oficial y la publicación de Blender Studio que explica el uso de Creative Commons para Caminandes y sus activos. La ficha sigue pendiente hasta confirmar la licencia exacta del largometraje corto completo, la música y el sonido.
- **Elephants Dream:** la ficha documenta CC BY 2.5, el crédito requerido y la página oficial de Blender. La película completa requiere conservar los créditos finales; los archivos de banda sonora que se distribuyen por separado tienen CC BY-NC-ND 2.5 y no deben confundirse con la mezcla integrada del filme. El registro sigue en `soon` hasta verificar el máster audiovisual y un origen de reproducción oficial.
- **Inventario sin cambios de publicación:** 10 fichas publicadas (6 disponibles, 4 pendientes) y una ficha retenida/no publicada. Ninguno de estos cuatro registros pendientes recibió URL de vídeo, URL de embed ni permiso comercial; no se habilitó su reproducción.
- **Alcance:** cambios únicamente en metadatos de Supabase Staging y en este documento de la rama `staging/noir-vault`. No se tocó Producción, DNS, secretos, Stripe Live ni se generaron costes. No se requiere nuevo despliegue de aplicación por tratarse de metadatos y documentación.

**Resultado:** las fichas pendientes cuentan ahora con mejor trazabilidad de sus fuentes y con las limitaciones de derechos expresamente registradas. Siguen sin estar disponibles para reproducción hasta cerrar la verificación de licencia, audio, atribución y una fuente de streaming permitida.

## Protección de afiches y verificación del Preview final — 6 de diciembre de 2026

- **Imágenes externas:** la portada, fichas de título, Mi lista y la actividad de Mi cuenta validan `poster_url` mediante `getSafeExternalPageUrl` antes de renderizarlo. Esto aplica el requisito de HTTPS y host público también a los afiches; se descartan localhost, IP literales, direcciones internas y puertos explícitos. La ficha de título reutiliza el mismo filtro para enlaces de lector, licencia y fuente.
- **CI:** GitHub Actions #1100, run `47596646161`, commit `89de69467d860b0636c500b929ab0d5d7068c3c9`, terminó **SUCCESS**. Pasaron build/TypeScript, migraciones PostgreSQL, filtros PostgREST, lint y todas las pruebas del workflow, incluidas URLs directas multimedia, enlaces externos, entitlements Premium, derechos, importación y reproductor. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47596646161.
- **Preview final de Staging:** deployment `dpl_97JoEMwDZuLtjwxurSQ15g8ecGQM`, commit `89de69467d860b0636c500b929ab0d5d7068c3c9`, estado **READY**. Build de Next.js compilado y verificado, lint/tipos correctos, 29/29 páginas estáticas y funciones serverless creadas; build de Vercel completado en 55 segundos.
- **Direcciones:** URL directa https://noir-vault-9rgkwqwqx-cruzgalindocamiloandres574-8998.vercel.app. El alias estable de Staging `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` resuelve al deployment final READY.
- **Smoke HTTP:** portada, registro, login, recuperación, confirmar correo y restablecer: HTTP 200. `/api/catalog?page=1`: HTTP 200, 10 fichas (6 disponibles y 4 pendientes). `/api/catalog/sync` y `/api/catalog/sync/librivox`: HTTP 401 sin credenciales. `/api/checkout`: HTTP 503 intencional hasta verificar contenido Premium.
- **Runtime y Supabase:** no se encontraron logs `error`, `warning` o `fatal` para el deployment en los 30 minutos revisados. La comprobación de seguridad de Supabase Staging sigue sin hallazgos. No se modificó el esquema ni se aplicaron migraciones por estos cambios de URL.
- **Producción y costes:** `noir-vault-psi.vercel.app` sigue asignado a `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` y al commit de `main` `731e51c96796c1b05ff767847d18f33543789b79`. No se promovió Staging, no se cambiaron DNS, claves, Auth, datos productivos ni Stripe Live. Sin servicios de pago ni gastos nuevos.

**Resultado:** Staging tiene la validación de hosts públicos aplicada a fuentes de vídeo/audio, enlaces externos y afiches; CI #1100 está verde y el Preview final READY. Las verificaciones HTTP no sustituyen la prueba de vídeo en un Android físico. El correo real, Auth del dashboard, derechos y catálogo Premium y datos legales del operador siguen siendo condiciones de salida antes de una publicación comercial.

## Validación completa de URLs públicas del catálogo y reproductor — 6 de diciembre de 2026

- **Regla común de host público:** `lib/safe-media-url.ts` aplica `isSafePublicHttpsEvidenceUrl` a fuentes directas de vídeo, audio y pistas. `lib/safe-external-page-url.ts` reutiliza ahora la misma regla para enlaces de navegación a fuentes, licencias y lectores. Se rechazan localhost y subdominios, sufijos .local/.internal, intranet de una sola etiqueta, IP literales IPv4/IPv6, direcciones numéricas abreviadas, credenciales, puertos explícitos y destinos no HTTPS.
- **Pruebas de regresión:** se ampliaron `lib/safe-media-url.test.ts` y `lib/safe-external-page-url.test.ts` con casos de hosts locales, IP privadas/loopback, intranet y :443. Las pruebas conservan los enlaces públicos válidos usados por el catálogo.
- **CI oficial:** GitHub Actions #1096, run `47596380984`, commit `898676742d058cdadfcf7eeb0a67ce03470578a9`, terminó **SUCCESS**. Pasaron build/TypeScript, migraciones PostgreSQL, filtros PostgREST, lint y todas las suites; en particular las validaciones de medios directos y de enlaces externos del catálogo. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47596380984.
- **Preview y build:** deployment `dpl_DgKT316MqCKqKqgnb564b1k5CQbK`, SHA `898676742d058cdadfcf7eeb0a67ce03470578a9`, **READY**. Next.js compiló en 15,5 segundos, completó lint y tipos y generó 29/29 páginas, además de las funciones serverless. Build de Vercel completado en 50 segundos. Persisten dos avisos no bloqueantes de webpack sobre serialización de caché y el aviso de mantenimiento de ESLint 9.39.5.
- **Alias y smoke HTTP:** el alias estable de Staging apunta al deployment nuevo. La portada, registro, login, recuperación, confirmar correo y restablecer respondieron 200; `/api/catalog?page=1` respondió 200 con 10 fichas (6 disponibles, 4 pendientes); los dos endpoints de sincronización devolvieron 401 sin autorización; checkout mantuvo 503 deliberadamente porque no hay catálogo Premium verificado.
- **Runtime y seguridad:** no hubo logs `error`, `warning` ni `fatal` en la ventana de runtime revisada. Supabase Staging mantiene cero hallazgos de seguridad. Este cambio no requiere migración de base de datos.
- **Producción y costes:** el alias público de Producción sigue en `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`; no se promovió Staging, no se cambiaron DNS, variables, claves, Auth, base productiva o Stripe Live. No se activaron servicios de pago ni hubo gastos.

**Resultado:** la verificación de hosts públicos para medios y navegación queda implementada en el código de Staging y aprobada por CI #1096. El Preview READY y el smoke HTTP no equivalen a una prueba de transmisión continua en un Android físico. Continúan pendientes la entrega de correo real, la configuración de Auth, la prueba física de reproducción, los derechos/licencias del catálogo Premium y los datos legales reales del operador.

## Endurecimiento de fuentes multimedia públicas — 6 de diciembre de 2026

- **Validación común:** `lib/safe-media-url.ts` ahora reutiliza `isSafePublicHttpsEvidenceUrl` antes de aceptar una URL de vídeo o audio. El reproductor rechaza hosts locales o de intranet, IP literales IPv4/IPv6, accesos numéricos abreviados, puertos explícitos, credenciales, fragmentos y destinos que no usen HTTPS. Conserva los formatos multimedia soportados y hosts públicos con DNS válido.
- **Pruebas añadidas:** `lib/safe-media-url.test.ts` cubre localhost, subdominios localhost, sufijos .local/.internal, loopback y LAN, IPv6, host numérico abreviado, intranet y puerto :443; también conserva los casos válidos de audio/vídeo. La suite oficial del workflow sigue pendiente de resultado: CI #1093 (run `47595906672`, SHA `74dc4ebe390a8fa44f72d8293483cab339b98801`) aparece `in_progress`, y CI #1094 (run `47595910846`, SHA `55c73ddc48cb1ee79fa20a92629ba187db1a2979`) permanece `pending`. GitHub no está devolviendo los pasos ni los logs del job; no se marca CI como aprobada.
- **Build de Preview:** deployment `dpl_G8pNco8TLqQPs5zmiZDbTY4qSody`, commit `55c73ddc48cb1ee79fa20a92629ba187db1a2979`, estado **READY**. Next.js compiló correctamente, pasó lint y tipos y generó 29/29 páginas, además de las funciones serverless. Build completo en 52 segundos. Se observaron avisos no bloqueantes de versión de ESLint y serialización de caché webpack.
- **URL de prueba:** https://noir-vault-c1w6xs5pt-cruzgalindocamiloandres574-8998.vercel.app. El alias de Staging `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` está asociado a este deployment READY.
- **Smoke HTTP del Preview exacto:** portada, registro, login, recuperación, confirmar correo, restablecer y callback respondieron HTTP 200. La API del catálogo devolvió 200 con 10 fichas: 6 disponibles y 4 pendientes. Las dos rutas de sincronización devolvieron 401 sin credenciales. Checkout devolvió 503 intencionalmente porque el catálogo Premium no está verificado. No se enviaron correos ni se modificaron registros durante estas pruebas.
- **Runtime y Supabase:** no se encontraron logs `error`, `warning` o `fatal` en la ventana consultada. La comprobación de seguridad de Supabase Staging sigue con cero hallazgos. No se necesitó migración de base de datos para este cambio.
- **Producción y costes:** no se promovió el Preview ni se cambiaron Producción, DNS, claves, Auth, Stripe Live o datos. No se activaron servicios de pago ni se generaron gastos.

**Resultado:** el Preview con el endurecimiento de URL multimedia está READY y sus rutas esenciales pasaron el smoke HTTP. La validación de CI #1093/#1094 sigue sin resultado visible. La reproducción continua en Android, el correo real, la configuración manual de Auth, los derechos y catálogo Premium y los datos legales continúan bloqueando el lanzamiento comercial.

## Verificación del flujo de autenticación y rutas de Staging — 6 de diciembre de 2026

- **Rutas del navegador:** el alias estable de Staging devolvió HTTP 200 para `/registro`, `/login`, `/recuperar`, `/confirmar-correo` y `/restablecer`. La ruta `/auth/confirm` respondió correctamente al smoke HTTP; esta prueba no consume tokens de un solo uso ni sustituye una prueba de navegador.
- **Revisión del código:** registro y recuperación construyen el callback desde el origen exacto visitado, evitando enviar enlaces de un Preview a Producción. El callback intercambia códigos PKCE y, para `token_hash`, presenta una pantalla intermedia: el token de confirmación solo se consume cuando el usuario pulsa el botón, evitando que escáneres automáticos de correo lo invaliden al previsualizar el enlace. La confirmación se procesa mediante POST del mismo origen; los destinos de retorno se validan como rutas locales.
- **Recuperación:** la ruta de cambio de contraseña verifica que exista una sesión válida antes de permitir actualizar la contraseña. No se probó con un correo real porque el SMTP integrado sigue limitado.
- **Catálogo y pagos:** `/api/catalog?page=1` devolvió HTTP 200 con 10 fichas, 6 disponibles y 4 pendientes. `/api/checkout` continúa devolviendo HTTP 503 deliberadamente porque no hay catálogo Premium con derechos comerciales verificados.
- **Configuración pendiente en el panel de Supabase Staging:** en Authentication → URL Configuration, establecer Site URL en `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` y añadir como Redirect URL permitida `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/**`. La conexión de herramientas disponible no expone una operación segura para modificar estos ajustes de Auth; no se afirma que ya estén aplicados.
- **Correo real:** no se generó ningún envío de prueba ni se creó un usuario artificial. El SMTP integrado gratuito solo entrega a direcciones de miembros de la organización y tiene un límite compartido de 2 correos por hora. El registro público sigue siendo de pruebas hasta configurar un proveedor SMTP propio; no contratar ni activar servicios con el presupuesto actual de $0.
- **Seguridad y alcance:** no se modificaron Production, Stripe Live, DNS, secretos ni datos de usuarios. Los smoke HTTP verifican respuesta de rutas, no entrega de correo, intercambio real de tokens, persistencia de sesión ni reproducción continua en Android.

**Siguiente bloqueo real:** aplicar la allowlist de Auth en el dashboard de Staging y ejecutar una prueba manual de registro/confirmación/recuperación con una dirección autorizada del equipo. La entrega pública requiere SMTP propio y presupuesto aprobado.
 
**Actualizado:** 6 de diciembre de 2026  
**Objetivo:** llevar NOIR VAULT a una primera publicación estable y verificable sin crear gastos nuevos. Este documento distingue código validado, Preview y Producción; no declara que el sitio esté listo para lanzamiento público.

## Validación compartida de evidencia de derechos Premium y Preview limpio — 6 de diciembre de 2026

- **Regla común de URL de evidencia:** `lib/safe-rights-evidence-url.ts` centraliza la comprobación utilizada por administración y la API pública. Exige HTTPS sobre un nombre DNS público bien formado; rechaza credenciales, puertos explícitos (también :443), IP literales, localhost, sufijos locales/internos, host de una sola etiqueta y URL demasiado larga. Cuando hay varios campos de evidencia, todos los valores no vacíos deben ser seguros; no basta con que uno de ellos lo sea.
- **Protección de aplicación y catálogo:** `lib/admin-premium-eligibility.ts` usa el validador compartido antes de permitir marcar un título Premium. `lib/catalog-rights-visibility.ts` aplica el mismo criterio antes de exponer medios reproducibles a visitantes y miembros no administradores. Se añadieron pruebas para URLs mixtas, hosts locales e IP.
- **Protección de base de datos:** migración `20261206014124_reject_local_premium_rights_evidence_hosts.sql` aplicada en `noir-vault-staging` (`pyytoowwcmedwepwksqp`) y registrada en el historial remoto. Crea `public.is_safe_public_https_evidence_url(text)`, función IMMUTABLE con `search_path` vacío; las cuatro políticas RLS de películas para INSERT/UPDATE/SELECT hacen cumplir el mismo criterio. La función no es SECURITY DEFINER y tiene permisos de ejecución explícitos para `anon` y `authenticated`.
- **Pruebas SQL reales:** la cadena completa de migraciones se ejecutó en PostgreSQL desechable por CI, incluyendo fixtures de localhost, IP, origen interno y evidencia mezclada. Se comprobó que visitantes y miembros no administradores no puedan leer esos medios y que incluso un administrador no pueda guardar una ficha Premium con evidencia inválida. La migración también se probó dentro de una transacción reversible contra staging antes de aplicarla definitivamente.
- **CI:** GitHub Actions #1089 (`47594203743`) y #1092 (`47594510343`) terminaron **SUCCESS**. La #1092 pasó build/TypeScript, migraciones PostgreSQL, pruebas PostgREST, lint y todas las suites, incluida `test:safe-rights-evidence-url`, el gate Premium y los controles de catálogo. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47594510343.
- **Corrección de lint:** se eliminaron dos símbolos no usados de `app/admin/page.tsx` observados en el Preview intermedio. La compilación final para el commit `1d836bb7317393d4c794b4460556833a6a8d7e95` compiló las 29 páginas y no emitió avisos de lint ni tipos.
- **Preview final:** deployment `dpl_5uULo1ZxTeNUv3RJ45VzAMjBhE1R`, estado **READY**, SHA `1d836bb7317393d4c794b4460556833a6a8d7e95`; alias de staging `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app`. URL directa: https://noir-vault-6jv7jlubj-cruzgalindocamiloandres574-8998.vercel.app.
- **Smoke HTTP del alias estable:** portada, registro, login, recuperación, confirmar correo, restablecer, cuenta, mi lista, planes, privacidad, términos, aviso legal, contacto, una ficha de película, `/robots.txt` y `/sitemap.xml` respondieron HTTP 200. `/api/catalog?page=1` devuelve 10 registros: seis disponibles y cuatro pendientes; `playback=pending` devuelve cuatro. `/api/checkout` devuelve 503 intencionalmente porque no hay biblioteca Premium verificada.
- **Runtime:** la consulta de los logs del deployment final, filtrada por error/warning/fatal durante los 30 minutos anteriores, no devolvió registros. La compilación generó 29/29 páginas y funciones serverless.
- **Catálogo y seguridad de staging:** SQL con rol `anon` confirma seis registros disponibles; las cuatro fichas pendientes no tienen medios autorizados. Supabase Security Issues devuelve cero hallazgos de seguridad en la comprobación consultada. Tears of Steel continúa retenida.
- **Producción y costes:** no se promovió Preview, no se cambió DNS, alias productivo, secretos, entorno, Supabase Production ni Stripe Live. El alias `noir-vault-psi.vercel.app` sigue apuntando al deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`. No se activaron servicios de pago ni se generaron gastos.
- **Límites que permanecen:** los HTTP smoke tests no ejecutan las interacciones completas del navegador. No se ha recibido un correo de confirmación real ni se ha probado recuperación de cuenta con un usuario real; el SMTP Free limita el envío a direcciones de miembros de la organización. No hay prueba física de reproducción continua desde Android (la resolución de `video.blender.org` no está disponible en este entorno). El catálogo sigue siendo una demostración de seis cortometrajes abiertos, no una biblioteca comercial contractual ni Premium. Siguen pendientes correo propio para registro público, primer administrador, revisión de derechos por territorio/componentes, datos legales reales del operador y auditoría de la base productiva.

**Resultado:** los controles de evidencia comercial están alineados entre UI, API y RLS de staging; CI #1092 está verde y el Preview final está READY y comprobado por HTTP. NOIR VAULT sigue en preparación y no está habilitada para vender suscripciones ni declarada lista para lanzamiento comercial.

## Gate de derechos Premium y smoke test del Preview — 5 de diciembre de 2026

- **Control adicional de administración:** la decisión para marcar contenido como Premium se extrajo a `lib/admin-premium-eligibility.ts`. La regla exige publicación y disponibilidad, permiso y fundamento de reutilización comercial, licencia documentada, evidencia HTTPS válida, una fuente multimedia segura y ausencia de notas de revisión de derechos sin resolver.
- **Pruebas:** `lib/admin-premium-eligibility.test.ts` valida el caso permitido y los rechazos por publicación/estado, permiso, licencia, evidencia HTTP o malformada, credenciales/puerto no estándar, observaciones de derechos pendientes y medio no compatible. El comando `test:admin-premium-eligibility` se incorporó al workflow CI.
- **CI:** ejecución #1073, run `47584595601`, commit `8b7382fe03bb38b21d53cdf36e6b98126885b690`, terminó **SUCCESS**. Completó compilación, TypeScript, lint y todas las suites del workflow, incluida la nueva prueba de elegibilidad Premium. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47584595601.
- **Preview:** deployment `dpl_J92chxXugLyXVnyVHvFhvPzUy9zV`, estado **READY**, commit exacto `8b7382fe03bb38b21d53cdf36e6b98126885b690`, rama `staging/noir-vault`. URL: https://noir-vault-ntmsmk28n-cruzgalindocamiloandres574-8998.vercel.app. El alias estable `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` apunta a este deployment.
- **Smoke HTTP:** portada, `/registro`, `/login`, `/recuperar`, `/confirmar-correo`, `/restablecer`, `/cuenta`, `/mi-lista`, `/planes`, `/privacidad`, `/terminos`, `/aviso-legal`, `/contacto` y la ficha `/titulo/353b7337-99bf-4e58-a4b5-bde8a45b1a5d` responden HTTP 200. También responden 200 `/robots.txt` y `/sitemap.xml`. El HTML de registro contiene el aviso sobre SMTP Free y el límite de 2 correos por hora. `/api/catalog?page=1` devuelve HTTP 200 con 10 fichas: 6 disponibles y 4 pendientes; `playback=pending` devuelve las cuatro pendientes. `/api/checkout` devuelve 503 de forma intencional porque no hay biblioteca Premium verificable. La petición anónima a `/auth/confirm?next=%2Fcuenta` termina mostrando el acceso de login; no demuestra confirmación real de correo. Estas comprobaciones son respuestas HTTP/HTML, no una prueba completa del JavaScript o de interacción en Android.
- **Runtime:** la consulta de logs del deployment para los últimos 30 minutos no devolvió registros `error`, `warning` ni `fatal`. Es una observación acotada a esa ventana, no una garantía de ausencia de fallos.
- **Producción:** no se promovió el Preview, no se reasignó el alias productivo, no se modificó DNS, configuración de Auth, base de datos productiva, secretos ni Stripe Live.
- **Límite de validación:** el smoke test HTTP no ejecuta por completo la interfaz JavaScript ni sustituye una prueba física en Android. Siguen pendientes una cuenta real, correo de confirmación entregado, reproducción continua desde el dispositivo, licencias individuales/territoriales para el catálogo comercial y configuración de SMTP externo antes de habilitar registro público.

**Resultado:** el control de elegibilidad Premium pasó CI y está desplegado en Preview. Esta versión de pruebas responde en sus rutas principales; NOIR VAULT aún no está lista para ventas ni publicación comercial.

## Base de pruebas aislada y permisos mínimos — 5 de diciembre de 2026

- **Proyecto de pruebas:** se creó `noir-vault-staging` en la organización Supabase ya conectada, con cotización de creación de **$0**. Proyecto `pyytoowwcmedwepwksqp`, región `sa-east-1`, estado `ACTIVE_HEALTHY`, Postgres 17.
- **Aislamiento Vercel:** la rama `staging/noir-vault` tiene variables Preview específicas: `NEXT_PUBLIC_SUPABASE_URL` apunta al proyecto de pruebas, `NEXT_PUBLIC_SUPABASE_ANON_KEY` permanece cifrada en Vercel y `NEXT_PUBLIC_SITE_URL` apunta al alias de staging. Las tres variables tienen alcance exclusivo a esa rama Preview. Los valores generales de Producción y otras ramas no se modificaron.
- **Migraciones:** el proyecto de pruebas recibió la cadena versionada del repositorio y, además, `20261205154500_restrict_profile_self_update.sql`, `20261205155000_minimize_public_table_grants.sql`, `20261205155500_register_verified_blender_open_movie_rights.sql`, `20261205160000_add_verified_coffee_run_and_glass_half.sql`, `20261205160500_mark_unavailable_catalog_entries_source_pending.sql`, `20261205161000_fill_verified_open_movie_posters.sql`, `20261205162500_restrict_service_role_table_grants.sql`, `20261205163000_use_sintel_commons_video_thumbnail.sql` y `20261205164500_align_coffee_run_and_glass_half_asset_licenses.sql`.
- **Protección de perfiles:** se corrigió un privilegio que permitía a un usuario autenticado intentar cambiar su propio `role` e `id`. Ahora los miembros solo pueden actualizar `display_name`; la lectura anónima y la creación/borrado directo de perfiles están bloqueadas. El alta de perfil sigue a cargo del trigger de Auth.
- **Permisos mínimos de navegador:** las siete tablas públicas mantienen RLS. Se revocaron los privilegios generales a `anon` y `authenticated` y se reotorgaron solo las operaciones que usa la aplicación. Ningún rol de navegador puede ejecutar `TRUNCATE`.
- **Permisos mínimos de servidor:** se eliminó el acceso amplio heredado de `service_role`, incluido `TRUNCATE`. El rol conserva solo SELECT/INSERT/UPDATE en películas, checkpoints de importación y suscripciones; DELETE de intentos de pago filtrados por `user_id` y `attempt_id` (con SELECT solo sobre esos dos campos); y SELECT únicamente de `profiles.id`. No puede consultar favoritos ni progreso de reproducción. También se retiraron concesiones predeterminadas de tablas/secuencias públicas futuras. Una transacción ejecutada como `service_role` comprobó que las operaciones necesarias funcionan y se revirtió sin dejar datos de prueba.
- **Auditoría SQL y Supabase:** las siete tablas tienen RLS habilitado; las aserciones de privilegios de perfil y servidor pasaron. Supabase Security Issues devolvió cero hallazgos de seguridad. Se detectaron diez índices sin uso en la base pequeña de pruebas (informativo); no se eliminaron.
- **Catálogo de prueba:** hay 11 registros: seis cortos reproducibles con evidencia comercial, licencia y afiche; cuatro fichas `source_pending` sin fuente validada; y `Tears of Steel`, que permanece oculta. Coffee Run y Glass Half se alinearon con CC BY 4.0 y sus páginas de archivo completo en Commons: https://commons.wikimedia.org/wiki/File:Coffee_Run_-_Blender_Open_Movie-full_movie.webm y https://commons.wikimedia.org/wiki/File:Glass_Half_-_Blender_Open_Movie-full_movie.webm. La miniatura de Sintel se genera desde el mismo archivo de vídeo CC BY 3.0: https://commons.wikimedia.org/wiki/File:Sintel_movie_4K.webm. Big Buck Bunny y Sintel deben conservar sus créditos finales completos al exhibir la película íntegra. Tears of Steel sigue bajo revisión por las reservas documentadas sobre banda sonora e imagen/privacidad de actores; no se ha marcado como autorizada.
- **Estado del catálogo público:** `/api/catalog` devuelve 10 títulos visibles: seis disponibles y cuatro pendientes. El filtro de próximos estrenos devuelve cero porque no hay fechas confirmadas. Los seis títulos disponibles tienen afiche, enlace de licencia y fuente de evidencia.
- **Autenticación pendiente:** el código usa callback del mismo origen, validación de redirecciones y confirmación mediante acción explícita; CI valida esos caminos. Staging todavía tiene 0 usuarios Auth. El conector no permite leer ni configurar Auth Redirect URLs o plantillas de correo. En el Dashboard de `noir-vault-staging` falta fijar Site URL al alias de staging, añadir `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/**` a Additional Redirect URLs y revisar que Confirm signup conserve `{{ .ConfirmationURL }}`. El primer administrador tampoco se ha creado: la guía `docs/STAGING_HANDOFF.md` incluye el SQL guardado para promover solo la cuenta del operador después de confirmar su correo. No se crean administradores desde el navegador.
- **Pagos:** Stripe Live sigue apagado. Checkout de Preview continúa cerrado: `GET /api/checkout` devuelve 503 mientras no pueda verificarse el catálogo Premium con credenciales de servidor y no hay títulos Premium autorizados. El precio visible es solo una referencia; no se ha abierto una vía de cobro ni se añadieron secretos privados a Preview.
- **Guía de entrega:** `docs/STAGING_HANDOFF.md` contiene la configuración Auth exacta, el recorrido de prueba desde Android y el SQL manual para crear el primer administrador de forma controlada.
- **CI:** el workflow valida `main` y `staging/noir-vault`. El run #1047 terminó **SUCCESS**: build/TypeScript, cadena de migraciones, mínimo privilegio de `service_role`, permisos de perfil, clasificación `source_pending`, afiches, fuentes CC BY de Coffee Run/Glass Half, PostgREST, lint, guardia Stripe, callback Auth y pruebas completas de catálogo/reproductor. Ejecución: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47543003195.
- **Vercel Preview:** deployment `dpl_DqbtZQHqRTuXtKCSxfRD7nmUrAis` está **READY** para el commit `ea2e0121213b96e0828ddf5a1f84e6c76313f04e`. Generó 29/29 páginas y funciones serverless. El alias de la rama apunta a ese deployment. No se encontraron registros `error`, `warning` o `fatal` en los logs de runtime. URL estable: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app.
- **Prueba HTTP del Preview:** portada y API responden HTTP 200; también se han comprobado registro, login, confirmación, planes y páginas legales. `/api/catalog` devuelve seis disponibles, cuatro pendientes y cero próximos; `playback=pending` devuelve cuatro y `playback=soon` cero. La ficha de Big Buck Bunny es visible; la de Tears of Steel devuelve cero filas a un visitante anónimo. Checkout responde 503 de forma intencional. Estas comprobaciones HTTP no sustituyen una sesión real del navegador ni una prueba de transmisión de bytes de vídeo.
- **Producción:** el alias `noir-vault-psi.vercel.app` continúa asignado al deployment anterior `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`. No se cambió DNS, alias, variables, secretos, Auth, base de datos ni pagos productivos. El conector no permitió auditar las migraciones/permisos de la base original, por lo que no se trasladó a ciegas el hardening de staging a Producción.
- **Presupuesto:** la base de staging se cotizó a $0; no se activaron servicios de pago, no se compraron licencias y no se realizaron cobros.

**Resultado:** la base aislada, el catálogo de demostración, los controles de seguridad y el Preview están validados por SQL, CI y HTTP. NOIR VAULT todavía no está lista para publicación comercial ni para cobrar: faltan la configuración real de Auth/correo, el primer administrador, la prueba de reproducción desde Android y de transmisión real, más contenido con derechos, un catálogo Premium contractual y los datos legales verdaderos del operador.

## Corrección de apertura del reproductor oficial incrustado — 5 de diciembre de 2026

- **Hallazgo:** `openFilm()` ya aceptaba fichas con `externalEmbedUrl`, pero la condición de renderizado del diálogo solo consideraba vídeo directo, audio o `readerUrl`. Por eso, un título cuyo único medio era un embed oficial validado podía quedar seleccionado sin que apareciera la ventana de reproducción.
- **Corrección:** se añadió `lib/player-surface.ts` y la página principal utiliza `hasPlayerSurface()` para reconocer vídeo, audio, lector externo y embed oficial como superficies válidas. El cambio no modifica la allowlist de proveedores ni habilita URLs de embed no validadas.
- **Pruebas:** `lib/player-surface.test.ts` cubre vídeo directo, audio, embed sin página de lectura, lector externo y URLs vacías. Se añadió `test:player-surface` a `package.json` y el paso “Test player surface availability” a GitHub Actions.
- **Commit integrado:** `d0b3d4003f1aa763d4b0ea209855489db48f54af` (`ci: validate player surface regression`).
- **CI:** GitHub Actions #1026, run `47463983271`, terminó **SUCCESS**. Pasaron build/TypeScript, cadena de migraciones de PostgreSQL desechable, pruebas de PostgREST, lint y la suite nueva de reproductor.
- **Staging:** deployment `dpl_62xJaVHU7VKxwrzzWTswtK1Z7v2u` está **READY**, URL https://noir-vault-1fx8rxc76-cruzgalindocamiloandres574-8998.vercel.app. La compilación completó y generó 29/29 páginas estáticas, además de las funciones serverless.
- **Alias:** `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` está asignado a `dpl_62xJaVHU7VKxwrzzWTswtK1Z7v2u`. El alias productivo `noir-vault-psi.vercel.app` sigue asignado al deployment anterior `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`.
- **Runtime:** no se encontraron errores, warnings ni eventos fatales en logs de staging para la ventana de 30 minutos revisada. El build muestra avisos no bloqueantes de la versión de ESLint y serialización de webpack.
- **Limitación:** no se pudo completar una prueba HTTP/navegador real desde este entorno; el hostname de Vercel no es accesible desde la herramienta web. Para cerrar la regresión visual, falta probar en Android un título cuyo único medio sea un embed oficial, además de la reproducción directa ya validada por código y CI.
- **Sin cambios externos:** no se modificaron Producción, DNS, secretos, variables, Supabase compartido, Auth, Cron ni pagos. Stripe Live sigue apagado y no hubo gastos.

**Resultado:** el caso embed-only ya tiene corrección, prueba de regresión y deployment de staging READY. La publicación pública sigue bloqueada por RLS compartido sin verificar, autenticación/correo real, pruebas de dispositivo, derechos individuales y datos legales reales.

## Endurecimiento adicional de los derechos del catálogo — 5 de diciembre de 2026

- **Hallazgo:** el filtro de visibilidad de la API del catálogo consideraba suficiente que una ficha no tuviera notas de revisión pendientes. Eso podía dejar visible un archivo multimedia aun cuando no hubiese evidencia explícita de permiso comercial.
- **Corrección:** `lib/catalog-rights-visibility.ts` ahora exige, para mostrar medios reproducibles a usuarios no administradores, permiso comercial afirmativo, fundamento específico de reutilización, fundamento/licencia, al menos una URL de evidencia HTTPS sin credenciales y ausencia de notas de revisión pendientes. Los registros que solo contienen metadatos y no tienen un medio reproducible siguen visibles; los administradores conservan acceso de revisión.
- **Defensa adicional en la API:** `app/api/catalog/route.ts` aplica el filtro estricto tanto en la consulta PostgREST como en la respuesta de lista y de detalle. Esto complementa RLS, no la sustituye: la política restrictiva debe estar aplicada en la base compartida para proteger también el acceso directo a la Data API.
- **Pruebas nuevas:** `lib/catalog-rights-visibility.test.ts` cubre permiso ausente, fundamentos/licencia faltantes, enlaces HTTP/no válidos/con credenciales, notas pendientes, evidencia completa, fichas solo informativas y acceso de administración.
- **Código integrado:** commit `407ef1fd6ee920a5b933b0f9d349907678b78b70` (`fix: enforce media rights in catalog responses`), después de los commits de helper y pruebas.
- **CI:** GitHub Actions NOIR VAULT CI, run `47463245790`, terminó **SUCCESS**. Pasaron build/TypeScript, migraciones en PostgreSQL desechable, pruebas PostgREST, lint y todas las suites; la prueba nueva de derechos comerciales también pasó. Enlace: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47463245790
- **Staging:** Vercel deployment `dpl_9kBLrvjG5rK97ZL8MZrxmU4SmQ7f` está **READY**, destino `staging`, URL https://noir-vault-8tyjjmpuq-cruzgalindocamiloandres574-8998.vercel.app. El build completó, generó 29/29 páginas estáticas y creó las funciones serverless. Los aliases de staging se asignaron sin error.
- **Logs:** en la ventana consultada de 30 minutos no se encontraron errores, warnings ni eventos fatales de runtime. El build sí mostró advertencias no bloqueantes de versión de ESLint y de serialización del caché webpack. No se pudo completar una comprobación HTTP/navegador desde esta sesión; el estado READY no demuestra el comportamiento visual o de usuario.
- **Producción:** `noir-vault-psi.vercel.app` sigue asignado al deployment antiguo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`. El nuevo deployment permanece exclusivamente en staging; no se cambió DNS, alias productivo, variables, secretos, Auth, Supabase compartido, Cron ni pagos.
- **Pendiente crítico:** el conector Supabase sigue sin permisos para consultar o aplicar las migraciones RLS en la base compartida. Las migraciones de derechos y Premium están probadas en PostgreSQL desechable por CI, pero no se declara que estén aplicadas en producción. También faltan el recorrido real de correo/autenticación en Android, prueba real de reproducción y revisión individual de derechos territoriales.

**Resultado:** la API de catálogo ahora falla cerrada ante evidencia comercial insuficiente y la revisión está validada en CI y staging. NOIR VAULT continúa en preparación; no está autorizada ni lista para publicación pública.

## Auditoría adicional de autenticación y administración — 4/5 de diciembre de 2026

Esta revisión se realizó sobre el código integrado en `main` y el staging que contiene el commit de aplicación `4d6d5146735e020a21ba0bdb82a1bc4eb3d5f809`.

- **CI:** GitHub Actions #1012, run `47462129229`, terminó **SUCCESS**. El job `validate` completó build/TypeScript, migraciones en PostgreSQL desechable, lint y todas las suites; también pasó la nueva prueba de origen de callback.
- **Staging:** deployment `dpl_2v1f19Si6PoYd5a9SBdo4edPkc7E`, estado **READY**, con alias `https://noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app`. Los logs recientes filtrados por warning/error/fatal no devolvieron registros. La herramienta web no logró abrir el hostname y la resolución DNS del entorno de trabajo no estuvo disponible; por tanto, no se declara un smoke test HTTP o una prueba de navegador en esta revisión.
- **PKCE:** la documentación actual de Supabase confirma que `@supabase/ssr` utiliza PKCE para SSR y que el callback recibe un código para intercambiar mediante `exchangeCodeForSession`. El proyecto implementa ese intercambio en `/auth/confirm`, además de aceptar el flujo alternativo `token_hash`; la confirmación por token hash no se consume en el GET, sino en un POST del mismo origen después de una acción explícita del usuario. Referencias: [Password-based Auth](https://supabase.com/docs/guides/auth/passwords) y [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates).
- **Plantillas de correo — pendiente de comprobar en el proyecto:** la plantilla estándar de Supabase usa `{{ .ConfirmationURL }}`, que incorpora la URL de redirección proporcionada por la aplicación. Una plantilla personalizada puede construir el enlace con `{{ .SiteURL }}`; esa variable es fija del proyecto y puede devolver correos de Preview al hostname de Producción. Revisar las plantillas “Confirm signup” y “Reset password” en Supabase Auth → Email Templates. No sustituir `{{ .ConfirmationURL }}` por una URL de sitio fija sin verificar el destino. La configuración real de esas plantillas y la Redirect URL allowlist no pudieron leerse porque el conector Supabase sigue sin permiso para la configuración Auth.
- **Permisos de administración — revisión de código:** el esquema inicial solo concede a un usuario autenticado permiso de actualización sobre la columna `profiles.display_name`; el rol no se incluye en ese permiso. Las escrituras del catálogo están condicionadas por `private.is_admin()` en las políticas RLS. Esto es correcto en el código versionado, pero no certifica el estado de la base compartida mientras no se pueda consultar su historial y comprobar las políticas aplicadas.
- **Producción:** `noir-vault-psi.vercel.app` sigue apuntando al deployment antiguo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`. No se promovió staging ni se cambiaron aliases productivos, variables, DNS, plantillas o migraciones.
- **Siguiente puerta de salida:** confirmar en Supabase la Redirect URL exacta `https://noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app/auth/confirm`; revisar la plantilla de confirmación para que no fuerce el hostname estático de Producción; después completar el recorrido real registro → correo → confirmación → inicio de sesión y recuperación en Android. RLS de derechos/Premium en la base compartida y prueba de reproducción siguen pendientes.

**Resultado:** no se detectó un defecto adicional que justifique cambiar el código de autenticación en esta revisión. Se conserva el comportamiento seguro ya integrado y se documenta el punto externo que impide certificar la entrega real del correo. NOIR VAULT sigue en preparación, sin publicación ni cobros y sin gastos nuevos.

## Snapshot anterior — 4 de diciembre de 2026

- **Integración:** PR #56 está fusionada en `main` mediante squash; commit `c4ab97aae23548320e90bbac5a6c92750e61c145`. GitHub Actions CI #977 (`47384140922`) terminó **SUCCESS** en el commit integrado y todas las pruebas del job pasaron. El Preview `dpl_75SvL6SrGfaUKPqXqsvuVDskd33N` está READY con el mismo código de aplicación, aunque fue compilado antes del squash merge. PR #57 sigue Draft, desactualizada y no fusionable; sus cuatro hilos abiertos pertenecen al antiguo importador QLever y no justifican fusionar esa rama completa.
- **Preview:** Vercel deployment `dpl_75SvL6SrGfaUKPqXqsvuVDskd33N` está **READY** en https://noir-vault-g0231xl84-cruzgalindocamiloandres574-8998.vercel.app. El alias de rama es https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app. SSO sigue activo. La consulta reciente de logs Preview filtrada por error/fatal/warning no devolvió registros.
- **Staging del commit integrado:** Vercel deployment `dpl_DHSyhmVbYKV65r5EdhZ1NWk7oq7x` está **READY** en https://noir-vault-kkp9l1bln-cruzgalindocamiloandres574-8998.vercel.app, destino `staging`, commit exacto `c4ab97aae23548320e90bbac5a6c92750e61c145`. La compilación ejecutó `npm run build`, TypeScript/lint de Next y generó las 29 páginas estáticas. No tiene aliases asignados; no sustituyó los aliases de Producción. La vista raíz y las APIs se probaron por HTTP; el cliente JavaScript no se ejecutó en esta comprobación.
- **Producción:** el deployment vigente sigue siendo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, rama `main`, commit `731e51c96796c1b05ff767847d18f33543789b79`, dominio `https://noir-vault-psi.vercel.app`. La rama Preview no se ha promovido y no se ha cambiado el alias de Producción.
- **Incidencia de Producción:** Vercel agrupa el error `Open catalog sync failed { message: 'Bad Request' }` en `/api/catalog/sync` en el deployment antiguo; la última aparición registrada fue el 4 de diciembre de 2026 a las 05:56 UTC. La corrección del filtro de LibriVox quedó integrada en `main` con el commit `c4ab97a`; todavía no está en el deployment de Producción (`731e51c`). `main/vercel.json` conserva Cron diarios a las 05:00 UTC (LibriVox) y 09:00 UTC (Wikidata). No se pausaron ni modificaron.
- **Base de datos:** Supabase Free, proyecto `ptnmewclkvgbzfrlvdow`, activo. La lectura actual confirma 385 fichas, 381 publicadas y `content_metadata` de tipo `jsonb`. El índice único `movies_title_unique_idx` existe y respalda el upsert LibriVox por título. Los checkpoints permanecen sin cambios: LibriVox `next_offset=0, completed=false, total_imported=0`; Wikidata `next_offset=200, completed=true, total_imported=124`.
- **Reproducción:** 192 fichas publicadas/disponibles tienen una URL con formato compatible con los validadores; esto no confirma que la red, el códec o el reproductor Android funcionen en una sesión real. Hay 0 `audio_url` directas y 0 arrays `audio_tracks` no vacíos. Audio Latino no está disponible como pista interna verificada.
- **Derechos:** los campos de licencia y reutilización son evidencia documental declarada, no un dictamen. Ningún indicador sustituye la revisión de titularidad, música, doblaje, subtítulos, restauraciones y autorización comercial/territorial en Colombia.
- **Presupuesto:** Vercel Hobby y Supabase Free permanecen sin upgrades. Stripe Live está apagado. No se contrataron servicios ni se realizaron cargos.

**Decisión vigente: NOIR VAULT no está lista para lanzamiento público.** CI y staging validan el build integrado y las respuestas HTTP del catálogo, pero no sustituyen la ejecución del navegador en Android, reproducción real/decodificación por proveedor, prueba de correo con una cuenta controlada, autorización del callback de Supabase, derechos individuales ni aprobación de publicación.

## 1. Decisión de producto para la primera publicación

NOIR VAULT se presentará como una plataforma de descubrimiento y reproducción de contenidos con fuentes y permisos comprobados. La primera versión debe priorizar estabilidad y claridad sobre el tamaño anunciado del catálogo.

### Incluido en la primera versión

- Portada premium, navegación y catálogo por formatos.
- Películas, series, anime, documentales, cortometrajes, podcasts, manga, audiolibros y conciertos, mostrando solo secciones con fichas reales.
- Búsqueda, filtros y fichas con descripción, créditos, procedencia y estado de disponibilidad.
- Cuenta de usuario, biblioteca personal y progreso de reproducción, después de validar la autenticación real.
- Reproductor para fuentes compatibles y autorizadas; enlaces oficiales externos cuando la reproducción dentro de NOIR VAULT no esté habilitada.
- Panel de administración con permisos verificados.
- Audio latino únicamente cuando exista una pista directa, segura, reproducible y verificada. Un campo de idioma no demuestra que haya una pista disponible.

### No prometer en la primera versión

- 10.000 títulos por sección ni un catálogo de ese tamaño sin importación, revisión y derechos acreditados.
- Que todas las fichas se reproducen directamente en NOIR VAULT.
- Que todo el catálogo tiene audio latino, doblaje o subtítulos completos.
- Que una URL HTTPS, una ficha en Wikidata o una grabación de dominio público en otro país concede derechos comerciales en Colombia.
- Membresías Premium cobrables, disponibilidad 24/7, DRM, transcodificación propia o distribución de vídeo a gran escala.

## 2. Estado comprobado del proyecto

| Área | Estado actual | Decisión |
|---|---|---|
| Código | PR #56 ya está fusionada; commit `c4ab97a`; CI #977 terminó SUCCESS | Mantener Producción bloqueada hasta completar gates y obtener aprobación de release |
| PR complementaria | PR #57 Draft; conserva cuatro observaciones antiguas del endpoint de sincronización | No fusionar separadamente |
| Preview Vercel | READY, SSO activo, build del commit validado | Usar para pruebas protegidas; no equivale a Producción |
| Producción Vercel | Sigue en el commit anterior de `main`; tiene un grupo de error 400 en sincronización | No promover ni cambiar DNS sin autorización |
| Supabase | Plan Free; 385 fichas, RLS activo en tablas públicas revisadas, migraciones recientes aplicadas | No usar datos de Producción para experimentos destructivos |
| Autenticación | Callback de Preview no confirmado en Redirect URLs; correo real y flujo completo pendientes | No declarar registro completo hasta probarlo |
| Catálogo | 385 fichas; contadores API y medios realmente reproducibles son métricas distintas | Mostrar cantidades reales y estados por ficha |
| Reproductor | Validadores y ficha individual incorporados; reproducción Android real aún no probada | Activar solo fuentes completas, probadas y autorizadas |
| Audio | 0 pistas directas; 0 arrays de pistas | No anunciar Audio Latino interno disponible |
| Derechos | Revisión territorial y comercial individual pendiente | Mantener bloqueada la exhibición de cualquier copia no despejada |
| Pagos | Stripe Live apagado; no se habilitaron cobros | Mantener checkout cerrado |
| Costes | Vercel Hobby y Supabase Free; presupuesto adicional $0 | No actualizar planes ni comprar servicios |
| Automatización | Cron de Producción existente sigue en `main`; importadores no se ejecutaron manualmente durante esta revisión | No lanzar importaciones adicionales sin revisión y autorización |

## 3. Ruta de trabajo en orden obligatorio

### Fase A — Cerrar y validar la integración

1. Mantener `main` como rama integrada tras PR #56. Conservar PR #57 en Draft: está desactualizada, no es fusionable y sus cuatro observaciones abiertas apuntan al antiguo importador QLever.
2. Revalidar build, TypeScript, ESLint y pruebas en el commit exacto que se considere para release.
3. Resolver cualquier observación nueva sobre código, seguridad, integridad del catálogo o migraciones.
4. Mantener SSO en Preview. Probar la experiencia autenticada solo con una cuenta autorizada.
5. No fusionar ni promover a Producción de forma automática.

**Criterio de salida:** CI verde en el commit exacto; Preview READY desde el mismo código; revisión de cambios y autorización de release.

### Fase B — Corregir sincronización y catálogo

1. Verificar que la corrección LibriVox resuelve el HTTP 400 observado en el deployment antiguo, sin ejecutar importaciones reales contra la base de Producción.
2. Mantener checkpoints y leases protegidos; no usar offsets manuales salvo recuperación explícita, autorizada y justificada.
3. Distinguir títulos reproducibles, enlaces externos, próximos y pendientes.
4. Verificar cada URL, disponibilidad, códec y reproducción completa en Android/desktop.
5. Confirmar licencia, autorización comercial, territorio, atribución y condiciones de cada obra y sus componentes.
6. Mantener desactivada la reproducción interna cuando falte evidencia o autorización.
7. Importar metadatos por lotes moderados solo después de probar el proceso en un entorno aislado y revisar su efecto en los contadores.

**Criterio de salida:** lista de títulos autorizados y reproducidos completamente en dispositivos reales; los demás siguen identificados como externos, próximos o pendientes.

### Fase C — Completar cuentas y administración

1. En Supabase, autorizar el callback de Preview `https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app/auth/confirm**` en Authentication → URL Configuration → Additional Redirect URLs.
2. Confirmar Site URL y callback del hostname definitivo antes de publicar.
3. Probar registro, confirmación, inicio y cierre de sesión, recuperación y cambio de contraseña con una cuenta de prueba.
4. Probar que una cuenta normal no pueda abrir el panel ni escribir en el catálogo.
5. Probar con una cuenta administradora la edición de fichas y las operaciones de catálogo.
6. Verificar que biblioteca y progreso de un usuario no sean visibles para otro.
7. Confirmar un método de correo adecuado para registros públicos antes de lanzar. El SMTP predeterminado del plan Free no es suficiente para usuarios externos; no contratar un proveedor sin autorización y presupuesto.

**Criterio de salida:** recorrido real completo de autenticación y control de acceso; no basta con que las páginas devuelvan HTTP 200.

### Fase D — Preparar Vercel y el dominio

1. Mantener el proyecto actual `noir-vault` en Vercel Hobby mientras siga dentro de los límites gratuitos.
2. Conservar `git.deploymentEnabled: false`; los despliegues de validación se realizan de forma manual y controlada.
3. Revisar las variables por ambiente sin mostrar ni copiar secretos al repositorio o al chat.
4. Confirmar el dominio propio exacto que posee el propietario antes de modificar DNS.
5. Configurar el dominio y HTTPS solo después de aprobar el release; después alinear Site URL, callbacks y `NEXT_PUBLIC_SITE_URL`.
6. Mantener la implementación Production actual como rollback hasta que la nueva versión supere todos los controles.

**Criterio de salida:** deployment Production aprobado, variables correctas, rutas y autenticación comprobadas y dominio HTTPS funcionando.

### Fase E — Habilitar pagos solo en una etapa posterior

1. Crear/confirmar una base Supabase aislada para pruebas sin afectar Producción y sin incurrir en costes no autorizados.
2. Probar Checkout, webhook firmado, duplicados, suscripción, cancelación y portal con Stripe Test.
3. Revisar derechos comerciales del catálogo Premium, identidad del operador, impuestos, políticas y condiciones de alojamiento.
4. Verificar que el control Premium proteja todas las rutas y medios, no solo el botón de pago.
5. Solicitar autorización expresa antes de cualquier clave Live, cargo o servicio de pago.

**Criterio de salida:** E2E en entorno aislado, elegibilidad Premium real, revisión legal/comercial y autorización explícita. Hasta entonces, Stripe Live, Mercado Pago y la venta de membresías permanecen apagados.

## 4. Acciones externas que requieren al propietario

- Añadir y guardar el callback de Preview en el panel de Supabase.
- Abrir desde Android el correo real de confirmación y completar las pruebas de cuenta normal y administrador.
- Confirmar el hostname exacto del dominio propio cuando se autorice conectarlo.
- Facilitar datos reales del operador para completar las páginas legales y de contacto.
- Aprobar por separado cualquier pausa o modificación de Cron en Producción, fusión del PR, publicación Production o cambio DNS.
- Completar la verificación jurídica y técnica de cada medio antes de activar reproducción comercial.

No enviar claves, contraseñas, códigos de autenticación ni secretos por el chat o en capturas.

## 5. Cambios expresamente bloqueados hasta autorización

- PR #56 ya está fusionada en `main`; no volver a fusionarla. No fusionar PR #57: está desactualizada y conserva observaciones sobre código anterior.
- No promover Preview a Production ni cambiar el alias productivo.
- No modificar DNS ni dominio personalizado.
- No pausar ni cambiar los Cron activos sin una decisión explícita sobre sus efectos.
- No ejecutar importaciones manuales ni pruebas de escritura sobre el catálogo de Producción.
- No desactivar SSO en Preview ni la confirmación de email de Supabase.
- No activar Stripe Live, Mercado Pago ni cobros.
- No contratar SMTP, almacenamiento, hosting, CDN, planes, créditos o servicios de pago.
- No anunciar biblioteca Premium ni vender acceso a material sin derechos verificados.
- No alojar archivos de películas/episodios en Vercel ni asumir que el hosting es un CDN de streaming.

## 6. Lista de cierre de publicación

- [x] PR #56 revisada e integrada en `main` mediante squash; los hilos de revisión de la PR quedaron resueltos.
- [x] CI verde en el commit integrado `c4ab97a` (run #977, todos los pasos aprobados).
- [x] Staging compilado desde el commit integrado `c4ab97a` y marcado READY. La validación visual/hidratación completa en navegador sigue pendiente.
- [ ] Callback y correo de Supabase probados desde Android.
- [ ] Cuenta normal y cuenta administradora probadas; RLS y biblioteca aislada verificadas.
- [ ] Portada, navegación, búsqueda, filtros y ficha individual comprobados.
- [ ] Reproductor probado de principio a fin en Android y escritorio para cada proveedor habilitado.
- [ ] Audio Latino anunciado solo cuando exista una pista directa y verificada.
- [ ] Derechos, licencias, atribuciones y territorio comprobados para cada contenido habilitado en Colombia.
- [ ] Políticas, términos, aviso legal y contacto completados con información real.
- [ ] Dominio HTTPS y metadatos canónicos verificados.
- [ ] Despliegue Production aprobado y rollback identificado.
- [ ] Stripe Live y cobros siguen apagados hasta una decisión posterior.

## 7. Definición de “lista para subir”

NOIR VAULT estará lista para subir cuando todos los puntos de la sección 6 estén comprobados para el mismo commit y el mismo hostname. Mientras falten pruebas reales de correo y reproducción, derechos territoriales, datos legales o aprobación de Producción, el estado correcto es **en preparación**, no “publicada” ni “terminada”.

**Restricción económica:** mantener el proyecto en cero gastos nuevos. No comprar planes, dominios, créditos, almacenamiento multimedia ni servicios adicionales. Si un paso requiere dinero, detenerlo y dejarlo documentado hasta que haya ingresos y autorización.

---

# Historial de validaciones y cambios previos

Las siguientes entradas conservan el historial del trabajo. Sus cifras, versiones y estados son los que se observaron en las fechas indicadas; cuando contradigan el bloque de estado vigente del inicio, prevalece el estado vigente.
## Refuerzo del importador LibriVox — 2 de diciembre de 2026

- PR #56: https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/56
- Rama: `test/harden-librivox-response`; permanece abierta y sin fusionar.
- Se añadió validación estricta del JSON y de la lista `books`, para que una respuesta inesperada del proveedor no se convierta en una página vacía que marque la importación como terminada.
- El tamaño del lote de 100 queda centralizado y protegido por prueba; los detalles de errores HTTP se normalizan y limitan a 240 caracteres.
- Pruebas aisladas ejecutadas con Node.js 22: **7/7 pasaron**.
- La PR añade la suite `test:librivox-import` a GitHub Actions y elimina la exclusión de `supabase/**` para que los cambios de migraciones también activen la validación general.
- La conexión de GitHub Actions no devolvió todavía una ejecución ni estados para el head consultado de la PR. No se declara CI verde y no se fusiona hasta disponer de una validación completa.
- No se ha llamado a LibriVox ni se ha escrito en Supabase. No se ha desplegado preview para este commit ni se ha modificado producción, DNS, secretos o pagos.


## Validación de PR #56 en staging — 2 de diciembre de 2026

- PR: https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/56
- Commit probado: `f405d7f370752d488a43c711e79449b25032f9b3`, rama `test/harden-librivox-response`.
- Pruebas de la nueva lógica, ejecutadas de forma aislada con Node.js 22: **7/7 correctas**.
- Vercel staging: deployment `dpl_7o6K2dWVUkruNVotA5aaCrgZhuJw`, URL https://noir-vault-6ueh41zgv-cruzgalindocamiloandres574-8998.vercel.app, estado `READY`.
- La compilación Next.js terminó correctamente: dependencias instaladas, compilación optimizada, comprobación de tipos y lint, 29/29 páginas generadas y funciones serverless creadas.
- Smoke tests HTTP:
  - `/`, `/login`, `/registro`, `/confirmar-correo`: HTTP 200.
  - `/api/catalog?page=1`: HTTP 200, 352 registros visibles, 18 páginas.
  - `/api/catalog?page=999`: HTTP 200, lista vacía, total 352 y 18 páginas; no se reproduce el error de rango PostgREST.
  - `/api/catalog?page=1&type=movie`: HTTP 200, 144 fichas en total y 20 resultados en la primera página.
  - `/api/catalog/sync?source=librivox` por GET sin secreto: HTTP 401, como exige la protección de Cron.
  - `/api/checkout`: HTTP 503 porque este Preview no tiene una clave privada Supabase para una base aislada. La protección se mantiene cerrada y no se copiaron secretos de Producción.
  - `/robots.txt` y `/sitemap.xml`: HTTP 200, pero todavía anuncian el hostname de Producción anterior. Se actualizarán al definir el hostname final de Netlify y su `NEXT_PUBLIC_SITE_URL`; no cambiar esa URL en el entorno productivo heredado.
- Consulta de errores agrupados de Vercel para la última hora: no encontró errores de ejecución. Esto no equivale a pruebas de navegador ni reproducción completa.
- La página SSR muestra placeholders del catálogo mientras hidrata el cliente. El fetch HTTP no ejecuta JavaScript interactivo: sigue pendiente probar visualmente búsqueda, filtros, ficha, reproductor y cuenta en un navegador real, especialmente Android.
- GitHub Actions sigue sin reportar ejecuciones ni checks asociados al head de esta PR. No se declara CI Actions verde ni se fusiona todavía. La validación disponible es Vercel build más 7/7 pruebas dirigidas.
- El SSO de Preview permanece habilitado. Se restauró la regla del proyecto que evita despliegues automáticos desde Git (`commandForIgnoringBuildStep=exit 0`). La vista nueva es solo staging: no se promocionó a producción, no se tocó DNS, Supabase ni pagos.


## Desglose de reproducción visible en el catálogo de staging — 2 de diciembre de 2026

Consulta de solo lectura a `GET /api/catalog` con `playback=internal` en la vista de staging, conservando las reglas RLS del proyecto conectado:

| Formato | Fichas con fuente interna reconocida por la API |
|---|---:|
| Películas | 3 |
| Series | 11 |
| Anime | 0 |
| Documentales | 43 |
| Cortometrajes | 116 |

- El catálogo visible total de la misma API es 352 fichas; 226 figuran como disponibles, 175 como medio integrado y 51 como enlace externo, 4 próximas y 122 pendientes.
- El filtro `audio=latin` devuelve 47 fichas marcadas con `has_latin_spanish`; ese dato es una marca de catálogo y **no prueba** que exista una pista de audio latino reproducible. No se ha certificado un número de pistas latinas reales.
- Estos contadores son resultados del filtro de API y la sesión/RLS actual; no equivalen a una auditoría de licencia ni a una prueba de reproducción completa.
- La primera publicación debe rotular cada ficha según su acceso real. No anunciar todas las 352 como películas reproducibles: películas con fuente interna reconocida son 3; el grueso de las fuentes internas visibles está en cortometrajes y documentales.


## Revisión de estado de PR #56 — 2 de diciembre de 2026 (comprobación adicional)

- Se volvió a consultar GitHub para el commit `f405d7f370752d488a43c711e79449b25032f9b3`: la API de ejecuciones para el evento `pull_request` continúa devolviendo cero ejecuciones.
- El estado combinado del commit devuelve únicamente el check de Vercel en estado `success`. No hay un check de GitHub Actions que permita declarar CI verde.
- Se inspeccionó `.github/workflows/ci.yml` en la rama de la PR: sí declara `pull_request` hacia `main`; las únicas rutas ignoradas son documentación y archivos Markdown. La PR cambia además código TypeScript, `package.json` y el propio workflow, por lo que esos filtros de rutas no explican la ausencia de ejecución.
- No se puede confirmar desde la conexión disponible si Actions está desactivado a nivel del repositorio o si existe otro ajuste administrativo; no se modifican permisos ni configuración de cuenta para intentar forzar una ejecución.
- Repetición independiente de la suite LibriVox en Node.js 22: **7 pruebas aprobadas, 0 fallidas**.
- Se volvió a consultar el deployment de staging: sigue `READY` y corresponde exactamente al head SHA de la PR. La consulta de errores de ejecución de Vercel para la última hora no encontró errores.
- La PR #56 permanece abierta y sin fusionar hasta disponer de CI verificable. Producción, DNS, secretos, base de datos productiva y pagos permanecen sin cambios.


## Revisión de Supabase Auth y RLS — 2 de diciembre de 2026

- El proyecto conectado está `ACTIVE_HEALTHY`, se creó el 23 de noviembre de 2026, está en región `us-west-2`, usa PostgreSQL 17.12.0.000 y pertenece a una organización con plan `free`.
- Supabase publicó el 3 de junio de 2026 una restricción: los proyectos Free nuevos que usan el SMTP predeterminado no pueden personalizar plantillas Auth. Este proyecto fue creado después de esa fecha. Por tanto, la instrucción anterior de cambiar la plantilla `Confirm signup` no es aplicable mientras permanezca el SMTP predeterminado.
- La ruta de callback existente admite el enlace estándar de Supabase/PKCE (`code`) y el flujo diferido (`token_hash`). El último solo puede usarse cuando el propietario configura un SMTP propio y puede editar la plantilla. Se actualizó `docs/SUPABASE_EMAIL_CONFIRMATION_SETUP.md` para explicar las dos rutas y no pedir una acción imposible en el SMTP predeterminado Free.
- El mensaje del login ahora recomienda intentar iniciar sesión cuando un enlace no se puede verificar o ya fue usado; solo si la cuenta sigue sin confirmar debe solicitarse otro correo.
- El propietario todavía debe fijar el Site URL y Redirect URLs del hostname HTTPS definitivo. No se ha cambiado el panel de Auth ni se ha configurado un SMTP externo.
- Auditoría de solo lectura: las 7 tablas públicas revisadas tienen RLS activado. Las políticas de `movies` aplican restricciones RLS de tipo `RESTRICTIVE` para exigir base y evidencia de derechos comerciales a material con medios para usuarios anónimos y autenticados (con excepción del administrador). Biblioteca, progreso y perfil tienen condiciones de propiedad por `auth.uid()`; no se modificó ninguna política ni grant.
- Supabase Advisors: una advertencia de seguridad por protección contra contraseñas filtradas desactivada y cuatro avisos informativos de índices no usados. No se modificó la configuración ni se eliminaron índices; revisar la disponibilidad de la protección sin comprar un plan.
- Las tablas consultadas y el catálogo siguen respondiendo por Data API. La comprobación de RLS es de configuración; no sustituye las pruebas de recorrido con dos cuentas reales distintas.

## Correcciones adicionales de UX y documentación — 2 de diciembre de 2026

- Se actualizó la guía de correo para distinguir el SMTP predeterminado Free del uso opcional de un SMTP propio. No se ha seleccionado ni conectado proveedor externo.
- Se aclaró que la confirmación diferida mediante `token_hash` depende de una plantilla editable; con el SMTP predeterminado se conserva el enlace estándar `{{ .ConfirmationURL }}` y se debe probar el callback PKCE y el inicio de sesión.
- El login ofrece una salida comprensible cuando un enlace fue consumido o venció: intentar iniciar sesión y pedir otro enlace solo si la cuenta continúa pendiente.
- Cambios hechos en la rama de PR #56; falta desplegar y comprobar el nuevo head antes de considerar esta revisión cerrada.
- La restricción económica continúa vigente: ningún SMTP de pago, ampliación Supabase, almacenamiento, upgrade, dominio o cobro se activa sin presupuesto y autorización explícita.


## Revisión de CodeRabbit y tolerancia a registros LibriVox defectuosos — 2 de diciembre de 2026

- CodeRabbit señaló que una entrada inválida individual dentro de una página de LibriVox podía detener la importación y dejar el cursor en el mismo offset. Se confirmó el caso y se corrigió en `lib/librivox-import-response.ts` y `app/api/catalog/sync/route.ts`.
- La respuesta ahora conserva por separado los objetos de audiolibro válidos, el total bruto de entradas devueltas y la cantidad descartada por formato inválido.
- El cursor `next_offset` y el indicador de fin de importación usan el total bruto recibido del proveedor; los registros válidos se procesan normalmente, mientras que nulos, primitivas y arrays defectuosos no bloquean los lotes posteriores.
- La ruta también ignora autores malformados dentro de la ficha sin hacer fallar el lote.
- JSON inválido, payload sin objeto raíz o `books` ausente/no-array continúan fallando de forma segura; no se confunden con una página final vacía.
- Pruebas locales de la suite LibriVox con Node.js 22: **8/8 aprobadas**.
- Vista de staging del código corregido: https://noir-vault-ozo435nla-cruzgalindocamiloandres574-8998.vercel.app, deployment `dpl_J8sfGKJboJ9qaGYk4uZSJ2YkczsG`, commit de código `4267329c05b10417b0b8d1b76fa9327feb09b913`, estado `READY`.
- Build: Next.js compiló correctamente; lint y comprobación de tipos completados; **29/29 páginas** generadas y funciones serverless listas.
- Smoke HTTP: home, login, registro y confirmación 200; catálogo general y películas 200; página 999 retorna lista vacía 200; GET de sincronización sin secreto 401; Checkout sigue cerrado 503 por falta de Supabase aislado.
- La URL protegida de staging conserva SSO. La regla de ignorar builds automáticos de Git se restauró a `exit 0` tras crear la vista.
- GitHub Actions aún no presenta una ejecución ni un estado de workflow asociado al head actualizado. El resultado de Vercel no se presenta como check de Actions.
- No se ejecutó importación real de LibriVox ni se escribió en Supabase. No hubo cambios en Producción, DNS, secretos o pagos.

## Cierre de revisión #56 — 3 de diciembre de 2026

- Head de código validado: `c25e9771432aee758d04121c1d0323de23b338d6`.
- GitHub Actions **NOIR VAULT CI #775** terminó en `success`: build y tipos, lint, guardia de Stripe de pruebas y todas las pruebas configuradas, incluida la suite LibriVox.
- La guía de Supabase Auth ahora limita el SMTP predeterminado a pruebas controladas con direcciones de miembros del equipo. El registro público queda bloqueado hasta configurar y probar un método de correo apto para producción.
- El importador LibriVox conserva el cursor cuando una respuesta JSON válida trae registros, pero ninguno produce una ficha importable. La excepción se lanza antes de actualizar `catalog_import_state`; un reintento autorizado vuelve al mismo offset. Una lista vacía real sigue cerrando el lote final.
- Vercel staging: deployment `dpl_6vWbucpVEiJov2dED4mYj3UHGZKw`, estado `READY`, URL https://noir-vault-icxzcxpde-cruzgalindocamiloandres574-8998.vercel.app. Compilación de Next.js correcta, lint/tipos, 29/29 páginas y funciones serverless.
- Smoke tests HTTP en staging: home, login, registro y confirmación 200; catálogo general y películas 200; página 999 vacía 200; GET LibriVox sin secreto 401; Checkout 503 fail-closed porque no hay backend aislado de pagos configurado.
- `robots.txt` y `sitemap.xml` responden 200, pero siguen usando el host Vercel heredado. Corregirlos únicamente después de que el propietario conecte Netlify y confirme el hostname definitivo.
- La URL de staging conserva SSO. Se restauró `commandForIgnoringBuildStep=exit 0` tras crear el deployment puntual.
- No se ejecutó importación LibriVox, no se escribió en Supabase, no se probaron correos con destinatarios reales y no se hizo prueba de reproducción Android. No se cambiaron Producción, DNS, claves, pagos o datos.
- La PR #56 continúa abierta y sin fusionar; las observaciones nuevas de CodeRabbit ya fueron tratadas, pero aún no se ha publicado una nueva revisión del bot sobre el último SHA.

## Recuperación administrada del importador y callbacks de hosting — 3 de diciembre de 2026

- Se añadió una recuperación explícita para las páginas LibriVox no vacías que no producen ninguna ficha importable. La respuesta HTTP 409 informa el offset bloqueado y el siguiente offset sugerido, sin escribir fichas ni avanzar el cursor.
- El panel de administración muestra un botón independiente para saltar ese lote. Requiere confirmación explícita y envía el offset siguiente; el resto de lotes continúa desde allí.
- El parámetro `offset` solo se acepta en una solicitud POST con sesión administradora verificada. Las llamadas de Cron/GET no pueden sobrescribir ni saltar el cursor. El offset debe ser un entero no negativo y seguro.
- Se añadieron pruebas para offsets válidos, negativos, decimales, notación científica, valores inseguros y rechazo de llamadas no administrativas.
- La primera CI (#780) detectó que el botón de importación normal pasaba el evento del clic a una función opcionalmente parametrizada. Se corrigió a `onClick={() => void syncAudiobooks()}`; el último commit de código es `7d1b6eaafc6a0c808455d5f6c1c59354d806b4cf`. CI #783 está en curso; no declarar el cambio aprobado hasta su resultado final.
- Se corrigieron las guías de Netlify/Supabase para permitir ambos callbacks exactos en Redirect URLs: `/auth/confirm` (usado actualmente por registro y reenvío) y `/auth/callback` (ruta conservada para OAuth/compatibilidad). El hostname final se configurará cuando Netlify esté conectado.
- Estas acciones solo modifican código y documentación en la rama de PR #56. No ejecutan importaciones, no escriben en Supabase, no cambian DNS, producción, secretos o pagos.

## CI #784 y staging actualizado — 3 de diciembre de 2026

- Commit validado: `13fc12d533f6c59e2dc874e431fbe2626451a680`.
- GitHub Actions **NOIR VAULT CI #784** finalizó en `success`: instalación, build/TypeScript, ESLint y todas las suites configuradas, incluida la suite de recuperación LibriVox.
- Vercel staging deployment: `dpl_DqaXz3N4kPWv27LQY6J7HVagJ1Qy`, estado `READY`, URL https://noir-vault-r27bc7pax-cruzgalindocamiloandres574-8998.vercel.app. Corresponde al SHA anterior y conserva SSO de Preview.
- Build de staging: Next.js 15.5.29, compilación correcta, comprobación de tipos/lint y 29/29 páginas estáticas; funciones serverless creadas.
- Smoke tests HTTP en esa vista: home, login, registro y confirmación 200; catálogo general 200 (352 fichas, 20 en la primera página); página 999 200 con 0 resultados; filtro de películas 200 (144 fichas, 20 en primera página).
- Las rutas de importación LibriVox por GET sin secreto, con y sin parámetro `offset`, devuelven 401. Checkout sigue en 503 fail-closed porque no existe un entorno Supabase aislado de pagos configurado.
- Logs de runtime Vercel filtrados por `error` y `fatal` durante los últimos 30 minutos: no se encontraron registros.
- `robots.txt` y `sitemap.xml` responden 200, pero todavía contienen el hostname Vercel anterior `noir-vault-psi.vercel.app`. Se actualizarán únicamente después de que el propietario conecte Netlify y confirme el hostname final.
- La recuperación de offset sigue limitada a POST con sesión administradora; Cron/GET no puede sobrescribir el cursor. No se ejecutó ninguna importación real ni se escribieron datos en Supabase.
- No se realizaron pruebas reales de correo, OAuth, reproducción de medios, administrador en navegador Android ni dos cuentas distintas. Los smoke tests son HTTP y no demuestran hidratación JavaScript ni playback.
- No se modificaron Producción, DNS, claves, configuración privada de Supabase, SMTP ni pagos. El proyecto Vercel mantiene la regla de builds automáticos ignorados restaurada a `exit 0` tras el despliegue puntual.

## Deduplicación por título, CI #792 y staging actualizado — 3 de diciembre de 2026

- Auditoría de solo lectura del esquema Supabase: `public.movies` tiene un índice único global `movies_title_unique_idx`; `catalog_source` no tiene índice único. Un registro con el mismo título de otra fuente podía hacer fallar un lote LibriVox y dejar su cursor sin avanzar.
- Se incorporó `lib/catalog-import-dedupe.ts` con filtros específicos para ambas fuentes:
  - LibriVox comprueba URL de origen y título ya existentes y elimina títulos/URLs repetidos en el lote antes de insertar.
  - La inserción LibriVox usa `ON CONFLICT (title) DO NOTHING` y cuenta las filas realmente insertadas; las colisiones concurrentes no bloquean el cursor.
  - Wikidata permite refrescar una ficha cuando el título pertenece al mismo QID, pero omite títulos que ya pertenecen a otra fuente/QID.
- Se agregaron siete pruebas de deduplicación y un paso dedicado en GitHub Actions. La documentación de desarrollo incluye el comando `npm run test:catalog-import-dedupe`.
- GitHub Actions **NOIR VAULT CI #792** terminó en `success` para el head `f2de675b3dd07ddf3c1931c7f810d05c6222212f`: build/TypeScript, ESLint y todas las suites, incluidas LibriVox y deduplicación por título.
- Vercel staging actualizado: deployment `dpl_4rJaPixYcinFEuxZcVLzZ2qqh56L`, estado `READY`, URL https://noir-vault-lac3xzho1-cruzgalindocamiloandres574-8998.vercel.app; Next.js 15.5.29, 29/29 páginas y funciones serverless.
- Smoke HTTP: home/login/registro/confirmación 200; catálogo general 352 fichas; películas 144 (3 con medios internos reconocidos, 16 externas); audiolibros 3, todos externos; filtro interno 175 y externo 51; página 999 vacía 200; GET LibriVox sin secreto 401; Checkout 503 fail-closed.
- Runtime logs de Vercel filtrados por errores/fatales en los últimos 30 minutos: sin registros.
- `robots.txt` y sitemap continúan usando el valor de `NEXT_PUBLIC_SITE_URL` configurado en este staging, el hostname Vercel heredado. Las rutas ya leen esa variable; definir el hostname correcto en Netlify resolverá la canonical sin editar código ni utilizar URLs temporales.
- La protección SSO sigue activa en Preview. La regla de compilación automática ignorada por Git se restauró a `exit 0` después del despliegue puntual.
- No se ejecutaron importaciones reales ni escrituras de base de datos. La consulta a índices, políticas y estructura fue solo lectura; no se alteraron políticas, índices, usuarios, datos, producción, DNS, secretos, SMTP o pagos.
- La validación HTTP no incluye sesión real de administrador, confirmación de correo real, reproducción multimedia en Android ni pruebas con dos cuentas. El catálogo API y la CI no sustituyen esas pruebas.


## Endurecimiento de Wikimedia Commons — CI #821

- Se creó `lib/commons-image-response.ts` para validar la estructura de la respuesta, el título de archivo, el dominio y los campos de licencia/crédito.
- Solo se acepta una miniatura HTTPS del hostname exacto `upload.wikimedia.org`, sin credenciales, puerto ni fragmento, y con ruta bajo `/wikipedia/`.
- Se consideran únicamente etiquetas reconocidas de CC0, dominio público y CC BY / CC BY-SA. Etiquetas desconocidas o restrictivas se omiten; la aceptación automática de la etiqueta sigue sin ser una certificación de derechos territoriales o comerciales en Colombia.
- `fetchCommonsImages` tiene timeout de 8 segundos y maneja fallos HTTP, timeout, JSON inválido y payload inesperado como ausencia opcional de póster. La importación Wikidata puede continuar con sus fichas de metadatos.
- Se añadieron cinco pruebas automatizadas y el paso `test:commons-image-response` a GitHub Actions.
- CI #821 finalizó en `success` para `dee72d56f3415a8ad741e72574c8423485358cca`: build, TypeScript, ESLint y las 13 suites pasaron.
- No se ejecutó ninguna importación, no se escribió en Supabase, no se desplegó esta rama y no se fusionó la PR.


## Correcciones de integridad y concurrencia — CI #845

- `buildWikidataImageMetadata` conserva el póster, la licencia y el crédito actuales de una ficha con QID si el siguiente intento no obtiene una imagen nueva. Una imagen Commons validada sí puede reemplazarlos.
- La atribución de Commons usa el campo personalizado `Attribution` cuando existe; en caso contrario conserva tanto `Artist` como `Credit`. Se añadieron pruebas.
- `getLicenseUrl` devuelve la página general de licencias para etiquetas no reconocidas incluso cuando contienen una versión numérica; ya no deduce una licencia BY sin evidencia. Se añadió una prueba de regresión.
- La recuperación de Wikidata requiere una sesión administradora por POST, el checkpoint esperado y un salto máximo de un lote. El destino sugerido se calcula con el tamaño bruto real de la página dañada, no con el tamaño máximo del lote.
- La recuperación confirmada persiste el salto con compare-and-set antes de consultar la página siguiente; así se pueden recuperar páginas consecutivas sin dejar el checkpoint antiguo.
- LibriVox aplica la misma transición confirmada, protege el contador con el total observado al inicio y conserva un checkpoint que no puede ser sobrescrito por un lote competidor.
- Ambos importadores reclaman una reserva temporal en `catalog_import_state.updated_at`, con vencimiento de 90 segundos y liberación al finalizar. Esta estrategia reutiliza una columna existente y no requiere migración; queda pendiente verificarla con una prueba real en Supabase aislado, especialmente que ningún trigger modifique automáticamente ese campo.
- El panel de administración expone la recuperación de lotes dañados de Wikidata con confirmación explícita. Se corrigió además el manejador del botón normal para que no pase el evento React a la función de sincronización.
- Se añadieron tres comandos/suites: `test:wikidata-image-metadata`, `test:wikidata-import-offset` y `test:catalog-import-lock`. En total CI #845 ejecutó 16 suites, todas correctas.
- La rama se alineó con el historial actual de `main`; la comparación muestra cero commits detrás. PR #56 queda abierta y no fusionada.
- No se realizaron importaciones ni escrituras en Supabase; tampoco se desplegó el nuevo código ni se tocaron pagos, DNS, secretos o Producción.

## Estado verificado de CI #846 y revisiones — 3 de diciembre de 2026

- GitHub Actions **NOIR VAULT CI #846** terminó en `success` para el head `01928cb6fb104242752fd795afa0d1c91ee6a662`. El único job `validate` completó instalación, build/TypeScript, ESLint y las 16 suites configuradas: guardas Stripe de prueba, subtítulos, redirecciones Auth, allowlists multimedia, readiness Premium, importación LibriVox, deduplicación, respuestas Wikidata, validación de Commons, preservación de metadatos, recuperación de offsets, lease, autorización de sincronización, protección same-origin y enlaces de licencia.
- Se contrastó el flujo de autenticación en registro, callback PKCE, confirmación diferida y recuperación de contraseña. El código mantiene la confirmación de token_hash tras una acción explícita del usuario y el intercambio PKCE en servidor. Esto es una revisión estática: no se enviaron correos ni se validó una sesión real de usuario.
- Las siete conversaciones inline de revisión que permanecían abiertas se comprobaron frente al código/documentación de la rama y se marcaron resueltas: restricciones del SMTP predeterminado; patrones de redirect para dominio propio; preservación de metadatos ante fallos opcionales de Commons; recuperación de páginas consecutivas; compare-and-set del contador LibriVox; atribución Artist + Credit; y fallback de etiquetas de licencia desconocidas.
- La PR #56 continúa **abierta y sin fusionar**. El head sigue siendo `01928cb6fb104242752fd795afa0d1c91ee6a662`; GitHub la marca integrable. La ejecución #846 valida este head. Esta actualización del plan es documental.
- Siguen bloqueando el lanzamiento: conectar Netlify y conocer el hostname final; ajustar Site URL/Redirect URLs y `NEXT_PUBLIC_SITE_URL`; probar confirmación real con un correo del equipo; disponer de un método de correo apto para registro público; hacer pruebas E2E de dos cuentas, administración y reproducción en Android/escritorio; verificar derechos de cada contenido para Colombia; y probar el lease contra una base Supabase aislada y sus triggers.
- No se han ejecutado importaciones, escrituras Supabase, cambios de producción/DNS/secretos/SMTP/pagos ni despliegues manuales. No se generó ningún gasto.

## Hallazgo pendiente: filtros de pistas de audio — 3 de diciembre de 2026

- Se comparó la detección de medios en la ruta de detalle por ID con los filtros y contadores de la consulta general del catálogo.
- La ruta de detalle usa una comprobación sobre todas las entradas de `audio_tracks`; en cambio, los filtros PostgREST de `playback=internal`, `playback=external` y los contadores de resumen solo inspeccionan `audio_tracks[0].url`.
- Consecuencia: una ficha cuyo primer elemento no sea reproducible, pero que tenga una pista posterior válida, puede aparecer como no interna o quedar fuera del filtro interno aunque la ficha individual sí la considere reproducible. Los contadores también pueden diferir de la elegibilidad de la ficha individual.
- No se aplicó una corrección parcial mediante índices fijos: eso solo cubriría una cantidad arbitraria de pistas y seguiría fallando para arrays más largos. Tampoco se relajó el filtro a cualquier `audio_tracks` no nulo, porque podría clasificar URLs inválidas como reproducibles.
- Corrección completa pendiente: una consulta que evalúe de forma segura todas las pistas y mantenga conteos/paginación coherentes, idealmente mediante una función SQL/RPC revisada y probada en Supabase aislado. No crear ni aplicar migraciones en producción.
- La ruta de catálogo general no forma parte de los archivos modificados por PR #56; el hallazgo es una auditoría adicional y no está cubierto por CI #846.
- Estado verificado en la revisión más reciente: PR #56 sigue abierta y sin fusionar; la comparación con `main` confirma cero commits detrás. Se omite el número de commits por delante porque cambia con cada actualización documental. CI #846 valida un head de código anterior; no se afirma una ejecución #847.
- No se ejecutaron consultas de escritura, importaciones, migraciones, despliegues ni cambios de producción, Supabase, DNS o pagos.


## Hallazgo adicional: historial de esquema incompleto — 3 de diciembre de 2026

- Se revisó el archivo `supabase/schema.sql` y el conjunto completo de 33 archivos SQL bajo `supabase/migrations` de esta rama.
- Ninguna migración declara la creación de las columnas `audio_tracks`, `subtitle_tracks`, `audio_languages` y `has_latin_spanish`. Sin embargo, la API de catálogo las incluye en su `SELECT`, el panel las consulta/escribe y migraciones de derechos posteriores hacen referencia directa a `audio_tracks`.
- La primera referencia en políticas aparece en `20261128161225_require_explicit_commercial_rights_for_playback.sql`; otras migraciones posteriores también dependen de esa columna. Por tanto, una instalación nueva basada exclusivamente en los archivos versionados podría fallar al aplicar esa migración si las columnas no se crearon por otro medio.
- `supabase/schema.sql` es solo una línea base mínima de tablas y políticas; no sustituye las migraciones posteriores ni contiene esos campos.
- Esta comprobación es del repositorio, no del esquema alojado. La herramienta de Supabase denegó la lectura de metadatos por permisos; no se puede afirmar que la base actual carezca de las columnas. Tampoco se ejecutó SQL.
- Trabajo pendiente: preparar una migración aditiva situada antes de la primera migración que dependa de esos campos, verificar compatibilidad con los tipos reales y probar desde una base limpia/aislada. No modificar migraciones ya aplicadas en la base compartida ni aplicar DDL a Producción.
- El workflow `.github/workflows/ci.yml` ejecuta Node.js, instalación npm, build/TypeScript, ESLint y suites JavaScript; no inicia PostgreSQL ni aplica/valida las migraciones SQL. Por ello, la integridad de la cadena de migraciones no queda cubierta por CI #846.
- La corrección de filtros de audio debe cubrir cualquier pista del array, validar la URL según el mismo criterio que el reproductor y mantener consistentes los filtros interno/externo y sus contadores. La opción preferida debe respetar RLS; cualquier función SQL/RPC deberá ejecutarse como invocador salvo una justificación de seguridad revisada.
- No se hicieron importaciones, escrituras o migraciones en Supabase; no hubo cambios de datos, políticas, DNS, secretos, SMTP, pagos, despliegues ni gastos.

- La actualización de este registro solo modifica Markdown, ruta que CI excluye expresamente; no se espera una nueva ejecución de GitHub Actions para este commit documental. La última CI aprobada que se puede citar sigue siendo #846 para el head de código anterior.


## Validación de pistas de audio compartida — CI #852 — 3 de diciembre de 2026

- Se extrajeron `getSafeAudioTrackUrl()` y `hasSafeAudioTrack()` en `lib/safe-media-url.ts`. Ambas funciones tratan el contenido de `audio_tracks` como entrada no confiable y aceptan una ficha solo cuando alguna pista contiene una URL directa compatible con el reproductor: HTTPS, sin credenciales/puerto/fragmento, longitud acotada y extensión de audio presente en el path.
- La ruta de detalle por ID y el panel de administración ahora reutilizan esa validación. Se evita mantener dos implementaciones distintas de la regla que decide si una pista es reproducible.
- Se añadió una prueba con varias entradas inválidas al principio del array y una pista válida posterior, además de pruebas para arrays no válidos y URLs inseguras.
- **GitHub Actions NOIR VAULT CI #852 — SUCCESS** para el commit `aae41d5a3c37574c85121997a1fa538499e3957d`: instalación, build/TypeScript, ESLint y las 16 suites automatizadas pasaron.
- Esta mejora no corrige todavía el filtro general `playback=internal/external` ni todos los contadores de resumen de `app/api/catalog/route.ts`; siguen inspeccionando solo `audio_tracks[0].url`. No se presenta como cierre del hallazgo.
- Diseño técnico para la siguiente corrección: PostgREST admite filtros horizontales sobre campos calculados de una tabla mediante una función PostgreSQL que recibe el tipo compuesto de la fila. La función podría examinar todas las pistas sin devolver ni exponer su contenido en el catálogo. Antes de modificar el endpoint hay que crear y probar esa función en una migración versionada, verificar permisos/RLS y comprobar que los mismos filtros y contadores mantienen la semántica actual.
- El historial versionado sigue sin declarar la creación de `audio_tracks`, `subtitle_tracks`, `audio_languages` y `has_latin_spanish`. La lectura del esquema real y del historial remoto de migraciones de Supabase continúa denegada por permisos. No se ha añadido ni aplicado una migración porque no se puede validar que los tipos reales coincidan, ni probar el orden de migraciones en un proyecto aislado sin incurrir en costes.
- Estado: PR #56 abierta, sin fusionar; el commit de código `aae41d5` tiene CI #852 aprobada. Esta anotación documental posterior no altera el código validado. No se ejecutaron consultas de escritura, migraciones, importaciones, despliegues, cambios de DNS/secretos/SMTP/pagos ni gastos.


## Corrección de filtros globales y prueba PostgreSQL — CI #861 — 3 de diciembre de 2026

- Se añadió `supabase/migrations/20261128161224_add_audio_track_columns_and_playable_filter.sql`, ordenada inmediatamente antes de la primera migración versionada que referencia `audio_tracks` (`20261128161225`). Añade, si faltan, `audio_tracks jsonb`, `subtitle_tracks jsonb`, `audio_languages text[]` y `has_latin_spanish boolean`, con valores predeterminados vacíos/false. Un bloque de validación hace fallar la migración cuando una columna preexistente tiene un tipo incompatible, en lugar de ignorar silenciosamente el contrato.
- La misma migración crea `public.has_playable_audio_track(public.movies)` como campo calculado PostgREST. Recibe el registro completo sin parámetro nombrado, devuelve solo un booleano, recorre todas las pistas del array y acepta únicamente URLs HTTPS con host DNS, ruta terminada en una extensión de audio compatible, sin credenciales, puerto, fragmento, espacios ni longitud excesiva. Es `SECURITY INVOKER`; no usa `SECURITY DEFINER` ni hace consultas que eviten RLS. Se concede EXECUTE a `anon` y `authenticated` para poder filtrar filas visibles por sus permisos.
- `app/api/catalog/route.ts` ya usa ese campo en los filtros de reproducción interna y externa y en los contadores de medios integrados/embeds/enlaces externos. Se eliminaron las doce comprobaciones limitadas a `audio_tracks[0].url`. La ruta de detalle y el panel de administración mantienen el validador TypeScript compartido añadido antes.
- Se creó `scripts/test-catalog-audio-filter.sh` y se añadió PostgreSQL 17 como servicio temporal del workflow. El paso crea una tabla desechable, ejecuta la migración real y verifica filas con múltiples pistas, primera inválida/segunda válida, query strings, URLs HTTP, credenciales, puertos, fragmentos, rutas ambiguas, arrays vacíos, defaults y un valor compuesto con pista nula. No se conecta a Supabase.
- **GitHub Actions NOIR VAULT CI #861 — SUCCESS** para el commit `389b676298b41463e2b9081edc2637b131d556f2`: build/TypeScript, prueba de migración y filtro en PostgreSQL 17, ESLint y las 16 suites JavaScript completaron correctamente.
- Documentación técnica consultada: PostgREST admite campos calculados como funciones de un único argumento de tipo compuesto, permite filtrar horizontalmente por ellos y recomienda dejar el argumento sin nombre para que no se exponga como un endpoint RPC separado. Referencia: https://docs.postgrest.org/en/v16/references/api/computed_fields.html
- **Bloqueo antes de cualquier aplicación remota:** la migración tiene una versión anterior a `20261128161225`, porque debe crear las columnas antes de que esa política las consulte en instalaciones limpias. La conexión actual no permite leer el historial de migraciones de Supabase. Antes de aplicar, hay que obtener el historial remoto y comprobar si esa versión antigua falta y si la plataforma permite incorporarla sin reparación/reordenamiento. No aplicar a Producción a ciegas. Si el historial remoto ya pasó esa versión, preparar una estrategia de reconciliación explícita antes de cualquier despliegue.
- El patrón de host de la función es deliberadamente conservador (nombres DNS) y puede excluir algún formato que el parser WHATWG de JavaScript admita, como ciertos hosts IP o Unicode sin convertir. Es una limitación de elegibilidad/contadores, no una autorización de derechos. Cualquier ampliación requiere tests paralelos en JavaScript y PostgreSQL.
- Estado al cierre de esta revisión: PR #56 abierta y sin fusionar; GitHub la marca integrable y la rama está 0 commits detrás de `main`. CI #861 valida el código y la migración en Postgres temporal. No se aplicó esta migración en Supabase, no se desplegó, no se ejecutaron importaciones ni se tocaron datos, políticas, DNS, secretos, SMTP o pagos. Sin gastos.

## Integración HTTP del filtro de audio calculado — CI #864 — 3 de diciembre de 2026

- Se añadió `scripts/test-postgrest-catalog-audio-filter.sh` y el comando `npm run test:postgrest-catalog-audio-filter`.
- La prueba arranca PostgREST `postgrest/postgrest:v16.6` como contenedor temporal en la misma runner de CI y se conecta exclusivamente al PostgreSQL 17 desechable. No usa la URL, credenciales ni datos de Supabase.
- Comprueba por HTTP que el campo calculado se puede filtrar aunque no forme parte del `select`; valida resultados para `has_playable_audio_track=eq.true`, `eq.false` y una expresión `or=(has_playable_audio_track.eq.true,id.eq.2)`.
- La prueba confirma el contrato HTTP de PostgREST para la versión fijada en CI; no prueba todavía la versión ni el comportamiento del proyecto Supabase remoto. Esa validación seguirá pendiente hasta que se pueda desplegar de forma controlada en un entorno aislado y comprobar el historial real de migraciones.
- **GitHub Actions NOIR VAULT CI #864 — SUCCESS** para el commit `c18ed46941a598838c4200837c44642d9692db6d`: instalación, build/TypeScript, migración y filtro SQL en PostgreSQL 17, integración HTTP de PostgREST, ESLint y todas las pruebas automatizadas finalizaron correctamente.
- Se mantienen los bloqueos anteriores: no se conoce el historial remoto de migraciones; la migración `20261128161224` debe conciliarse antes de cualquier aplicación. No se aplicó nada a Supabase. No se desplegó ni se fusionó el PR. No hubo cambios en DNS, secretos, SMTP, pagos ni gasto.

## Compatibilidad de migraciones iniciales — CI #869 — 3 de diciembre de 2026

La revisión del orden lexicográfico encontró que la migración histórica `002_subscriptions.sql` crea `public.subscriptions` antes de la migración inicial con timestamp. Se corrigió la migración inicial para tolerar esa tabla preexistente y retirar la política de lectura antigua antes de establecer la política canónica.

También se detectó que `20261124012629_create_subscriptions_table.sql` usaba `CREATE TABLE IF NOT EXISTS` con una columna `updated_at` nueva; esa instrucción no añade columnas cuando la tabla ya existe. Ahora la migración reconcilia explícitamente la columna mediante `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.

La prueba `scripts/test-initial-migration-order.sh` ejecuta en una base PostgreSQL temporal el orden real de las seis primeras migraciones relacionadas con la estructura/catálogo/suscripciones. Verifica las ocho columnas esperadas de suscripciones, `updated_at NOT NULL DEFAULT now()`, RLS habilitado, política canónica, retirada del índice sustituido y presencia del índice de progreso.

**GitHub Actions NOIR VAULT CI #869 — SUCCESS** para el head `c1f658469fd199b0ae24462bcbf4990441738fd2`: build/TypeScript, prueba ampliada de migraciones, prueba SQL del filtro de audio, integración HTTP PostgREST, ESLint y todas las suites automatizadas pasaron. La base fue temporal de CI; no se conectó al proyecto Supabase.

**Pendiente remoto:** el acceso de lectura al historial de migraciones de Supabase continúa denegado por permisos. Por tanto, aún no se sabe si el proyecto remoto ya aplicó alguna de estas versiones o si requiere reconciliación del ledger. No aplicar migraciones remotas ni ejecutar un push de esquema hasta confirmar ese historial. No hubo despliegue, fusión, escrituras de producción, cambios de DNS/secrets/SMTP/pagos ni gastos.

## Cadena SQL completa y tabla de checkpoints faltante — CI #872 — 3 de diciembre de 2026

La auditoría encontró que el repositorio concedía permisos y definía políticas para `public.catalog_import_state` en `20261125021940_secure_catalog_import_admin_policies.sql`, pero no contenía la migración de creación de la tabla. En la primera corrección se propuso `20261125021939_create_catalog_import_state.sql`; esa variante quedó supersedida por la estrategia forward-only documentada más abajo, para evitar una migración nueva fechada antes de una versión ya existente.

La tabla crea un checkpoint por proveedor (`source` PK, `next_offset`, `completed`, `total_imported`, `updated_at` nullable para representar ausencia de lease), activa RLS, retira permisos de `anon` y roles de navegador, y concede a `service_role` solo SELECT/INSERT/UPDATE/DELETE. La migración inmediatamente posterior conserva la lectura/actualización administrativa mediante sus grants y políticas RLS existentes.

Se amplió `scripts/test-initial-migration-order.sh` para ejecutar **todos** los archivos `*.sql` de `supabase/migrations` en orden lexicográfico, en una base temporal PostgreSQL 17. Las comprobaciones finales abarcan:
- Las 15 columnas de suscripciones, incluidos los campos Mercado Pago y cancelación; `updated_at` con NOT NULL/default; RLS y política propia.
- La tabla de checkpoints, sus cinco columnas, RLS y las dos políticas admin; acceso denegado a `anon`, permisos de SELECT/UPDATE para `authenticated` y privilegios server-only para `service_role`.
- Checkout attempts/attempt_id y RLS; biblioteca de usuario y RLS.
- Campos de audio y función calculada; política final de derechos comerciales; índices y privilegios limitados del webhook sobre `profiles.id`.

**GitHub Actions NOIR VAULT CI #872 — SUCCESS** para `5b3d98668768afa9ff603440308103b91853d23d`: la cadena SQL completa se ejecutó sin errores, y pasaron build/TypeScript, pruebas de PostgreSQL y PostgREST, ESLint y las demás suites automatizadas. Se usó solo PostgreSQL desechable de CI; no se conectó a Supabase.

**Bloqueo remoto intacto en esa iteración:** el historial real de migraciones de Supabase no se podía leer. Esa migración fechada fue retirada y sustituida posteriormente por el marcador compatible y la reparación forward-only descritos abajo. No se aplicó nada a Supabase ni se desplegó.

## Reordenamiento seguro de migraciones — validado en CI #878 — 3 de diciembre de 2026

Se corrigió la estrategia anterior para no depender de una migración nueva fechada antes de una versión ya existente:
- `20261125021939_create_catalog_import_state.sql` queda como marcador sin cambios (`SELECT 1`) para conservar compatibilidad si algún entorno hubiera registrado esa versión.
- La creación inicial de `catalog_import_state`, RLS y las políticas administrativas quedan integradas en `20261125021940_secure_catalog_import_admin_policies.sql`, antes de sus grants/policies.
- Se añade `20261203160000_reconcile_catalog_import_state.sql` como migración hacia adelante. Usa `CREATE TABLE IF NOT EXISTS`, completa columnas ausentes con defaults, valida tipos/datos existentes, no borra checkpoints, restablece RLS/grants/policies y rechaza con error claro los estados incompatibles. Se ejecutará al final de la cadena normal.
- La prueba completa ahora incluye dos escenarios extra: tabla ausente (la reparación la crea) y tabla antigua/incompleta con un cursor existente (la reparación conserva offset, total y timestamp). Ejecuta la reparación dos veces para comprobar idempotencia.

Esta estrategia aborda ambos escenarios sin reescribir el ledger remoto: instalación nueva (la tabla se crea antes de la política) y proyecto existente donde la versión antigua pudo estar registrada (se usa la nueva versión posterior). Aún debe leerse el ledger remoto para confirmar qué archivos ya figuran aplicados. No ejecutar ningún cambio remoto ni despliegue hasta esa comprobación.

**Sin cambios remotos:** no se aplicaron migraciones, no se escribieron datos, no se tocó Producción, DNS, secretos, SMTP ni pagos. Gasto: $0.

### Resultado de la reconciliación forward-only — CI #878 SUCCESS — 3 de diciembre de 2026

La corrección de orden y su migración futura pasaron GitHub Actions **NOIR VAULT CI #878** para el árbol `c4019a8775fab6d9f12ad4fa58363f9d442c97cc`.

- Se aplicaron todas las migraciones versionadas en orden lexicográfico sobre PostgreSQL 17 temporal.
- Se comprobó la ruta de instalación inicial donde `20261125021940` crea la tabla antes de sus políticas.
- Se eliminó y reconstruyó la tabla con `20261203160000` para simular una base donde la migración antigua ya figura aplicada pero falta el objeto.
- Se probó una tabla parcial preexistente con `source` y checkpoints: la migración futura la completó, preservó el offset `42`, el total `7` y el timestamp original, y se ejecutó dos veces sin fallar.
- Pasaron build/TypeScript, SQL de audio, HTTP PostgREST, ESLint y todas las suites automatizadas.

La migración `20261125021939` quedó como marcador inocuo para compatibilidad de historial. La reparación activa es `20261203160000`, ordenada después de las migraciones existentes.

**Pendiente externo:** el ledger real de Supabase sigue bloqueado por permisos de lectura. La cadena y los escenarios de reconciliación están probados en PostgreSQL temporal, pero no confirman qué versiones figuran en el proyecto remoto. No se aplicó la reparación a Supabase, no se ejecutó `db push` ni `migration repair`, no se desplegó ni fusionó y no hubo gasto.

## Diagnóstico real del proyecto Supabase y correcciones exactas — 3 de diciembre de 2026

Se corrigió el identificador de proyecto utilizado por la conexión: el ref verificado en Supabase es `ptnmewclkvgbzfrlvdow` (la referencia previa contenía caracteres intercambiados). El proyecto está `ACTIVE_HEALTHY`, en `us-west-2`, PostgreSQL `17.12.0.000`.

Las consultas de solo lectura confirman:
- El ledger remoto registra `20261125021940` y `20261128161225`, pero **no** `20261128161224`. La última migración del historial es `20261201213157`.
- Las cuatro columnas de audio existen con sus tipos correctos, pero `public.has_playable_audio_track(public.movies)` no existe. Por eso el filtro del catálogo que depende de ese campo calculado todavía no está disponible en el remoto.
- `public.catalog_import_state` existe, tiene RLS activado, PK por `source`, dos registros y las dos políticas de administrador. Sus `next_offset` y `total_imported` son `integer/int4`, no `bigint/int8`; sus datos actuales se preservan y los tipos se ampliarán de forma lossless.
- `anon` no tiene permisos en la tabla; `authenticated` tiene SELECT/UPDATE limitado por RLS; el `service_role` remoto aún tiene privilegios heredados `TRUNCATE`, `REFERENCES` y `TRIGGER`, además de los permisos del importador.

Se prepararon dos migraciones forward-only posteriores al historial remoto:
1. `20261203160000_reconcile_catalog_import_state.sql`: completa/valida la tabla sin borrar filas, convierte los dos contadores de int4 a bigint, conserva el PK/checks y los checkpoints, restablece las políticas y quita privilegios sobrantes de `service_role`.
2. `20261203161000_reconcile_audio_playable_computed_field.sql`: verifica o completa las columnas de audio existentes y crea la función calculada que falta, con `SECURITY INVOKER`, permisos para roles API y recarga del schema PostgREST.

Las migraciones omitidas `20261128161224` y el marcador de compatibilidad `20261125021939` no se van a forzar por detrás de la historia remota. Las nuevas migraciones incorporan su resultado funcional en versiones posteriores y el ledger se reconciliará únicamente después de verificar la aplicación controlada.

**Estado de cambios remotos:** hasta este punto solo se ejecutaron consultas SELECT/introspección; no se aplicó ninguna migración, no se actualizaron filas ni permisos. Los dos checkpoints del importador se mantienen intactos. La cadena local y las pruebas de recuperación están en CI; todavía no se ha desplegado el PR.

## Estado real de Supabase y avisos de seguridad — lectura del 3 de diciembre de 2026

Proyecto verificado: `ptnmewclkvgbzfrlvdow`, `ACTIVE_HEALTHY`, PostgreSQL `17.12.0.000`. Se consultaron el ledger, el esquema, las políticas, privilegios y el informe de seguridad usando operaciones de lectura.

- Ledger remoto: `20261125021940` y `20261128161225` constan aplicadas; `20261128161224` no consta, aunque las cuatro columnas de audio ya existen. `public.has_playable_audio_track(public.movies)` no existe. La migración nueva `20261203161000` restaura la función sin ejecutar primero una versión histórica ausente.
- `catalog_import_state`: dos filas reales, PK `source`, RLS activado y políticas admin. Los campos `next_offset` y `total_imported` están en `integer/int4`; la nueva reparación los convierte a `bigint` con cast explícito y conserva los valores. También revoca los privilegios heredados `TRUNCATE`, `REFERENCES` y `TRIGGER` del rol `service_role`, manteniendo SELECT/INSERT/UPDATE/DELETE. Se conserva el acceso de administrador limitado por RLS.
- Informe de seguridad Supabase: aviso `auth_leaked_password_protection` — protección de contraseñas filtradas desactivada. Se deja pendiente porque cambiar configuración de Auth requiere autorización explícita.
- Informe de rendimiento: cuatro índices aparecen como no usados (`movies_audio_languages_idx`, `movies_catalog_genre_idx`, `movies_catalog_language_idx`, `user_library_movie_id_idx`). No se eliminan: el sitio nuevo aún no tiene carga real suficiente y no hay evidencia para considerar seguros esos borrados.

La consulta del ledger confirmó la ruta de migraciones forward-only. **No se ejecutó ninguna escritura en el proyecto remoto**; no se aplicaron migraciones ni se modificó Auth/RLS/datos. Los dos checkpoints se mantienen intactos.

## Catálogo real y preparación de reproducción — lectura del 3 de diciembre de 2026

La lectura agregada del proyecto remoto encontró **385 fichas**:
- Películas: 151
- Cortos: 136
- Documentales: 49
- Anime: 23
- Series: 13
- Podcasts: 6
- Audiolibros: 3
- Manga: 2
- Conciertos: 2

Hay 381 fichas publicadas y 254 marcadas como disponibles. Se detectaron 185 con `video_url`, 184 con `fallback_video_url`, 20 con embed externo y 63 marcadas como enlace externo únicamente. No hay ninguna con `audio_url` ni con `audio_tracks`; por tanto, la reproducción directa de audio no está configurada todavía. No hay fichas marcadas `requires_premium=true`.

De las fichas disponibles con algún medio, 175 satisfacen la expresión estructurada de evidencia comercial usada por las políticas actuales (bandera de permiso, fundamento, base de licencia y URL HTTPS de evidencia). Esto **no constituye una auditoría jurídica** de los documentos fuente, del titular, de la traducción, de la grabación ni de los derechos territoriales en Colombia. No habilitar reproducción de ninguna obra por ese recuento agregado solamente.

La función calculada ausente es una de las causas de que el filtro API no pueda evaluar correctamente pistas de audio. La migración `20261203161000` la restaura; los medios de vídeo existentes y sus derechos siguen sujetos a validación individual.


## Método final de reconciliación del historial — CLI v3

Se confirma en la documentación vigente que `supabase db push --include-all` aplica las migraciones locales que falten en el historial remoto, incluyendo versiones anteriores a la última registrada. Por eso, en vez de insertar filas manualmente en `supabase_migrations.schema_migrations` o usar `migration repair`, el procedimiento propuesto es:
1. `supabase migration list --remote=ptnmewclkvgbzfrlvdow`
2. `supabase db push --dry-run --include-all --remote=ptnmewclkvgbzfrlvdow`
3. Revisar que el plan contenga exactamente las cuatro migraciones pendientes conocidas: `20261125021939` (no-op), `20261128161224` (función audio), `20261203160000` (reconciliación de checkpoints) y `20261203161000` (reconciliación del campo calculado).
4. Solo tras autorización expresa y plan exacto, ejecutar `supabase db push --include-all --remote=ptnmewclkvgbzfrlvdow`.
5. Volver a listar el ledger y verificar por consultas de solo lectura los dos checkpoints, tipos bigint, privilegios mínimos y función PostgREST.

La CLI v3 requiere `--remote=<project-ref>` para operaciones alojadas; sin esa bandera, comandos de base de datos se dirigen a local. El push remoto solicita confirmación y el predeterminado es No. No usar `db reset` ni modificar a mano el ledger.


## Verificación remota renovada y limpieza SQL — 3 de diciembre de 2026

La conexión de lectura de Supabase volvió a estar disponible. Se verificó el proyecto ptnmewclkvgbzfrlvdow (ACTIVE_HEALTHY, PostgreSQL 17.12) y se leyó directamente el ledger remoto. Las migraciones registradas terminan en 20261201213157; las versiones locales aún no registradas son exactamente:

- 20261125021939 — marcador no-op de compatibilidad.
- 20261128161224 — función de filtro de audio; las columnas de audio ya existen remotamente.
- 20261203160000 — reparación forward-only de checkpoints.
- 20261203161000 — reconciliación del campo calculado de audio.

Una consulta SELECT adicional confirmó dos filas de checkpoint que deben preservarse: LibriVox next_offset=0, total_imported=0; Wikidata next_offset=200, total_imported=124. Ambos contadores siguen como integer/int4; la función public.has_playable_audio_track(public.movies) no existe. anon no tiene SELECT; authenticated conserva SELECT/UPDATE sujetos a RLS. Se detectaron privilegios heredados TRUNCATE, REFERENCES y TRIGGER en service_role, que la migración forward-only revoca conservando SELECT/INSERT/UPDATE/DELETE.

Se limpió un bloque duplicado de conversión int4→bigint en 20261203160000_reconcile_catalog_import_state.sql; queda una sola conversión condicional por columna. Commit de limpieza: 91a46eeebb5151c647bc59a0577dee07c4c123cc. CI #893 SUCCESS corresponde al commit anterior 9a507889d4d435708fed117853587c6fa07a7ae8; todavía no se ha observado una ejecución CI para el commit de limpieza, por lo que no se atribuye a este último la aprobación de CI.

El único siguiente paso que modificaría el proyecto Supabase sería aplicar las cuatro migraciones pendientes mediante supabase db push --dry-run --include-all y luego supabase db push --include-all. Aunque el ledger y los datos ahora están confirmados, ese paso escribe esquema, tipos y privilegios en el proyecto alojado. No se ejecuta sin autorización expresa del usuario. No usar SQL manual ni alterar el ledger. Después del push se deben volver a comprobar los dos checkpoints, los tipos bigint, los permisos mínimos y el campo calculado.

El aviso de seguridad auth_leaked_password_protection permanece activo; no se cambió la configuración de Auth. No se ejecutaron migraciones, escrituras, despliegues, fusiones ni cambios de DNS, secretos, SMTP o pagos. Gasto: $0.


## Validación del lease del importador — 3 de diciembre de 2026

La introspección SELECT del proyecto Supabase confirmó que `public.catalog_import_state` no tiene triggers de usuario. Esto importa porque el backend usa `updated_at` como lease temporal: escribe una fecha futura para reservar el lote y la libera al finalizar. Un trigger que reescribiera ese campo podría neutralizar el bloqueo. La consulta remota devolvió cero triggers de usuario.

Se añadió una aserción al script `scripts/test-initial-migration-order.sh` para que las migraciones futuras no introduzcan triggers en `catalog_import_state` sin hacer fallar la CI. Commit: `75219942f3f65e3a5f371c305565f87990f0d1cf`. La última CI aprobada, #893, es anterior a esta nueva aserción; no se ha observado una ejecución para este commit, así que su resultado está pendiente.

### Precisión sobre Supabase CLI v3 y autorización

La documentación vigente de CLI v3 indica que las órdenes contra proyectos alojados requieren `--remote=<project-ref>`. En ejecuciones de agentes, CLI no muestra un diálogo interactivo: exige autorización explícita para la mutación y puede devolver `HostedMutationConsentRequiredError` hasta recibirla. `--dry-run` sirve para ver el plan sin aplicar cambios; `--yes` no se debe añadir para un push real hasta tener consentimiento explícito. Referencias oficiales: https://supabase.com/docs/guides/local-development/cli/migrating-to-v3 y https://supabase.com/docs/reference/cli/supabase-db-push.

No se aplicó ninguna migración, no se cambió Auth ni se alteró la configuración remota. Gasto: $0.


### CI #897 — lease del importador y cadena de migraciones — SUCCESS

La ejecución GitHub Actions NOIR VAULT CI #897 terminó correctamente para el head `10804f37aa1975c9eaca95faad13af7a50b8105d`. Incluyó la nueva aserción de ausencia de triggers en `catalog_import_state`, junto con build/TypeScript, ejecución de todas las migraciones en PostgreSQL 17 temporal, prueba SQL del filtro de audio, integración HTTP PostgREST, ESLint y todas las suites automatizadas. La prueba se ejecutó en la base efímera de CI y no accedió al Supabase alojado.

La PR permanece abierta y sin fusionar; no se ha aplicado ninguna migración al proyecto remoto ni se ha desplegado la aplicación.


## Hallazgo de seguridad Auth y limitación del plan Free — 3 de diciembre de 2026

Se volvió a consultar el informe de Supabase: continúa el aviso `auth_leaked_password_protection` y cuatro índices figuran como no usados. La organización del proyecto fue verificada como **Free**. La documentación oficial de Supabase aclara que la protección de contraseñas filtradas mediante HaveIBeenPwned está disponible en Pro y superiores. Por tanto, el aviso no se puede eliminar bajo el plan actual sin actualizar el plan; NOIR VAULT conserva el presupuesto de $0 y no se solicita ni ejecuta una actualización. La limitación queda registrada en `docs/SUPABASE_EMAIL_CONFIRMATION_SETUP.md`.

No se eliminan los cuatro índices no usados: aún no hay suficiente carga real de producción para concluir que sean prescindibles. Tampoco se cambian ajustes de Auth. Se recomienda mantener contraseñas robustas y llevar esta limitación al checklist de seguridad previo al lanzamiento.

La documentación del proyecto se actualizó después de CI #897; el commit nuevo es únicamente documental, por lo que el código validado no cambió. No hubo escrituras en Supabase, cambios de plan, despliegue, fusión, DNS, SMTP, secretos ni pagos. Gasto: $0.


## Auditoría de disponibilidad real del catálogo — lectura Supabase — 3 de diciembre de 2026

Se volvió a consultar la tabla `public.movies` en modo solo lectura. Resultado actual:

- **385 fichas** en total; 381 publicadas.
- **151 películas**, de las cuales 23 tienen `status='available'`, pero solo **4** tienen un `video_url` o `fallback_video_url`.
- 136 cortometrajes; 124 tienen URL de vídeo.
- 49 documentales; 45 tienen URL de vídeo.
- 13 series; 11 tienen URL de vídeo.
- 23 fichas de anime, 6 podcasts, 3 audiolibros, 2 conciertos y 2 mangas.
- **0** filas tienen `audio_url` y **0** tienen `audio_tracks` no vacías.
- Solo **1** fila tiene una pista estructurada en `subtitle_tracks`.
- 215 fichas tienen póster.
- 47 fichas tienen el indicador `has_latin_spanish`: 23 anime, 14 películas, 8 documentales y 2 cortos. Las 23 de anime y las 14 películas solo tienen fuente/lector externo y no tienen archivo de vídeo/audio interno; las otras 10 sí tienen vídeo. El indicador puede describir una pista disponible en el proveedor externo, pero no prueba reproducción dentro de NOIR VAULT.
- 164 fichas cumplen la consulta de metadatos estructurados que exige simultáneamente permiso comercial marcado, base de reutilización, URL de licencia, página de origen y fecha de revisión. Ese resultado es únicamente una comprobación de campos; **no certifica derechos territoriales, titularidad, traducción, música, doblaje, subtítulos ni permiso de streaming para Colombia**.
- Se observaron dos podcasts con el indicador de metadata `direct_playback_enabled=true` a pesar de tener `playback_mode='external_link_only'`; la aplicación no los considera medios internos porque no tienen `audio_url` ni `audio_tracks`. Deben reconciliarse los marcadores cuando se autorice una limpieza de datos.

Conclusión: la cifra `status='available'` representa una ficha que puede abrir su fuente oficial, no necesariamente un archivo reproducible dentro del player. El catálogo está muy cargado hacia cortos; no alcanza aún el objetivo de largometrajes ni ofrece reproducción de audio interna o subtítulos suficientes. No se modificaron filas. Antes de activar un título para streaming deben validarse individualmente licencia, evidencia, archivo, códec, disponibilidad, audio, subtítulos y derechos en Colombia.


## Endurecimiento de pistas de subtítulos y enlaces salientes — CI #908 — 3 de diciembre de 2026

- Se añadió lib/safe-subtitle-track.ts: solo permite rutas de adaptadores same-origin con el patrón /api/subtitles/<slug>; descarta URLs remotas directas, protocol-relative, traversal, query/fragment, duplicados, valores malformados y metadatos de etiqueta/idioma excesivos.
- app/page.tsx normaliza subtitle_tracks antes de crear elementos HTML <track>; las dos fichas actuales con subtítulos utilizan las rutas internas Dominion y Sintel, por lo que permanecen compatibles.
- Se añadió lib/safe-external-page-url.ts para enlaces de lectura, licencia, descarga de subtítulos y fuente: exige HTTPS y rechaza credenciales, puertos, controles y valores sobredimensionados.
- Se añadieron suites unitarias para ambos validadores y pasos propios en .github/workflows/ci.yml.

**CI #908 SUCCESS**, run 47179893056, commit validado e431f911bb23cf9ef1fe839d59a0ef3a0b48b86d. Pasaron build/TypeScript, migraciones en PostgreSQL 17 temporal, filtros SQL y HTTP PostgREST, ESLint, la prueba de pistas same-origin, la prueba de enlaces externos y todas las suites restantes.

Los nuevos validadores están limitados deliberadamente a las rutas internas existentes. Para añadir otro proveedor de subtítulos, primero debe crearse un adaptador de servidor revisado; no se permiten URLs de subtítulos arbitrarias desde la base de datos.

La CI usa exclusivamente PostgreSQL efímero y no realiza consultas ni escrituras en la base alojada. El commit no despliega ni fusiona la rama. No se cambió Supabase, Auth, pagos, DNS, SMTP o secretos. Gasto: $0.


## Bloqueo explícito del despliegue web hasta aplicar migraciones remotas — lectura 3 de diciembre de 2026

Una consulta SQL de solo lectura confirma de nuevo en el proyecto remoto:
- `public.has_playable_audio_track(public.movies)` todavía no existe.
- `public.catalog_import_state` sí existe.
- El ledger remoto contiene 32 migraciones y termina en `20261201213157`.
- Los checkpoints permanecen en LibriVox `next_offset=0,total_imported=0` y Wikidata `next_offset=200`.

El endpoint `app/api/catalog/route.ts` filtra los medios internos y calcula contadores mediante el campo calculado `has_playable_audio_track`. Hasta que la migración que crea esa función y las otras tres migraciones pendientes se apliquen correctamente, publicar este código contra el Supabase remoto actual puede hacer que las consultas del catálogo fallen y devuelvan HTTP 500. Por tanto, la secuencia segura es: revisar el dry-run de las cuatro migraciones; obtener autorización; aplicar primero las migraciones; verificar función, permisos y checkpoints; solo después publicar el código web.

**No se intentó el despliegue ni se ejecutó ningún cambio remoto.** El PR continúa abierto y sin fusionar.

## Normalización adicional del metadata de audio — rama de trabajo — 3 de diciembre de 2026

Se endureció `lib/safe-media-url.ts` para que las pistas y los idiomas del catálogo no se confíen como arrays de texto sin validar:

- Las pistas de audio deben tener URL HTTPS con extensión de audio permitida; se descartan objetos malformados y URLs duplicadas.
- Las etiquetas se limitan a 120 caracteres y los códigos de idioma pasan una validación sintáctica, con `und` como alternativa segura.
- La lista se limita a 12 pistas; los idiomas, a 24. El campo `verified` solo se conserva cuando es exactamente `true`.
- `app/page.tsx` usa estas funciones para construir las opciones del reproductor y las insignias de idioma, en lugar de hacer un cast directo de datos no confiables.
- Las nuevas comprobaciones se integran en la suite existente `test:safe-media-url`, que ya forma parte del flujo CI.

**Prueba local reproducida en Node 22.16.0: 11/11 casos aprobados.** La comprobación aislada de tipos de `lib/safe-media-url.ts` con TypeScript también terminó sin errores. Esto no equivale a ejecutar el build completo ni a validar CI.

A fecha de esta actualización, GitHub no muestra una ejecución CI ni checks asociados al head nuevo `b89d9aa951ef3425336c6b7a1ab927fdf5995118`. CI #908 sigue siendo la validación previa del código anterior `e431f911bb23cf9ef1fe839d59a0ef3a0b48b86d`, y no se atribuye a estos cambios posteriores.

No se modificó Supabase, no se importaron fichas, no se cambió Auth, Stripe, DNS o SMTP, y no se fusionó ni publicó la rama. Gasto: $0.

## Reconciliación de checkpoints aplicada al proyecto Supabase — 4 de diciembre de 2026 UTC

Se identificó el proyecto activo correcto, referencia `ptnmewclkvgbzfrlvdow` (el ID que se había usado en una consulta anterior tenía dos letras intercambiadas). Mediante el mecanismo de migraciones de Supabase se aplicó `reconcile_catalog_import_state`, registrada remotamente como versión `20261204022814`. Se añadió el archivo con esa misma versión a este repositorio para mantener alineado el historial versionado.

Verificación de solo lectura posterior:
- Se conservaron las dos filas existentes: LibriVox `next_offset=0,total_imported=0,completed=false`; Wikidata `next_offset=200,total_imported=124,completed=true`.
- `next_offset` y `total_imported` quedaron convertidos a `bigint`.
- `updated_at` permite ahora NULL para liberar el lease de importación.
- RLS sigue habilitado; existen las dos políticas administrativas.
- `anon` no tiene SELECT; `authenticated` conserva SELECT/UPDATE sujetos a RLS; `service_role` no tiene TRUNCATE.
- No se insertaron, borraron ni reiniciaron checkpoints ni fichas.

La aplicación de la segunda reparación `reconcile_audio_playable_computed_field` fue rechazada por el conector con un error de permisos. Se comprobó después que `public.has_playable_audio_track(public.movies)` sigue ausente. Por tanto, la API del catálogo continúa bloqueada para despliegue hasta instalar y verificar esa función. No se intentó sustituir el mecanismo de migraciones con DDL SQL directo.

La CI #919 validó el código previo a la nueva migración de historial. Se requiere una ejecución CI posterior para comprobar el nuevo archivo versionado. No hubo despliegue, fusión, cambios de Auth, pagos, DNS o SMTP. Gasto: $0.

## Reparación de la función de audio aplicada en Supabase — 4 de diciembre de 2026 UTC

Se aplicó mediante el mecanismo versionado de Supabase la migración `reconcile_audio_playable_computed_field`, registrada en el proyecto correcto `ptnmewlckvgbzfrlvdow` como versión **`20261204023509`**. Se añadió a GitHub el archivo espejo con ese timestamp exacto: `supabase/migrations/20261204023509_reconcile_audio_playable_computed_field.sql`.

Verificación SQL de solo lectura posterior:
- `public.has_playable_audio_track(public.movies)` existe.
- Los roles `anon`, `authenticated` y `service_role` tienen permiso `EXECUTE`.
- La función es `SECURITY INVOKER`, no `SECURITY DEFINER`.
- Las dos políticas restrictivas de derechos comerciales siguen presentes.
- La tabla mantiene sus **385 fichas** y 0 filas con pistas de audio no vacías; no se importó ni alteró contenido.
- Los checkpoints siguen intactos: LibriVox `offset=0,total=0,completed=false`; Wikidata `offset=200,total=124,completed=true`.

El preflight de GitHub Actions se retiró porque este repositorio no tiene configurado uno o ambos secretos requeridos (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`). Ninguna ejecución de ese workflow llegó a enlazar con la base ni a realizar escrituras; las dos migraciones se aplicaron directamente mediante el canal oficial de migraciones de Supabase. No se expusieron credenciales.

**Estado técnico actualizado:** el bloqueo de esquema que podía provocar HTTP 500 en `/api/catalog` está resuelto en Supabase. Aún es necesario completar CI con el archivo espejo más reciente antes de desplegar el código web. Esto no certifica derechos de catálogo, ni verifica registro/correo o reproducción real en dispositivos. No hubo despliegue ni fusión. Gasto: $0.

## Estado de CI y prueba de staging después de las migraciones — 4 de diciembre de 2026 UTC

- GitHub Actions **NOIR VAULT CI** terminó con `SUCCESS` sobre el head `e4e1136cad4b48517b0f8963015033b377fe481a`, que incluye los dos archivos espejo de migraciones remotas. Las pruebas cubren build/TypeScript, PostgreSQL 17, PostgREST HTTP, ESLint y las suites de seguridad/importación.
- Se inició un despliegue de prueba para el mismo commit con destino Vercel `staging`. Vercel lo canceló porque el proyecto ejecuta la orden Ignored Build Step `exit 0`. No se modificó esa configuración, los aliases ni el destino de producción para no eliminar una protección global ni activar compilaciones repetidas.
- El plan Vercel del equipo es Hobby. No se contrataron servicios ni se incurrió en cargos.
- El preflight de migraciones en GitHub Actions se retiró tras comprobar que faltan uno o ambos secretos de Actions requeridos; no llegó a enlazarse con Supabase. Las dos migraciones ya estaban aplicadas mediante el mecanismo oficial de Supabase y sus archivos espejo están versionados.
- Aún falta una vista de staging compilada, verificación E2E del callback de correo y reproducción en Android/escritorio, SMTP apto para registros públicos, dominio final y auditoría jurídica individual del contenido. NOIR VAULT no se declara lista para lanzamiento público.


## Snapshot anterior a la integración de PR #56 — 2026-12-04 (histórico)

### Código y despliegues
- PR #56 (rama `test/harden-librivox-response`) es la rama de integración prioritaria. Sus siete hilos de revisión están resueltos. El último commit de código probado es `8c8960707e4c220ffeee91bc932a8a43ac5424af`; CI `47359886408`: SUCCESS. Los commits posteriores `b6334f7e464c80d5e52638ccd70c65c816634e34` y `10d85fccdd02463d52efa9831976323e1ae02d1c` solo modificaron `docs/CATALOG_RIGHTS_AUDIT.md` y `docs/RELEASE_PLAN.md`, respectivamente; no cambiaron código de aplicación.
- PR #57 es complementario, permanece Draft y sin fusionar. CI `47360586487`: SUCCESS. Conserva cuatro observaciones abiertas sobre una versión antigua de `app/api/catalog/sync/route.ts`; no debe fusionarse separado de la reconciliación prioritaria de PR #56.
- Preview actualizado de PR #56: `https://noir-vault-ql7jlrgmc-cruzgalindocamiloandres574-8998.vercel.app` (deployment `dpl_4s2uSEak1y511fepBtxuybmb552S`, READY, SSO activo). Alias de rama: `https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app`.
- Production que ya existía sigue en `https://noir-vault-psi.vercel.app`, deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, READY, sobre `main` commit `731e51c96796c1b05ff767847d18f33543789b79`. No se ha sustituido por la rama Preview ni se ha hecho una nueva publicación Production en este trabajo.
- No se asignó el dominio propio del usuario, no se cambió DNS, no se modificaron secretos de entorno ni protecciones SSO.

### Catálogo y reproducción
- Supabase mantiene 385 filas; 381 publicadas y 254 publicadas con `status = 'available'`.
- 192 fichas disponibles contienen una URL con formato compatible con los validadores actuales. Es una comprobación del formato, no una prueba de red, decodificación en Android ni autorización jurídica.
- No existen pistas de audio directas: 0 `audio_url` y 0 arrays `audio_tracks` no vacíos.
- 47 marcas históricas de `has_latin_spanish` no prueban pista reproducible. La UI reserva AUDIO LATINO VERIFICADO para una pista directa segura con región latinoamericana y `verified = true`; metadatos externos se muestran como declaración de proveedor.
- Entre las 192 fichas con fuente de formato compatible, 175 declaran reutilización comercial verdadera, 17 no contienen ese indicador, 179 tienen una base declarada y 188 una fecha de revisión. Ninguna tiene `audiovisual_rights_status`; estas marcas no constituyen certificación comercial/territorial en Colombia.

### Supabase Auth y seguridad
- El callback de Preview sigue pendiente de añadir manualmente en Authentication → URL Configuration → Additional Redirect URLs:
  `https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app/auth/confirm`.
- El SMTP predeterminado Free solo permite destinatarios del equipo y un límite aproximado de 2 correos por hora. No sirve para registros públicos. No se desactivó la confirmación de email.
- Security Advisor no reporta alertas críticas; mantiene una advertencia por protección contra contraseñas filtradas desactivada. Supabase documenta esta función como Pro o superior. Se conserva el plan Free para respetar el presupuesto de $0.
- Stripe permanece en modo de prueba. No se activaron cobros reales.

### Decisión de publicación
**NOIR VAULT no está lista para lanzamiento público.** Antes de publicar se deben validar el callback y el envío real de correo, ejecutar E2E autenticadas en la Preview, comprobar reproducción real por proveedor en Android/desktop, resolver los derechos de cada copia para Colombia, configurar el dominio propio y completar los datos legales verdaderos. No fusionar PRs, no promocionar Preview a Production, no ejecutar importaciones de catálogo en la base real y no contratar servicios de pago sin revisión y autorización separadas. Gasto aplicado: $0.


## Seguimiento posterior a la integración de PR #56 — 4 de diciembre de 2026

### Integración y validación de código
- PR #56, **Harden catalog imports, license links and playback safeguards**, quedó fusionada en `main` mediante squash el 4 de diciembre de 2026.
- Commit de integración: `c4ab97aae23548320e90bbac5a6c92750e61c145`.
- GitHub Actions CI #977 (run `47384140922`) para ese commit terminó en **SUCCESS**. El único job completó correctamente build/TypeScript, PostgreSQL 17, pruebas de migraciones y filtros de audio, ESLint, validaciones de medios, importadores, deduplicación, checkpoints, locks, protección same-origin y enlaces de licencia.
- El deployment Preview `dpl_75SvL6SrGfaUKPqXqsvuVDskd33N` está **READY** y corresponde al commit de aplicación `234544c66cb6b8b6c3019823a179dd64e4ff6709` de la rama de PR #56. El squash merge incorpora ese mismo código de aplicación; el Preview se generó antes del commit final de integración y no se presenta como build del SHA `c4ab97a`.
- El Preview conserva SSO. No se promovió a Production.

### Estado real de Production
- El deployment Production vigente sigue siendo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, alias `https://noir-vault-psi.vercel.app`, sobre el commit anterior `731e51c96796c1b05ff767847d18f33543789b79`. No contiene la integración `c4ab97a`.
- La agrupación de errores de Vercel todavía registra `Open catalog sync failed { message: 'Bad Request' }` en `/api/catalog/sync`, con última ocurrencia registrada el 4 de diciembre a las 05:56 UTC. La consulta de logs del deployment en los últimos 30 minutos no devolvió registros; esto no borra ni corrige el evento histórico.
- No se publicó código, no se promovió Preview, no se cambió ningún alias ni DNS.

### Revisión de PR #57
- PR #57 continúa **Draft**, abierta y no fusionable automáticamente porque su base quedó desactualizada tras la integración de PR #56.
- Se mantienen cuatro hilos de revisión abiertos. Sus observaciones se refieren al importador QLever de esa rama; el `main` actual usa el endpoint Wikidata validado por `parseWikidataBindings`, lotes de 20, timeout de Commons de 8 segundos, lease por checkpoint y recálculo del total desde las filas persistidas.
- Por tanto, no se fusiona la PR #57 completa. La pasarela desktop, el workflow manual de importación masiva y el cambio de proveedor QLever son cambios separados y no necesarios para esta publicación; cualquier adopción posterior requiere revisión y pruebas independientes.

### Siguientes bloqueos
- El hostname de Preview todavía debe estar autorizado en Supabase Auth para completar una prueba real del correo de confirmación. El SMTP Free sigue sin ser apropiado para altas públicas.
- Faltan pruebas E2E autenticadas de usuario y administrador, reproducción real en Android y escritorio y verificación de derechos individuales para Colombia.
- La auditoría del catálogo sigue mostrando cero pistas de audio directas registradas y cero arrays de pistas no vacíos; no anunciar audio latino interno.
- No hay título Premium elegible con derechos demostrados; Stripe Live y cualquier cobro siguen desactivados.

**Estado:** integración de código completada y CI verde; Preview listo, pero Production sigue en un commit anterior y NOIR VAULT continúa **preparada para publicación, pendiente de validación externa**. No hubo gastos nuevos, cambios de secretos, Auth, DNS ni pagos.


## Auditoría de solo lectura de Supabase — 4 de diciembre de 2026 (tras integrar PR #56)

### Estado de base de datos
- Proyecto Supabase: `ACTIVE_HEALTHY`, PostgreSQL 17.12.0.
- Las migraciones versionadas están aplicadas hasta `20261204025301`, incluidas las reconciliaciones del checkpoint del catálogo, el campo calculado de audio, el `search_path` de la función y la eliminación del índice redundante.
- RLS aparece habilitado en las siete tablas del esquema público revisadas: `profiles`, `movies`, `watch_progress`, `subscriptions`, `catalog_import_state`, `checkout_attempts` y `user_library`.
- Las políticas consultadas separan operaciones de administración y restringen biblioteca, progreso, perfil y suscripción al propietario autenticado; los medios reproducibles tienen políticas restrictivas de evidencia comercial.
- Hay un perfil con rol `admin`; no se devolvieron datos personales en la consulta de recuento.

### Inventario del catálogo (consulta SQL directa)
- Filas totales: **385**; publicadas: **381**.
- Publicadas con estado `available`: **254**; publicadas como `soon`: **127**.
- Distribución de publicadas/disponibles: anime 23; audiolibros 3; conciertos 2; documentales 48; manga 2; películas 23; podcasts 6; series 12; cortometrajes 135.
- Fichas de vídeo con `video_url`: **184**; con `fallback_video_url`: **183**. Estos campos son metadatos, no prueba de reproducción efectiva, disponibilidad continua ni derechos.
- Pistas directas: `audio_url=0`, arrays `audio_tracks` no vacíos = **0**, pistas de audio directas seguras = **0**.
- Títulos marcados como Premium: **0**.
- Checkpoints sin ejecutar importaciones: LibriVox `next_offset=0,total_imported=0,completed=false`; Wikidata `next_offset=200,total_imported=124,completed=true`.

### Resultado de los chequeos Supabase
- El conjunto de chequeos se completó; no se reportaron alertas críticas.
- Advertencia de seguridad: protección de contraseñas filtradas desactivada. No se cambió esta opción ni se solicitó una actualización de plan; se mantiene pendiente de comprobar disponibilidad y costo en la cuenta.
- Cuatro índices figuran como no usados todavía (`movies_audio_languages_idx`, `movies_catalog_genre_idx`, `movies_catalog_language_idx`, `user_library_movie_id_idx`). No se borraron: la muestra de uso puede ser insuficiente y retirar índices requiere una revisión de rendimiento independiente.
- No se modificaron filas, permisos, políticas, claves, Auth, SMTP ni facturación durante esta auditoría.

**Conclusión de catálogo:** la base conserva las 385 fichas y el modelo de permisos, pero no hay audio interno ni inventario Premium elegible. No anunciar 254 títulos como plenamente reproducibles: `status='available'` y una URL en la ficha no certifican una sesión completa de reproducción o derechos comerciales en Colombia.


## Staging de `main` y comprobaciones HTTP — 4 de diciembre de 2026

### Deployment
- Vercel creó el deployment `dpl_DHSyhmVbYKV65r5EdhZ1NWk7oq7x`, destino `staging`, estado **READY**, desde `main` y el commit `c4ab97aae23548320e90bbac5a6c92750e61c145`.
- El build instaló dependencias, ejecutó `npm run build`, completó compilación, chequeo de tipos, generación de **29/29** páginas estáticas y trazas. Se observaron avisos no bloqueantes por la versión de ESLint y serialización de cadenas grandes en webpack; no impidieron el build.
- No se asignó ningún alias a este deployment (`list_deployment_aliases = []`). El deployment Production y sus alias permanecen sin cambios.
- La protección SSO del proyecto está configurada para `preview`, no para el destino `staging`; la URL única de staging debe tratarse como accesible públicamente por quien conozca el enlace. No usar cuentas reales, registrar usuarios, introducir datos privados ni activar pagos en ella.
- La URL exacta de staging es `https://noir-vault-kkp9l1bln-cruzgalindocamiloandres574-8998.vercel.app`.

### Comprobaciones HTTP
- `/`, `/login`, `/registro`, `/confirmar-correo` y `/admin`: HTTP 200.
- `/api/catalog?page=1`: HTTP 200; catálogo visible por la API anónima: **352** fichas, **226** disponibles, **175** con medio interno y **51** que enlazan a una fuente externa; 4 próximas y 122 pendientes de fuente. Estos contadores pertenecen a la vista pública con RLS, no al total bruto de la tabla.
- `/api/catalog?page=1&type=movie`: HTTP 200; 144 fichas de películas, 19 disponibles, 3 con medio interno y 16 con enlace externo.
- `/api/catalog?page=1&type=series`: HTTP 200; 12 fichas, 11 disponibles y 11 con medio interno.
- `/api/catalog?playback=internal`, `playback=external` y `playback=soon`: HTTP 200; devuelven 175, 51 y 4 registros respectivamente.
- `/auth/confirm` sin parámetros termina en login, que es el comportamiento esperado para un callback incompleto.
- `GET /api/catalog/sync` sin secreto de cron devuelve HTTP **401** con el mensaje de ruta reservada a tareas programadas; no se inició ninguna importación. Con un token falso de prueba y `type=signup`, el GET enruta a `/confirmar-correo`; con un tipo no permitido enruta a `/login`. No se consumió ni probó ningún token real.
- El HTML prerenderizado de la portada muestra inicialmente el estado de carga antes de que el JavaScript del navegador hidrate y consulte `/api/catalog`. La API respondió 200, pero esta herramienta no ejecuta el JavaScript de la página; por ello no se marca como comprobada la presentación final del catálogo en navegador.

### Bloqueos identificados para E2E
- El `NEXT_PUBLIC_SITE_URL` global de Vercel sigue apuntando al hostname Production. El Preview anterior tiene una variable específica para su rama; el nuevo deployment staging de `main` no tiene un entorno/callback separado. No usar este staging para probar altas o confirmaciones: el enlace de registro puede devolver al dominio canónico de Production.
- Falta autorizar y probar un callback de Preview de forma controlada en Supabase Auth, y hacer la prueba real de correo desde Android. El SMTP gratuito del proyecto sigue siendo solo para pruebas limitadas.
- El endpoint y la base responden, pero no se probó la decodificación de cada stream real ni la reproducción larga en Android/escritorio. No se puede inferir una reproducción exitosa a partir del formato de la URL.
- El inventario sigue con cero pistas directas de audio y cero títulos Premium elegibles.

**Resultado:** integración y CI están verdes; el deployment staging del commit integrado está READY y las rutas de lectura del catálogo responden. Se mantienen bloqueados el registro público, pagos, promoción de Producción y anuncio de reproducción universal. No se alteraron datos, autenticación, DNS, secretos ni facturación.


## Desglose actualizado de catálogo en staging — 4 de diciembre de 2026 (14:22 COT)

Consulta HTTP de solo lectura contra el deployment staging `dpl_DHSyhmVbYKV65r5EdhZ1NWk7oq7x`. Las nueve consultas por tipo respondieron HTTP 200. Los contadores son los expuestos por la API anónima y respetan RLS; no representan el inventario bruto de Supabase.

| Sección | Fichas visibles | Disponibles | Medio interno | Enlace externo | Próximas | Pendientes |
|---|---:|---:|---:|---:|---:|---:|
| Películas | 144 | 19 | 3 | 16 | 3 | 122 |
| Series | 12 | 11 | 11 | 0 | 1 | 0 |
| Anime | 23 | 23 | 0 | 23 | 0 | 0 |
| Manga | 2 | 2 | 0 | 2 | 0 | 0 |
| Podcasts | 6 | 6 | 0 | 6 | 0 | 0 |
| Audiolibros | 3 | 3 | 0 | 3 | 0 | 0 |
| Documentales | 44 | 44 | 43 | 1 | 0 | 0 |
| Cortometrajes | 116 | 116 | 116 | 0 | 0 | 0 |
| Conciertos | 2 | 2 | 2 | 0 | 0 | 0 |
| **Total** | **352** | **226** | **175** | **51** | **4** | **122** |

Interpretación: el catálogo público suma 352 fichas, pero solo 175 se clasifican como reproducción interna y 51 como enlace externo; 122 permanecen pendientes, concentradas en películas. Los 51 enlaces externos no son reproducción alojada por NOIR VAULT ni garantizan acceso sin suscripción del proveedor. El desglose no prueba que todos los medios internos completen la reproducción en dispositivos físicos ni sustituye la revisión de derechos por título.

Las pruebas fueron solicitudes GET de lectura; no se registraron usuarios, no se ejecutó sincronización, no se modificó Supabase ni se alteró Production. Se intentó consultar el agrupado de errores recientes de Vercel, pero el conector devolvió 403 de permisos; no se afirma que no existan errores recientes. No se usó CLI ni sandbox de pago.


## Auditoría de las 144 películas públicas: resolución de las 122 pendientes — 4 de diciembre de 2026 (14:25 COT)

Se recorrieron las ocho páginas de `/api/catalog?page=N&type=movie` en el deployment staging; las ocho respondieron HTTP 200 y devolvieron las **144 fichas**. La clasificación queda así:

- **19 disponibles:** 3 con fuente multimedia directa interna y 16 con enlace oficial externo.
- **3 próximas:** fichas de `The Last Host`, `Canine Royale` y `Common Thread`, enlazadas a Indie Film Network. Las propias fichas describen permiso de exhibición limitado a IFN o presentación con permiso del cineasta, y no habilitan reproducción dentro de NOIR VAULT.
- **122 pendientes de fuente:** las 122 llevan `catalog_availability=source_pending`, origen Wikidata y `audiovisual_rights_status=not_verified`. Las 122 carecen de `video_url`, `fallback_video_url`, `audio_url`, `reader_url` y `external_embed_url`. Su aviso especifica que CC0 aplica únicamente a metadatos estructurados, no al audiovisual, y prohíbe streaming, alojamiento o redistribución hasta verificar independientemente los derechos.
- Calidad de ficha de las 122 pendientes: **114** no tienen póster y **11** no tienen año. Todas tienen una fuente Wikidata, licencia explicativa y crédito; esos campos no constituyen una fuente de reproducción ni una licencia del filme.

### Fuentes de película con reproducción interna identificadas en la API

La API clasifica estas tres fichas como medio interno: `Ada y Zangemann` (Wikimedia Commons, WebM, CC BY-SA 4.0), `Pendatang (2023)` (Wikimedia Commons, WebM, CC BY 3.0) y `Enchantment (1921)` (Wikimedia Commons, WebM, declarada de dominio público en EE. UU.). La ficha de `Ada y Zangemann` registra una simulación Chromium móvil de Android 14 de noviembre 27 de 2026; es evidencia de navegador simulado, **no** una prueba en el teléfono físico del propietario. Las otras dos fichas no registran esa simulación. La clasificación en la API no sustituye una comprobación de reproducción completa ni una evaluación independiente de derechos y componentes para Colombia.

### Decisión de catálogo

No se ejecutó una importación ni se alteraron los 122 registros. Para desbloquearlos hace falta una fuente audiovisual oficial por título y evidencia de permiso aplicable a Colombia: licencia abierta del archivo exacto, autorización directa del titular o enlace oficial de proveedor. En ausencia de eso, deben permanecer en `SIN REPRODUCCIÓN`; no presentarlos como estrenos próximos ni permitir playback. La mejora automática de metadatos (año/póster) puede hacerse por separado y nunca debe cambiar el estado de derechos o disponibilidad.

Pruebas de esta auditoría: solicitudes GET de lectura contra staging. No se escribió en Supabase, no se ejecutaron sincronizaciones, no se modificó Production, DNS, Auth, secretos o facturación. Gasto adicional: $0.


### Validación de filtros y fichas de películas en staging — 4 de diciembre de 2026 (14:26 COT)

- `?type=movie&playback=pending`: HTTP 200, total filtrado **122**.
- `?type=movie&playback=soon`: HTTP 200, total filtrado **3**.
- `?type=movie&playback=internal`: HTTP 200, total filtrado **3**.
- `?type=movie&playback=external`: HTTP 200, total filtrado **16**.
- Se consultaron seis rutas `/titulo/{id}` en staging: las tres películas con medio directo (`Ada y Zangemann`, `Pendatang`, `Enchantment`) y tres con enlace oficial externo (Slime, Chainsaw Man: Reze Arc y Haikyu!!). Las seis páginas respondieron HTTP 200 y el HTML incluyó el título esperado.

Alcance y límite: estas son pruebas HTTP/SSR y del filtrado de la API. No ejecutan los botones ni el JavaScript hidratado, no confirman que un iframe permita reproducir en la región del usuario y no prueban una película completa en un dispositivo físico. El filtro `SIN REPRODUCCIÓN` sí devuelve las 122 fichas sin fuente; `PRÓXIMAMENTE` devuelve por separado las tres fichas IFN; los filtros de medios internos y fuentes externas devuelven sus conjuntos esperados. No se ejecutó ninguna escritura.


### Revisión de las 175 fichas con reproducción interna — 4 de diciembre de 2026 (14:28 COT)

Se recorrieron las nueve páginas del filtro `/api/catalog?playback=internal`; las nueve respondieron HTTP 200 y devolvieron **175 fichas**. Los 175 títulos tienen al menos una URL que coincide con los validadores de formato HTTPS y extensión que utiliza la aplicación. Distribución por tipo: 11 series, 43 documentales, 116 cortometrajes, 2 conciertos y 3 películas. Por host de la URL primaria: 158 Wikimedia Commons, 15 video.blender.org, 1 Archive.org y 1 CDN de jsDelivr; 174 fichas tienen además `fallback_video_url`.

Se revisó en particular la excepción servida por CDN/GitHub: `BISCUIT: FROM STRAY DOG TO SUPERHERO`. La página oficial de The Studio presenta la película de 60 segundos como CC BY 4.0 y publica la línea de crédito; su repositorio público declara CC BY 4.0 para el contenido. Fuentes de referencia: https://www.thestudio.io/osvideo/ y https://github.com/dlaneycreative-design/studio-open. El registro NOIR VAULT mantiene el crédito y la fuente. Esta revisión confirma la declaración de licencia de esa obra concreta; no sustituye auditoría independiente de todos los elementos ni verificación territorial de cada otro título.

**Límite técnico:** la coincidencia con el validador confirma formato y seguridad sintáctica de la URL, no que cada servidor responda, que cada archivo completo se decodifique, ni que la reproducción continúe durante toda la obra. Tampoco equivale a una prueba del teléfono Android físico. Las comprobaciones de navegador simuladas existentes son evidencia separada y deben identificarse como tales.

No se descargaron archivos multimedia ni se inició reproducción de los 175 títulos. No se modificaron fichas, checkpoints, Auth, Producción, dominio o pagos.


### Comprobación actual de despliegues y errores de Vercel — 4 de diciembre de 2026 (14:33 COT)

La consulta directa de despliegues confirma que el entorno **staging** sigue en estado READY sobre el commit de aplicación `c4ab97aae23548320e90bbac5a6c92750e61c145`, mientras que **Production** sigue READY sobre el commit anterior `731e51c96796c1b05ff767847d18f33543789b79`. Ningún alias de Production se cambió.

La consulta agrupada de errores de las últimas 24 horas devuelve un grupo para `/api/catalog/sync`: `Open catalog sync failed { message: 'Bad Request' }`, con última aparición el **4 de diciembre de 2026 a las 05:56:15 UTC**, asociado al deployment Production antiguo. No se atribuye ese fallo al staging ni se da por resuelto en Production, porque el código corregido aún no se ha desplegado allí.

Consulta individual de logs de nivel error/fatal para cada deployment durante los últimos 30 minutos: no devolvió registros en ninguno. Esta ventana limitada sin logs nuevos no borra el grupo histórico ni certifica ausencia absoluta de errores. La consulta de una hora se rechazó por la retención limitada del plan Hobby; se repitió correctamente con una ventana de 30 minutos.

No se desplegó, promovió ni reasignó ningún alias. No se tocaron Cron, DNS, Auth, base de datos ni pagos.


### Investigación de la causa probable del HTTP 400 del Cron LibriVox — 4 de diciembre de 2026 (14:36 COT)

Comparación directa del código del deployment Production antiguo (`731e51c96796c1b05ff767847d18f33543789b79`) con el código integrado en `main` (`c4ab97aae23548320e90bbac5a6c92750e61c145`):

- El importador LibriVox anterior procesaba lotes de hasta **500** y consultaba filas existentes mediante `IN(catalog_source, pages)`, pasando un conjunto grande de URLs a PostgREST. La rutina lanzaba el error al recibir un `existing.error`; el manejador registraba exactamente el prefijo `Open catalog sync failed` que aparece en el grupo histórico.
- La versión integrada reduce el lote a **100**, valida el JSON y la lista `books`, evita el filtro `IN` con URLs y consulta por el metadato estructurado `catalog_provider=librivox`; después compara URLs exactas en memoria. También protege títulos duplicados con el índice único global y `ignoreDuplicates`, controla el checkpoint mediante compare-and-swap y libera el lease cuando el lote no se confirma.
- La suite `test:catalog-import-dedupe` incluye una prueba específica de URLs con comas y paréntesis, y casos de colisión de título/URL. `test:librivox-import` incluye validación de JSON inválido, lote conservador de 100, filas malformadas y recuperación del checkpoint. Ambas suites forman parte de las verificaciones que CI #977 pasó en el commit integrado.

**Diagnóstico:** el filtro PostgREST `IN` de hasta 500 URLs del importador LibriVox es la causa más probable del HTTP 400 histórico. La coincidencia es consistente con el cambio que corrige explícitamente ese patrón, pero no es una reproducción forense concluyente: el log histórico conservado solo expone `Bad Request`, no la operación PostgREST ni el cuerpo del error.

### Guardas de Cron probadas sin activar importaciones

- `CRON_SECRET` existe como variable sensible solo en el target Vercel Production; su valor no se solicitó ni se expuso.
- La configuración del repositorio mantiene dos schedules diarios: Wikidata en `/api/catalog/sync` a las 09:00 UTC y LibriVox en `/api/catalog/sync/librivox` a las 05:00 UTC.
- En staging, GET sin bearer a ambos endpoints respondió HTTP **401**.
- En Production, GET sin bearer a ambos endpoints también respondió HTTP **401**.
- Resultado: la protección contra llamadas anónimas está activa en ambos entornos. No se envió un bearer real, no se simuló un Cron autorizado y no se ejecutó ninguna importación; los checkpoints siguen sin alteración por esta revisión.

El deployment Production sigue en código antiguo. La corrección de LibriVox y sus pruebas están integradas y validadas por CI, pero no pueden darse por aplicadas a Production hasta una futura publicación controlada. No se modificaron horarios, secretos, Cron, datos, DNS, pagos ni aliases.


## Bloqueo adicional de derechos antes de publicación — 4 de diciembre de 2026

La revisión de medios internos identificó **68 cortometrajes históricos** con `rights_review_note` que dice expresamente que el análisis es preliminar y que deben confirmarse titularidad, fecha de primera comunicación pública y derechos independientes de restauración o música antes de explotación comercial. A la vez, esas filas conservan `commercial_reuse_permitted = true`, `commercial_reuse_basis` y evidencia HTTPS. Esta advertencia no debe quedar ignorada por la política de lectura: una marca PDM no es licencia por sí sola ni garantiza la inexistencia de derechos complementarios.

Se versionó una migración de endurecimiento `supabase/migrations/20261204194000_require_resolved_media_rights_notes_for_playback.sql` que mantiene registros y privilegios de administración, pero retira fuentes multimedia a usuarios anon/autenticados no administradores mientras exista una nota pendiente en `rights_review_note` o `commercial_reuse_review_note`. La regla también exige fundamento de licencia, fundamento comercial y URL HTTPS de evidencia. El test de migraciones ahora verifica estos predicados en las políticas RLS.

**Importante: la migración aún no está aplicada en Supabase.** La llamada a `apply_migration` fue rechazada con “You do not have permission to perform this action”. No afirmar que los 68 títulos están bloqueados en la base real hasta aplicar y verificar el cambio. La API staging aún usa las políticas anteriores y puede mostrar los 175 medios internos. La aprobación del CI del cambio GitHub no aplica por sí misma migraciones a Supabase. La siguiente acción requerida es aplicar la migración con permisos de base de datos y comprobar que los 68 títulos dejan de aparecer en `playback=internal`, mientras los administradores conservan acceso de revisión.


### CI del endurecimiento de revisión de derechos — 4 de diciembre de 2026

- Migración añadida: `supabase/migrations/20261204194000_require_resolved_media_rights_notes_for_playback.sql`.
- Test de cadena de migraciones ampliado: ahora comprueba que las políticas para `anon` y `authenticated` exijan ausencia de `rights_review_note` y `commercial_reuse_review_note`, además del fundamento y la evidencia de licencia.
- GitHub Actions **NOIR VAULT CI #979** (run `47413606291`) terminó **SUCCESS** en el commit `c3f4fac591ac5744ed6c52222b0dd15a49415f60`. Pasaron build/TypeScript, orden y cadena completa de migraciones, filtros PostgreSQL/PostgREST, lint y todas las suites de seguridad, catálogo, medios, importación y licencias.
- El commit siguiente actualizó documentación de auditoría; no cambió el código ni las migraciones ya validadas por el run #979.
- **Supabase:** la ejecución de `apply_migration` para esta política fue denegada por permisos del conector. La migración está versionada y la prueba de CI pasa, pero no está aplicada a la base de producción compartida. La API staging aún puede mostrar los 68 títulos con notas de revisión. La aplicación en Supabase y la comprobación de que dichos títulos dejan de aparecer a usuarios no administradores siguen siendo gates abiertos.
- No se desplegó código, no se modificaron datos, permisos de usuario, Auth, DNS, pagos o horarios de Cron.


## Filtro de catálogo por notas de derechos y staging verificado — 4 de diciembre de 2026

### Corrección de alcance del filtro

La primera versión de la barrera de API ocultaba cualquier fila con `rights_review_note` o `commercial_reuse_review_note`, también cuando no tenía medios. La prueba en staging detectó que eso ocultaba indebidamente las 122 fichas de Wikidata `source_pending`, que solo contienen metadatos y no URL de reproducción. Se corrigió la condición: el API ahora permite una ficha si no contiene notas pendientes, **o** si no posee ninguna fuente multimedia reproducible (vídeo principal/alternativo, audio, pista de audio computada ni embed). Por tanto, solo se oculta a visitantes y miembros no administradores la ficha que reúne una nota pendiente y un medio interno/embebido. Los administradores pasan por la excepción de la aplicación después de leer su perfil propio con rol admin.

La condición se aplica por igual a:
- listado principal y totales;
- filtros `playback=internal`, `external`, `pending` y `soon`;
- contadores de resumen;
- ficha individual por `id`.

### CI y deployment de staging

- Commit de la corrección: `a9619364bd329fa6fe4530f2e9d103e1bf2f4d82`.
- GitHub Actions **NOIR VAULT CI #983**, run `47415159759`: **SUCCESS**. Build/TypeScript, cadena de migraciones con el nuevo caso RLS, Postgres/PostgREST, lint y todas las suites de medios, importadores, licencias y protección pasaron.
- Vercel staging deployment: `dpl_7HRSnApknvcXyFXn1WHN9ty8Tonw`, estado **READY**, URL https://noir-vault-8o2ukokcq-cruzgalindocamiloandres574-8998.vercel.app. Next.js compiló, completó 29/29 páginas y preparó las funciones.
- Alias `noir-vault-cruzgalindocamiloandres574-8998.vercel.app` y `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` entregan el nuevo staging. El alias productivo `noir-vault-psi.vercel.app` sigue sirviendo el deployment viejo. No se promovió el build ni se asignó el alias de Production.

### Smoke tests HTTP en el nuevo staging

| Consulta | HTTP | Total |
| --- | ---: | ---: |
| Catálogo público completo | 200 | 284 |
| Medios internos reproducibles | 200 | 107 |
| Fichas externas con lector | 200 | 51 |
| Fichas pendientes de fuente (solo metadatos) | 200 | 122 |
| Fichas próximas | 200 | 4 |
| Cortos con medios internos | 200 | 48 |

La suma 107 + 51 + 122 + 4 = **284**. Disponible total: 158 (107 internos + 51 externos).

Se recorrieron todas las páginas de los filtros: 6 páginas internas, 3 externas y 7 pendientes. Resultados comprobados:
- **107/107** medios internos sin notas pendientes de derechos.
- **51/51** enlaces externos siguen presentes; ninguno incluye vídeo, audio o embed interno.
- **122/122** fichas pendientes conservan sus notas de que CC0 de Wikidata cubre solo los metadatos; **0/122** contiene URL de vídeo, respaldo, audio o embed.
- Ficha individual de una película con nota de revisión pendiente devolvió cero resultados; ficha de una película con evidencia sin nota pendiente devolvió una ficha con medio interno.
- Los filtros devolvieron los totales esperados y HTTP 200.

### Limitación que continúa abierta: Supabase RLS

El filtro anterior es una salvaguarda de **la API de la aplicación NOIR VAULT**, no reemplaza la política de base de datos. La migración `20261204194000_require_resolved_media_rights_notes_for_playback.sql` permanece en `main`, y su cadena completa pasa en CI #983, pero el conector Supabase rechaza `apply_migration`, `execute_sql`, `get_project` y `list_migrations` con `You do not have permission to perform this action`. No se ha podido aplicarla ni consultar el estado live. Como las 68 fichas de medios con notas todavía conservan `commercial_reuse_permitted=true`, la política RLS vigente puede seguir entregando esas filas mediante acceso directo a Supabase Data API. **No declarar el problema completamente resuelto ni publicar Production** hasta restaurar acceso de administración a Supabase, aplicar la migración y verificar el comportamiento con roles `anon`, `authenticated` y administrador en el proyecto real.

Production permanece en el commit anterior `731e51c96796c1b05ff767847d18f33543789b79`, alias principal `https://noir-vault-psi.vercel.app`. No se ha hecho deploy ni cambio de alias en Production. No se alteraron datos, secretos, Cron, DNS, Auth o facturación.


### Comprobación final de rutas, logs y alias — 4 de diciembre de 2026

En el nuevo staging `dpl_7HRSnApknvcXyFXn1WHN9ty8Tonw` respondieron HTTP 200: `/`, `/login`, `/registro`, `/confirmar-correo` y `/admin`. Los GET sin autorización a `/api/catalog/sync` y `/api/catalog/sync/librivox` respondieron HTTP 401. No se ejecutó ningún Cron ni importación.

Consultas de logs de nivel warning/error/fatal durante la ventana más reciente de 30 minutos: no devolvieron registros para el staging nuevo ni para el deployment Production anterior. Esto describe solo esa ventana y no borra el error histórico de sincronización ya documentado.

La comprobación de asignación real de aliases, no solo del campo informativo `alias` en el deployment:
- `https://noir-vault-cruzgalindocamiloandres574-8998.vercel.app` y `https://noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` responden con el nuevo staging (284 fichas).
- `https://noir-vault-psi.vercel.app` sigue respondiendo con Production anterior (352 fichas), deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`.
No se promovió el deployment de staging a Production ni se reasignó el alias canónico `noir-vault-psi.vercel.app`.

La barrera nueva permanece limitada a la API de la aplicación hasta que se aplique la migración RLS a Supabase con permisos suficientes. No utilizar las fichas con notas pendientes como permiso legal para uso comercial; no desplegar Production aún.


### Protección de la ficha individual y verificación de staging — 4 de diciembre de 2026 (última comprobación)

Se cerró otro camino de lectura directa: `app/titulo/[id]/page.tsx` consultaba Supabase de forma independiente del API del catálogo y podía renderizar una ficha con botón de reproducción aunque la API de lista ya la ocultara. La consulta individual ahora identifica el rol del usuario mediante su propio perfil y usa el guard compartido `shouldHidePlayableMediaForNonAdmin`. Para visitantes y miembros no administradores, una ficha con medio reproducible y nota de revisión de derechos devuelve 404; un administrador puede seguir abriéndola para revisión. `generateMetadata` utiliza el mismo acceso a ficha, así que la página bloqueada no genera metadatos públicos de título.

Se agregó `lib/catalog-rights-visibility.ts` y `lib/catalog-rights-visibility.test.ts`, con casos de medios con nota pendiente, nota comercial pendiente, filas de metadatos sin medio, excepción de administración y valores ausentes/malformados. El nuevo test `test:catalog-rights-visibility` está incorporado al flujo GitHub Actions.

**CI #988** (run `47416581300`, commit `fbba763ced252f79058533d1bb47ec873db4e723`) terminó **SUCCESS**; se completaron build/TypeScript, cadena de migraciones, Postgres/PostgREST, lint y todas las suites de medios, autenticación, catálogo, derechos, importación y licencias.

Deployment de staging más reciente:
- ID `dpl_ER93pLhPvask9WEU5DLpbvtt6xr2`
- URL https://noir-vault-4lnd3y3co-cruzgalindocamiloandres574-8998.vercel.app
- Estado **READY**, target `staging`, commit `fbba763ced252f79058533d1bb47ec873db4e723`.
- El build generó las 29 páginas estáticas y las funciones de servidor.

Prueba de la ficha individual en staging:
- `LE ROMAN DE MAX (1912)`, que conserva nota de revisión pendiente y medio interno: `GET /titulo/11338608-cf72-4a47-9082-20929717c92e` devolvió **404**; el HTML no incluyó título ni botón de reproducción.
- `CAMINANDES 3: LLAMIGOS`, sin nota pendiente: `GET /titulo/ed6177e9-17b0-4ba7-aef9-d04b26fd7b52` devolvió **200**; el HTML incluyó título y CTA de reproducción.

Comprobación adicional actual del API en ese deployment:
- Catálogo completo HTTP 200: **284** fichas; **158** disponibles; **107** internas; **51** externas; **4** próximas; **122** pendientes.
- `playback=internal` HTTP 200: **107**.
- `playback=pending` HTTP 200: **122**.
- Logs warning/error/fatal de staging en los últimos 30 minutos: sin registros.

Production permanece en el deployment antiguo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, estado READY. El alias canónico `https://noir-vault-psi.vercel.app` no se movió. No se publicó la versión nueva en Production ni se hicieron cambios en DNS, usuarios, pagos o tareas programadas.

La migración RLS `20261204194000_require_resolved_media_rights_notes_for_playback.sql` **sigue sin aplicarse a Supabase** por la denegación de permisos del conector. El guard de API y ficha protege la interfaz NOIR VAULT, pero no impide por sí solo una lectura directa de Supabase Data API. Aplicar y comprobar la política RLS real sigue siendo requisito obligatorio antes de publicar Production.



### Auditoría adicional del flujo `?watch` y del acceso Premium — 4 de diciembre de 2026

Se siguió el flujo completo de reproducción en `app/page.tsx`:
- Los títulos de la cuadrícula llegan desde `GET /api/catalog`; el cliente no consulta directamente la tabla `movies`.
- Al abrir `/?watch=<id>`, si el título no está en la página visible, el cliente recupera el registro mediante `GET /api/catalog?id=<id>`.
- La ruta de detalle por ID valida el UUID, exige `published=true` y aplica a los usuarios no administradores el mismo `NON_ADMIN_RIGHTS_VISIBILITY_FILTER` que usa el listado.
- La respuesta usa `Cache-Control: private, no-store` y `Vary: Cookie`; una respuesta de catálogo no debe compartirse entre sesiones.
- El reproductor solo abre un registro que llega desde ese API y que conserva estado disponible/fuente válida; el cliente no obtiene URLs de reproducción desde una consulta propia a `movies`.

Pruebas contra staging `dpl_ER93pLhPvask9WEU5DLpbvtt6xr2`:
- Se consultaron las 15 páginas públicas, recorriendo las **284 fichas**; cada página respondió HTTP 200.
- El detalle API por ID de `LE ROMAN DE MAX (1912)`, con nota de derechos pendiente y fuente multimedia, respondió HTTP 200 con **cero resultados**.
- El detalle API por ID de `CAMINANDES 3: LLAMIGOS`, sin nota pendiente, respondió HTTP 200 con **una ficha**.
- Entre las 284 fichas retornadas públicamente, **0** tienen `requires_premium=true`.

**Límite de la comprobación Premium:** el catálogo público de staging no contiene ninguna fila marcada Premium; por tanto, no se pudo demostrar el bloqueo de una cuenta sin suscripción frente a una con suscripción. La etiqueta visual `NOIR PREMIUM` no es, por sí sola, una prueba de autorización. Mantener la verificación de entitlement/RLS Premium como pendiente y no activar cobros ni publicar Production por esta auditoría.

El conector Supabase volvió a rechazar `get_project` y `list_migrations` con error de permisos. La migración de derechos sigue sin confirmación de aplicación live; la protección del flujo de la aplicación no reemplaza la política RLS de Supabase.



### Revisión del flujo de confirmación de correo — 4 de diciembre de 2026

Se revisaron `app/registro/page.tsx`, `app/login/page.tsx`, `app/auth/confirm/route.ts`, `app/confirmar-correo/page.tsx`, `lib/supabase/auth-callback.ts` y `lib/supabase/safe-redirect.ts`.

El código de registro y reenvío construye el retorno como `/auth/confirm` sobre `NEXT_PUBLIC_SITE_URL` (con fallback al origen del navegador). El callback:
- intercambia un código PKCE mediante `exchangeCodeForSession`;
- admite el flujo `token_hash` para `signup`, `invite` y `email`;
- no consume un `token_hash` en el GET inicial, evitando que los escáneres de enlaces del correo gasten el token;
- verifica el token mediante un POST JSON del mismo origen, con `Origin` y tipo de contenido validados;
- devuelve respuestas privadas sin caché y aplica `getSafeNext` para impedir redirecciones externas.

Verificaciones de staging:
- `/registro`, `/login` y `/confirmar-correo` respondieron con páginas HTTP 200.
- Una solicitud de callback sin token terminó en la pantalla de acceso.
- Una solicitud con destino externo `https://evil.example/...` terminó también en la pantalla de acceso; no se siguió el destino externo.
- CI #988 incluye la suite `test:auth-redirect`, que verifica destinos same-origin y rechaza URLs absolutas, protocol-relative, con barras invertidas y variantes ambiguas.

**Pendiente de validación real:** no se completó una confirmación con un correo nuevo y un token de un solo uso. La conexión de Supabase sigue devolviendo error de permisos, así que no se pudo comprobar la configuración activa de Site URL, Redirect URLs permitidas, plantilla de correo ni la verificación real del OTP. El código del callback está preparado, pero no se debe marcar el problema de confirmación como resuelto hasta probar un enlace real en la URL canónica de Production.



### Diferencia comprobada entre confirmación de correo en Production y staging — 4 de diciembre de 2026

La comprobación de entornos confirmó que la corrección de confirmación aún no está publicada en el dominio canónico:

| Ruta | Production `noir-vault-psi.vercel.app` | Staging `dpl_ER93pLhPvask9WEU5DLpbvtt6xr2` |
|---|---|---|
| `/auth/confirm?next=/cuenta` | **404** | Callback presente; sin credenciales termina en login |
| `/confirmar-correo` | **404** | **200** |
| `/auth/callback?next=/cuenta` | Existe; termina en login si no hay código | Existe; termina en login si no hay código |
| `/login` y `/registro` | **200** | **200** |

La versión actualmente servida por Production (commit `731e51c96796c1b05ff767847d18f33543789b79`) construye el enlace de registro hacia `/auth/callback`. Esa ruta solo procesa el parámetro PKCE `code`; no contiene el manejador de `token_hash`. Tampoco existen en ese deployment `/auth/confirm` ni `/confirmar-correo`.

La versión de staging contiene la nueva implementación:
- Registro y reenvío usan `/auth/confirm`.
- La ruta admite código PKCE y token hash para confirmaciones.
- El token hash se consume mediante POST del mismo origen, no al abrir el enlace en un escáner de correo.
- La página `/confirmar-correo` presenta el botón de confirmación y luego deriva al login.

**Conclusión:** el dominio público continúa usando el flujo antiguo. Esto es una explicación técnica plausible del fallo informado, especialmente si el proveedor devuelve un enlace de tipo `token_hash`; la forma exacta del enlace recibido no se pudo inspeccionar en esta comprobación. La corrección ya está en el código de staging, pero no está desplegada en Production.

No publicar aún: primero debe aplicarse y verificarse la migración RLS de derechos en Supabase. Después se podrá promover un deployment que incluya las correcciones de catálogo/derechos y confirmación, y ejecutar una prueba real de registro-confirmación-inicio de sesión con una cuenta de prueba. No se cambió el alias canónico ni configuración de DNS o de autenticación.



### Control de membresía Premium extremo a extremo — 4 de diciembre de 2026

La auditoría detectó que la etiqueta visual Premium no bastaba para asegurar que la aplicación comprobara una suscripción vigente al leer y abrir los títulos. Se añadió una regla común: solo los estados `active` y `trialing` con `current_period_end` posterior al momento actual habilitan el acceso; cualquier error o fecha ausente/inválida deniega el acceso. El administrador conserva acceso de revisión.

Cambios versionados en `main`:
- `lib/premium-entitlement.ts` y `lib/premium-entitlement.test.ts`: regla determinista y pruebas para activa, prueba, vencida, morosa, pausada, incompleta, cancelada, fecha ausente y fecha malformada.
- `lib/supabase/premium-entitlement.ts`: consulta del entitlement del usuario mediante su sesión normal, no mediante `service_role`.
- `app/api/catalog/route.ts`: filtra filas `requires_premium` en listado, detalle por ID y contadores si no hay entitlement.
- `app/titulo/[id]/page.tsx`: ficha Premium no se renderiza sin entitlement vigente.
- `app/page.tsx`: al abrir el reproductor Premium, vuelve a consultar el título por el endpoint protegido para no confiar en una lista cargada antes del vencimiento de la membresía.
- `app/mi-lista/page.tsx` y `app/cuenta/page.tsx`: omiten medios Premium guardados o en historial cuando la consulta de suscripción falla o no hay entitlement.
- `app/api/checkout/route.ts` y `lib/premium-playback-readiness.ts`: la consulta de readiness que usa clave de servidor filtra también `rights_review_note` y `commercial_reuse_review_note`; una fila con notas pendientes no puede habilitar la venta de la membresía.
- `supabase/migrations/20261204220000_require_active_subscription_for_premium_media.sql`: nueva política RLS restrictiva para exigir una suscripción vigente a nivel de base de datos, tanto contra la Data API anónima como autenticada (con excepción de administrador). Se añade además de las políticas Premium previas.
- `scripts/test-initial-migration-order.sh`: se amplió la prueba integral de RLS con un título Premium ficticio y cuentas de CI activa, en prueba, expirada y morosa.

**Validación automatizada:** CI #999 (run `47442615714`, commit `f752ad3eea4d5b93539ed214a6dd889d3f82abc0`) terminó **SUCCESS** e incluyó la nueva suite de entitlement y la cadena de migraciones con la migración Premium nueva. Después se añadió la comprobación de entitlement justo al abrir el reproductor y se endureció el readiness de Checkout ante notas de derechos. CI #1005 (run `47443008037`, commit `5533445042af929c110b2df3008472c438762926`) estaba **pending / sin jobs iniciados** en el momento de esta anotación; no considerar todavía esa última revisión como validada.

**Límites que siguen abiertos:**
- El catálogo público de staging revisado anteriormente no tiene títulos `requires_premium=true`; el entorno no permite probar todavía una compra y reproducción Premium con contenido real.
- El conector Supabase sigue rechazando incluso `get_project` con `You do not have permission to perform this action`. La nueva migración `20261204220000_require_active_subscription_for_premium_media.sql` y la migración previa de derechos `20261204194000_require_resolved_media_rights_notes_for_playback.sql` siguen versionadas en Git, pero **no hay confirmación de que estén aplicadas en la base compartida**.
- La protección de aplicación no reemplaza RLS. No publicar Production ni activar pagos mientras no se restablezca el acceso de migración, se aplique y verifique la política live con roles reales, y haya contenido Premium autorizado de prueba.
- No se creó un deployment nuevo de Vercel para estos commits; Production y su alias siguen sin cambios. No se activaron cobros, llaves Live, DNS, SMTP, importaciones ni tareas programadas.


## Revalidación de membresía Premium y staging — 4 de diciembre de 2026 (última revisión)

- CI **NOIR VAULT CI #1005**, run `47443008037`, commit `5533445042af929c110b2df3008472c438762926`: **SUCCESS**. El job `validate` terminó correctamente. La ejecución incluye el entitlement Premium, la revalidación del reproductor y el filtro final de readiness de Checkout.
- Vercel staging deployment `dpl_8NJtGgnAX2NJWNBj5HEVUDEbCV3L` está **READY**: https://noir-vault-4dns4j0r2-cruzgalindocamiloandres574-8998.vercel.app. Se compiló el commit exacto `5533445`; Next.js compiló, ejecutó lint y comprobación de tipos, generó 29/29 páginas estáticas y preparó las funciones serverless. El build terminó correctamente en 45 segundos.
- Los aliases de staging `noir-vault-cruzgalindocamiloandres574-8998.vercel.app` y `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` están asignados al deployment nuevo `dpl_8NJ...`.
- Verificación explícita del alias productivo: `https://noir-vault-psi.vercel.app` continúa asignado a `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`; no fue promovido ni reasignado. La nueva versión continúa solamente en staging.
- Logs de runtime de staging, últimos 30 minutos, filtrados a warning/error/fatal: sin registros.
- Revisión de la cadena SQL de suscripciones: la política propia `Subscriptions select own` permanece creada por el esquema inicial y se conserva al final de la cadena; una limpieza posterior retira una política heredada de nombre diferente. La prueba de migraciones comprueba expresamente la existencia de la política canónica. No hace falta una migración adicional para restaurarla.
- El conector Supabase sigue devolviendo `You do not have permission to perform this action` al consultar el proyecto o las migraciones. Las migraciones RLS de derechos y Premium están versionadas y probadas en PostgreSQL desechable por CI, pero **no se confirma su aplicación en el proyecto compartido**.
- El catálogo público revisado anteriormente no contiene filas `requires_premium=true`; todavía falta validar el flujo real de un usuario Premium con un título autorizado. También siguen pendientes las pruebas de navegador Android y el registro/confirmación con un correo de prueba real.

**Estado:** el build más reciente de staging ya está READY y CI está verde. Producción sigue bloqueada hasta aplicar y comprobar RLS en Supabase, completar las pruebas reales de autenticación y reproducción, revisar los derechos por título y aprobar el release. No hubo cambios de DNS, alias productivo, pagos, secretos, Cron ni planes contratados; presupuesto adicional: $0.


## Diagnóstico de permisos del conector Supabase — 4 de diciembre de 2026

La conexión permite `list_projects`, `list_organizations` y `get_organization`, pero las operaciones del proyecto/base de datos/migraciones (`get_project`, `list_tables`, `list_extensions`, `list_migrations`, `execute_sql` y `apply_migration`) devuelven `MCP error -32600: You do not have permission to perform this action`. El listado de proyectos confirma que el proyecto `ptnmewlckvgbzfrlvdow` está en estado `ACTIVE_HEALTHY` y pertenece a la organización Free `tldroxjapohphctnnmoy`; no hay indicación de proyecto pausado.

La matriz oficial de permisos para tokens Supabase confirma que:
- `get_project` necesita **Project settings — Read only**.
- `list_tables`, `list_extensions` y `execute_sql` necesitan **Database — Read only**.
- `list_migrations` necesita **Migrations — Read only**.
- `apply_migration` necesita **Migrations — Read and write**.

Referencia oficial: https://supabase.com/docs/guides/platform/personal-access-tokens (sección “MCP tools”). La documentación también aclara que los permisos del token solo reducen lo que ya permite el rol del usuario; no conceden permisos que el usuario no tenga.

**Acción requerida en la cuenta conectada:** desde Supabase → Account → Access Tokens, revisar/crear un token limitado a este proyecto con Project settings Read, Database Read y Migrations Read and write; luego volver a autorizar/reconectar Supabase en ChatGPT con esos permisos. No copiar el token, claves, contraseña de base de datos ni secretos al chat. Si el rol del miembro no admite esos permisos, un propietario de la organización debe conceder el acceso apropiado. No es necesario habilitar Billing ni contratar un plan.

Tras reconectar, orden de verificación: `get_project` → `list_migrations` → `list_tables` / consulta de solo lectura → revisar qué migraciones ya están aplicadas → aplicar únicamente las pendientes, una por una → comprobar RLS con los roles anon/authenticated/admin y ejecutar Advisors. No aplicar a ciegas ni duplicar migraciones.

Este diagnóstico no altera el bloqueo de Producción: las dos migraciones RLS de derechos y Premium siguen sin confirmación live. Staging permanece READY en `dpl_8NJtGgnAX2NJWNBj5HEVUDEbCV3L`, commit `5533445042af929c110b2df3008472c438762926`. Producción y su alias no se modificaron; Stripe Live sigue apagado y el presupuesto permanece en $0.


## Protección CSRF del cierre de sesión y validación del staging — 4/5 de diciembre de 2026

- Se detectó que `POST /auth/logout` dependía solo de la cookie de sesión y no verificaba el origen del navegador. Aunque el impacto era limitado a forzar un cierre de sesión, la ruta ahora exige `isSameOriginWrite` antes de llamar a `signOut()`. Las solicitudes sin origen, con origen nulo, malformado o ajeno reciben HTTP 403; los errores de cierre de sesión responden HTTP 503; todas las respuestas son `private, no-store`. El formulario de cuenta ya utiliza POST al mismo origen.
- Commit de código: `37514e6c1a37b09de516c277105e7632013a2842` (`fix: protect logout from cross-origin requests`). Se reutiliza `lib/same-origin-write.ts`, cuya suite cubre origen exacto, orígenes externos, valores ausentes/malformados, paths/query en Origin y variaciones de esquema/puerto.
- **GitHub Actions NOIR VAULT CI #1006**, run `47460972238`: **SUCCESS** en el commit anterior. El job `validate` terminó correctamente; build/TypeScript, cadena completa de migraciones en PostgreSQL desechable, pruebas Postgres/PostgREST, lint y todas las suites de autenticación, derechos, Premium, medios, catálogo e importadores pasaron.
- **Vercel staging** deployment `dpl_14kzRjWLthTkNveCV1gfKCeKMTfc` está **READY**: https://noir-vault-dz90vibzy-cruzgalindocamiloandres574-8998.vercel.app. El build de Next.js compiló, pasó lint y tipos, generó 29/29 páginas estáticas y preparó las funciones serverless. La tabla de rutas del build incluye `/auth/logout`, `/auth/confirm`, `/registro`, `/confirmar-correo` y `/api/catalog`.
- Los dos aliases de staging (`noir-vault-cruzgalindocamiloandres574-8998.vercel.app` y `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app`) apuntan al nuevo deployment `dpl_14kz...`. El alias productivo `noir-vault-psi.vercel.app` sigue asignado a `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`; no se ha movido ni promovido la Producción.
- Logs de runtime warning/error/fatal del staging, en la ventana de 30 minutos revisada: sin registros. La comprobación HTTP directa desde el entorno de trabajo no estuvo disponible por resolución DNS; el estado READY, build y tabla de rutas se verificaron mediante Vercel. Esto no sustituye pruebas de navegador ni cierre de sesión con una cuenta real.
- Último intento de lectura Supabase (4/5 dic.): `get_project` sigue rechazado por `MCP error -32600: You do not have permission to perform this action`. El diagnóstico documentado de scopes continúa vigente. No se aplicaron migraciones RLS al proyecto compartido.

**Estado de salida:** la corrección CSRF de logout está en `main`, CI #1006 verde y staging READY. Producción continúa bloqueada por RLS live no aplicado/verificado, prueba real de correo, prueba de reproducción en Android, derechos territoriales por título y prueba Premium real. No modificar dominio, producción, claves Live ni cobros; gastos adicionales $0.


## Protección del destino interno del cron LibriVox — 4/5 de diciembre de 2026

- Se corrigió `app/api/catalog/sync/librivox/route.ts`: la llamada servidor-a-servidor ya no construye el destino con `request.url` (Host de la solicitud entrante). El destino ahora se resuelve desde `VERCEL_URL` de la plataforma y, si no existe, desde un `NEXT_PUBLIC_SITE_URL` explícito y validado; se rechazan destinos remotos HTTP, URLs con credenciales, rutas, queries o hosts malformados. Si no hay origen confiable, la ruta falla cerrada con HTTP 503 antes de enviar el bearer del cron.
- Se añadió `lib/internal-site-origin.ts` y su suite `lib/internal-site-origin.test.ts`, con cinco casos que cubren host de despliegue, entradas URL/credenciales manipuladas, fallback HTTPS, HTTP solo local y configuración ausente. El nuevo script se incorpora a CI.
- Commit validado: `076a1e0640562eeec376a7345092a933a78397db` (`ci: validate trusted internal deployment origin`). GitHub Actions CI #1011, run `47461426023`: **SUCCESS**; build/TypeScript, lint, cadena de migraciones de PostgreSQL desechable y todas las suites del job finalizaron correctamente, incluida la prueba nueva.
- Vercel staging: deployment `dpl_58psQnWoFeB3SYXAgenjetvsLe9J`, **READY**, URL https://noir-vault-ce4x3fjzd-cruzgalindocamiloandres574-8998.vercel.app. Los aliases `noir-vault-cruzgalindocamiloandres574-8998.vercel.app` y `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` apuntan a este deployment. Build de Next.js compilado, lint y tipos correctos, 29/29 páginas estáticas y funciones serverless generadas.
- Los logs runtime de este deployment para la última ventana de 30 minutos no devolvieron registros warning/error/fatal. No se pudo completar smoke test HTTP desde el entorno de trabajo: la herramienta web no accedió al hostname y la resolución DNS local falló. Esto no sustituye una comprobación desde navegador Android ni un recorrido autenticado.
- Se comprobó por lectura de solo metadatos que el proyecto Supabase `ptnmewclkvgbzfrlvdow` sigue en estado `ACTIVE_HEALTHY`; no se ejecutaron migraciones ni escrituras en la base. El conector sigue sin permisos para leer esquema/migraciones o aplicar las dos políticas RLS pendientes.
- El deployment fue creado con destino **staging**. No se promovió a Production, no se cambiaron dominios ni Cron, no se habilitó Stripe Live ni se contrató ningún servicio.

**Estado de salida:** seguridad del destino interno de LibriVox integrada, CI #1011 verde y staging READY. Permanecen pendientes la prueba HTTP/navegador desde un dispositivo real, pruebas reales de autenticación/correo, RLS live, derechos por título y reproducción completa. NOIR VAULT continúa en preparación; no declarar lista para lanzamiento.


## Corrección de enlaces de autenticación en Preview — 5 de diciembre de 2026

- Auditoría de variables Vercel (sin descifrar secretos): `NEXT_PUBLIC_SITE_URL` general estaba configurada para Production, Preview y Development con el valor `https://noir-vault-psi.vercel.app`. El alias de Producción todavía apunta al deployment antiguo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, por lo que registro, reenvío de confirmación y recuperación iniciados en Preview podían generar enlaces que regresaran a una versión sin el flujo nuevo de confirmación. Una variable de Preview específica para `main` no se puede crear porque `main` es la rama de Producción de Vercel.
- Corrección en código: los tres flujos construyen `/auth/confirm` desde `window.location.origin` (el origen real donde el usuario inició la operación), sin confiar en la URL canónica general de otra implementación. Nuevo helper `lib/supabase/auth-callback-url.ts` valida HTTPS, permite HTTP solo en localhost y rechaza credenciales y redirecciones externas/protocol-relative.
- Se añadieron cinco pruebas en `lib/supabase/auth-callback-url.test.ts` y el paso correspondiente a CI. Commit de código/CI: `4d6d5146735e020a21ba0bdb82a1bc4eb3d5f809`. GitHub Actions CI #1012, run `47462129229`: **SUCCESS**, incluyendo build/TypeScript, lint, pruebas de migraciones Postgres y la nueva suite de callback.
- Vercel staging: deployment `dpl_2v1f19Si6PoYd5a9SBdo4edPkc7E`, **READY**, URL https://noir-vault-j9gkgj4fd-cruzgalindocamiloandres574-8998.vercel.app. Alias de staging `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` apunta a este deployment. Build de Next.js compilado, lint/tipos correctos, 29/29 páginas generadas y funciones serverless creadas.
- Verificación de aliases después del despliegue: `noir-vault-psi.vercel.app` sigue asignado al deployment antiguo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`; `noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app` apunta al nuevo staging `dpl_2v1f19Si6PoYd5a9SBdo4edPkc7E`. No se promovió a Producción.
- Logs de runtime de staging en la ventana revisada: no se encontraron warning/error/fatal. No se completó una prueba real de entrega/consumo de correo ni la validación de allowlist de Redirect URLs de Supabase; el conector Supabase sigue sin permiso para leer/configurar Auth. El flujo queda corregido en código, pero la prueba de correo real sigue pendiente hasta recuperar acceso a la configuración Auth y probar con una cuenta autorizada.
- No se modificaron variables de entorno ni secretos en Vercel, no se cambiaron DNS, no se aplicaron migraciones en la base compartida y no se habilitó Stripe Live. Cero gastos.

**Estado de salida:** la ruta de correo ahora se mantiene en el deployment desde el que se solicitó. CI #1012 verde y staging READY. Siguen pendientes: allowlist Auth/entrega real de correo, prueba HTTP/navegador real, permisos para aplicar RLS, revisión de derechos por título y pruebas de reproducción real. No declarar NOIR VAULT lista para lanzamiento público.

## Diagnóstico seguro de sincronización del catálogo — 5 de diciembre de 2026

- **Aviso histórico:** Vercel registró un fallo aislado `Open catalog sync failed` en `/api/catalog/sync`, asociado al deployment de Producción `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` (commit `731e51c96796c1b05ff767847d18f33543789b79`). El registro disponible solo decía `Bad Request`; no permitía identificar con certeza si el rechazo provenía de Wikidata, PostgREST u otra dependencia. No se forzó una sincronización para reproducirlo porque esa ruta escribe en el catálogo productivo.
- **Mejora en staging:** se añadió `lib/catalog-sync-error.ts` para registrar la fuente de importación (`wikidata` o `librivox`), tipo de error, código estructurado y estado HTTP cuando estén disponibles. El mensaje queda limitado y se eliminan tokens Bearer y parámetros de consulta sensibles antes de registrar. La respuesta de error incluye solo fuente y mensaje saneado.
- **Pruebas:** `lib/catalog-sync-error.test.ts` cubre fuente/código/HTTP, redacción de credenciales, objetos de error desconocidos y valores de error no estándar. Se añadió `test:catalog-sync-error` y su paso correspondiente en CI.
- **CI:** ejecución #1052, run `47545858323`, commit `bff1987978ef0ddbf8da85d11494da9b6c0b542a`, terminó **SUCCESS**. Build/TypeScript, lint y las pruebas de seguridad, catálogo, reproductor y diagnóstico pasaron. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47545858323
- **Preview actualizado:** deployment `dpl_BVCXaoz23CkUyxXcWsJdntDoCxaB`, estado **READY**, commit `bff1987978ef0ddbf8da85d11494da9b6c0b542a`; alias de staging reasignado a este deployment. URL https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app. El nuevo build generó 29/29 páginas y sus funciones serverless.
- **Prueba HTTP del nuevo Preview:** `/api/catalog?page=1` responde 200 con 10 fichas (6 disponibles y 4 pendientes); `playback=pending` responde 200 con cuatro fichas. Las rutas `/api/catalog/sync` y `/api/catalog/sync/librivox` responden 401 a llamadas anónimas, como exige la autorización. `/api/checkout` responde 503 intencionalmente porque no hay catálogo Premium habilitado con derechos verificados. Logs de runtime de 15 minutos del nuevo deployment: sin registros `error`, `warning` o `fatal`.
- **Límite de la corrección:** esta mejora hace que el próximo fallo del importador sea diagnosticable; no demuestra que el fallo histórico de Producción haya sido resuelto ni que se haya identificado su causa. La rama `main`, el alias de Producción, las variables, las credenciales y la base productiva no se modificaron.

**Resultado:** el cambio de diagnóstico está aprobado por CI y desplegado en Preview. La causa del aviso histórico queda pendiente de una ejecución autorizada y observación segura en su entorno; no se debe provocar una importación productiva solo para probar.

## Diagnóstico y mensajes claros para el SMTP de Supabase Free — 5 de diciembre de 2026

- **Hallazgo de configuración:** el proyecto de pruebas `noir-vault-staging` es un proyecto Free nuevo y usa el SMTP predeterminado de Supabase. La guía vigente de Supabase limita ese servicio a direcciones de miembros de la organización, a 2 correos por hora por proyecto y sin SLA; además, desde el 3 de junio de 2026, los proyectos Free nuevos que usan ese SMTP no pueden editar plantillas. El correo predeterminado debe permanecer sin cambios. Referencias oficiales: https://supabase.com/docs/guides/auth/auth-smtp, https://supabase.com/docs/guides/auth/testing-auth-flows y https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier.
- **Flujo verificado en el código:** registro, reenvío y recuperación usan `emailRedirectTo` hacia `/auth/confirm?next=...`, validado en la allowlist de Supabase. `/auth/callback` queda como ruta OAuth/compatibilidad; no es el callback de registro.
- **Corrección de UX:** se añadió `lib/supabase/auth-email-error.ts` y cuatro pruebas que distinguen `email_address_not_authorized` y `over_email_send_rate_limit`, además de respuestas antiguas basadas solo en mensaje. Registro, reenvío y recuperación muestran instrucciones en español cuando el SMTP integrado rechaza el destinatario o se alcanza el límite. Otros errores mantienen su mensaje alternativo.
- **Guía manual corregida:** `docs/STAGING_HANDOFF.md` ya indica no editar “Confirm signup”, usar solo un correo que pertenezca a un miembro del equipo para probar, no exceder el límite de 2 correos/hora y comprobar `/auth/confirm`. `docs/SUPABASE_EMAIL_CONFIRMATION_SETUP.md` ahora identifica el proyecto staging aislado con su referencia correcta.
- **CI:** run #1059, `47546624793`, commit `2eb17c70ca3b3e0b6645a3219ff6ee36d7884874`, terminó **SUCCESS**. TypeScript/build, lint y `test:auth-email-error` pasaron junto con las demás suites del workflow. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47546624793.
- **Preview:** deployment `dpl_DRANYRyUADyhfTi3MARmGdqPH1Ko`, estado **READY**, commit `3013a576444ed083694de0cd30f47c05dc9d01bb`; alias de staging asignado a este deployment. URL https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app. Build completó 29/29 páginas y las funciones serverless.
- **Smoke HTTP:** `/`, `/registro`, `/login`, `/confirmar-correo`, `/recuperar` y `/restablecer` responden HTTP 200. `/api/catalog?page=1` responde 200 con 10 fichas (6 disponibles y 4 pendientes); `playback=pending` responde 200 con cuatro fichas. Los dos endpoints de sincronización responden 401 a solicitudes anónimas. Checkout devuelve 503 intencionalmente porque todavía no hay biblioteca Premium verificada. Los logs recientes del deployment no muestran `error`, `warning` ni `fatal`.
- **Límites:** no se envió correo real ni se creó una cuenta. La confirmación real sigue pendiente de configurar Site URL/Redirect URLs en el dashboard de Supabase y probar con una dirección miembro de la organización. No modificar la plantilla de correo del SMTP predeterminado. Production alias sigue sin cambios.
- **Límite de lanzamiento:** el SMTP integrado no permite registro público con direcciones arbitrarias. Antes del lanzamiento público habrá que elegir y configurar un SMTP propio o un Auth Send Email Hook después de revisar sus términos y coste. No se añadió proveedor ni clave, no se enviaron correos y no se generó ningún gasto. Stripe Live y Producción siguen sin cambios.

**Resultado:** el flujo de autenticación de staging ahora comunica las restricciones reales del plan Free y la documentación ya no pide un paso imposible de completar con el SMTP predeterminado.

## Auditoría de solo lectura de RLS, políticas y funciones — staging — 5 de diciembre de 2026

- Proyecto comprobado: `noir-vault-staging` (`pyytoowwcmedwepwksqp`), estado `ACTIVE_HEALTHY`, Postgres 17.12, región `sa-east-1`.
- **RLS:** las siete tablas del esquema `public` tienen RLS habilitado: `catalog_import_state` (2 políticas), `checkout_attempts` (3), `movies` (9), `profiles` (2), `subscriptions` (1), `user_library` (3) y `watch_progress` (4). Ninguna tabla aparece sin política; no se activó `FORCE ROW LEVEL SECURITY`.
- **Permisos de navegador:** `anon` tiene solo SELECT a nivel de tabla en `movies`; `authenticated` dispone de los permisos usados por la aplicación, sujetos a las políticas RLS. Las políticas observadas limitan perfiles, biblioteca, progreso y suscripciones a su propietario; las operaciones administrativas de catálogo e importación requieren `private.is_admin()`. Las políticas restrictivas del catálogo exigen evidencia de reutilización comercial para medios reproducibles y membresía activa para medios Premium.
- **Permisos de servidor:** `service_role` no tiene grants a nivel de tabla en `user_library` ni `watch_progress`. Sus permisos a nivel de tabla quedan acotados a lectura/escritura necesaria de catálogo, checkpoints y suscripciones, y eliminación de intentos de checkout; la lectura de esos intentos y de perfiles continúa limitada por columnas como estaba validado en las pruebas de la migración de mínimo privilegio.
- **Funciones privilegiadas:** las únicas funciones SECURITY DEFINER identificadas en `public`/`private` fueron `private.is_admin()` y `public.handle_new_user()`. Ambas fijan `search_path` vacío y usan nombres cualificados; `anon` no puede ejecutarlas. `authenticated` puede consultar el helper booleano `private.is_admin()`, pero no ejecutar el trigger `public.handle_new_user()`. `public.acquire_checkout_attempt()` es SECURITY INVOKER y también fija `search_path` vacío.
- **Advisors:** Supabase Issues devolvió cero findings de seguridad y cero de salud. Performance Advisor informó ocho índices sin uso en la base pequeña de staging (solo severidad informativa); no se eliminaron porque el tráfico de prueba no permite concluir que sobren.
- **Alcance:** todas las consultas fueron SELECT de solo lectura en la base de staging. No se cambió esquema, grants, políticas, datos, proyecto compartido ni Producción. Esta auditoría no certifica la base productiva original, cuyo acceso sigue pendiente de permisos.

**Resultado:** el estado real de staging coincide con las protecciones validadas en CI: RLS en 7/7 tablas, separación de propietarios, helper administrativo con search_path fijado y privilegios limitados de servidor. Los ocho índices informativos quedan para revisión después de obtener uso real.

## Aviso previo de autenticación en registro y despliegue staging — 5 de diciembre de 2026

- **UI de registro:** el formulario muestra antes de enviar el alta un aviso visible sobre las restricciones reales del SMTP predeterminado: solo direcciones de miembros del equipo de Supabase y 2 correos por hora por proyecto. Indica que el registro público se habilitará cuando exista un proveedor de correo propio.
- **Prueba adicional:** `lib/supabase/auth-email-error.test.ts` ahora valida también la existencia del aviso preventivo; total cinco pruebas sobre restricciones y mensajes de SMTP. `app/registro/page.tsx` consume el aviso desde el helper compartido.
- **CI:** ejecución #1062, run `47547111041`, commit `66ddd5d016ed3d5839b1da0a8500bbef3759cbd8`, terminó **SUCCESS**. Build/TypeScript, lint, PostgreSQL/PostgREST y todas las suites finalizaron correctamente. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47547111041.
- **Deployment final de staging:** `dpl_C6fkC7Zea7S83i9enkbKnKxT3bXt`, estado **READY**, commit `66ddd5d016ed3d5839b1da0a8500bbef3759cbd8`; alias `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` reasignado a este deployment. URL: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app. El build terminó correctamente y generó 29/29 páginas y las funciones serverless.
- **Comprobación real del aviso:** `/registro` devuelve HTTP 200 y el HTML servido contiene “AVISO DE PRUEBAS” y “2 correos por hora”. `/login` y `/recuperar` también responden HTTP 200. `/api/catalog?page=1` devuelve 10 fichas: 6 disponibles y 4 pendientes; `playback=pending` devuelve cuatro pendientes.
- **Estado de seguridad observado:** Advisors de Supabase staging reportan cero hallazgos de seguridad y cero de salud. La auditoría SQL de solo lectura confirma RLS activo en las siete tablas públicas, políticas por propietario y ausencia de ejecución anónima de funciones privilegiadas. Ocho índices sin uso son solo informativos; no se eliminaron.
- **Producción:** alias `noir-vault-psi.vercel.app` continúa apuntando a `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`; no se movió el alias, no hubo promoción, cambios DNS, variables o secretos. Stripe Live continúa apagado y no se generaron cargos.
- **Pendiente fuera de automatización:** no se envió ningún correo real ni se creó cuenta. Site URL/Redirect URLs de Supabase y una prueba real con correo de miembro del equipo siguen pendientes. La reproducción completa en Android aún requiere una sesión real en el dispositivo. Checkout permanece cerrado porque no existe aún catálogo Premium con derechos contractuales.

**Resultado:** aviso de registro desplegado y comprobado desde el HTML real de Preview, CI #1062 verde, staging READY. No equivale a habilitar registros públicos ni a declarar el servicio listo para lanzamiento comercial.

## Retención explícita de Tears of Steel hasta completar derechos — 5 de diciembre de 2026

- **Hallazgo:** el registro de `TEARS OF STEEL` seguía con `published=true` y `status=available`, pese a no tener fundamento ni evidencia de reutilización comercial. La API pública ya lo ocultaba correctamente por las políticas restrictivas de derechos, pero la administración podía mostrarlo como publicado/disponible. El registro causaba la diferencia entre el inventario SQL disponible (7) y el catálogo público visible (6).
- **Corrección de datos staging:** se aplicó `hold_tears_of_steel_for_rights_review` en `noir-vault-staging` (`pyytoowwcmedwepwksqp`). El registro queda `published=false`, `status=soon`, `requires_premium=false`, licencia `Pendiente de verificación`; se eliminaron `video_url`, `fallback_video_url`, `audio_url` y pistas de audio del registro. La URL original se conserva en `content_metadata.rights_review_video_source_url` solo como referencia privada para la revisión. Se guardaron notas explícitas sobre la revisión pendiente de banda sonora/música e imagen/performances. No se alteró el resto del catálogo.
- **Migración reproducible:** `supabase/migrations/20261205172547_hold_tears_of_steel_for_rights_review.sql`. Actualiza el registro solo cuando no cumple la comprobación documental completa; no toca títulos que ya tengan permiso comercial, fundamento, licencia, evidencia HTTPS y ausencia de notas de revisión.
- **Regresión CI:** `scripts/test-initial-migration-order.sh` ahora crea un Tears of Steel legado como disponible, ejecuta la migración dos veces y verifica que el título siga oculto, no Premium y sin fuente reproducible, conservando la URL original únicamente como evidencia de revisión. La cadena de migraciones y la prueba de idempotencia finalizaron correctamente.
- **CI:** GitHub Actions #1064, run `47547776616`, commit `7a7110e5d19f8a978e5b09fa4ee9de474f9f5d84`, terminó **SUCCESS**. Build/TypeScript, SQL/PostgreSQL, PostgREST, lint y todas las suites del workflow pasaron. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47547776616.
- **Historial de migraciones:** Supabase registró la versión `20261205172547` como `hold_tears_of_steel_for_rights_review`. El archivo local se renombró para coincidir exactamente con ese identificador. CI #1067, run `47548141604`, commit `9c587808db978184e7d5db848b6eae8a5aa53675`, terminó **SUCCESS** tras validar nuevamente toda la cadena SQL y el test de idempotencia. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47548141604.
- **Preview final:** deployment `dpl_EfNy5xpg6XmpWj4FpGxajabmPTVE`, estado **READY**, commit `c6dcce3e90dda9a29c5354f87c4b974e5f043dd6`; alias de staging reasignado al deployment. Build completó 29/29 páginas y funciones serverless. URL https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app.
- **Verificación real:** consulta SQL devuelve 6 títulos publicados/disponibles, 4 publicados con fuente pendiente y 1 registro retenido/no publicado. La API `/api/catalog?page=1` devuelve exactamente los 6 medios autorizados y las cuatro fichas pendientes; `playback=pending` devuelve solo esos cuatro registros y no contiene Tears of Steel. `/registro` responde 200 y el HTML contiene el aviso previo sobre los límites del SMTP. Checkout continúa en HTTP 503 de forma intencional por falta de catálogo Premium. Los logs recientes del deployment no devolvieron warnings/errors/fatals.
- **Producción:** el alias `noir-vault-psi.vercel.app` sigue apuntando a `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`. No hubo promoción ni cambios de base, dominio o Stripe Live.

**Resultado:** la diferencia de inventario quedó resuelta en staging (7 → 6 reproducibles públicamente); Tears of Steel no puede aparecer como disponible ni reproducirse desde la plataforma hasta completar la revisión de todos sus derechos. El servicio sigue en pruebas y no está listo para ventas públicas.



## Bloqueo administrativo de Premium con derechos pendientes — 5 de diciembre de 2026

- **Corrección:** el panel de administración ahora reutiliza `hasSafePremiumPlayback()` al evaluar si un registro puede marcarse como NOIR PREMIUM. La acción queda bloqueada si existen `rights_review_note` o `commercial_reuse_review_note` sin resolver, además de exigir publicación, estado disponible, fuente multimedia compatible, permiso comercial, fundamento de derechos, licencia y evidencia HTTPS.
- **Mensajes:** el bloqueo explica que hacen falta una fuente multimedia segura, evidencia completa y ausencia de revisiones pendientes.
- **Commit:** `ace35fbd68ca394045e2bc361f3a26d0276b5784` — `fix(admin): block premium while rights review is unresolved`.
- **CI:** GitHub Actions #1068, run `47567299394`, terminó **SUCCESS**. Compilación, TypeScript, lint y todas las pruebas del workflow pasaron, incluida la suite `Test Premium playback readiness allowlist`. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47567299394
- **Preview:** deployment `dpl_7uUNifzC1U6bRqBoSQ4rB49XFUCo`, estado **READY**, URL https://noir-vault-b8lcqunio-cruzgalindocamiloandres574-8998.vercel.app. El alias estable de staging `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` quedó asociado a este deployment. El build completó la compilación Next.js, lint y tipos, generó 29/29 páginas estáticas y creó las funciones serverless.
- **Smoke HTTP sobre el alias estable de staging:** `/`, `/registro`, `/login` y `/recuperar` responden 200. El HTML de registro contiene el aviso de pruebas y el límite de 2 correos por hora del SMTP Free. `/api/catalog?page=1` responde 200 con 10 registros: 6 disponibles y 4 pendientes; `playback=pending` responde 200 con los cuatro registros pendientes (Agent 327, Cosmos Laundromat, Caminandes y Elephants Dream). Ninguna respuesta contiene Tears of Steel. `/api/checkout` responde 503 de forma deliberada porque no existe biblioteca Premium verificada.
- **Producción:** consulta de solo lectura confirma que `noir-vault-psi.vercel.app` sigue asociado al deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` (commit `731e51c96796c1b05ff767847d18f33543789b79`). No se promovió el Preview, ni se modificó DNS, variables, secretos, Supabase Production o Stripe Live.

**Resultado:** el panel ya no puede habilitar Premium para fichas con notas de derechos pendientes. Código aprobado por CI y desplegado en Preview. La verificación HTTP no sustituye la prueba real de interacción en Android, reproducción sostenida de cada archivo ni el proceso contractual de licencias; NOIR VAULT sigue sin estar listo para vender suscripciones.


## Validación de URLs externas en administración y smoke test del Preview — 6 de diciembre de 2026

- **Corrección:** el formulario de administración valida los enlaces del lector/fuente y la evidencia de derechos mediante validadores HTTPS de host público. Rechaza IP directas, localhost, intranet y puertos explícitos antes de guardar. Se conserva la validación de vídeo/audio y reproductores embebidos.
- **Commit de aplicación:** `7b2a5cc7f3bba795e5ed73a18d6e76bac8b5eb49` — `fix: validate public reader and rights evidence URLs in admin`, rama `staging/noir-vault`.
- **CI:** GitHub Actions #1101, run `47601489503`, terminó **SUCCESS**. Pasaron build/TypeScript, lint, validación de migraciones y todas las pruebas automatizadas del workflow, incluidas URL de evidencia pública, elegibilidad Premium y protección de sincronización.
- **Preview:** deployment `dpl_FNMUAgzYg87i6pkxUZmeYe3CuKJQ`, estado **READY**, URL https://noir-vault-mkjb676oy-cruzgalindocamiloandres574-8998.vercel.app. El alias estable de staging `noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app` apunta a este deployment. No se promovió a Producción.
- **Smoke HTTP:** `/`, `/registro`, `/login`, `/recuperar`, `/confirmar-correo`, `/restablecer` y `/admin` responden HTTP 200. La respuesta 200 de `/admin` solo confirma que sirve la página cliente; la autorización real depende de sesión/rol de Supabase y RLS, y no se probó con una cuenta administradora real. `/api/catalog?page=1` responde 200 con 10 registros: 6 disponibles y 4 pendientes. `/api/catalog/sync` y `/api/catalog/sync/librivox` responden 401 sin autorización, comportamiento esperado. `/api/checkout` responde 503 deliberadamente porque no hay catálogo Premium verificado.
- **Runtime:** no se encontraron logs de error, warning o fatal en la ventana de 30 minutos consultada para el deployment.
- **Límites de la prueba:** el catálogo continúa siendo pequeño (6 disponibles y 4 pendientes); no se confirmó reproducción sostenida, búsqueda de posición ni compatibilidad de rangos HTTP en Android. Las páginas de autenticación responden, pero no se ejecutó una confirmación real por correo.
- **Guardas:** Producción, Supabase Production, DNS, secretos y Stripe Live permanecen sin cambios. No se generaron costes ni cobros.

**Resultado:** la corrección administrativa está aprobada por CI y desplegada en Preview; el smoke test HTTP básico es satisfactorio. NOIR VAULT continúa en staging y no está listo para comercializar suscripciones hasta completar pruebas reales de autenticación y reproducción, catálogo/licencias y revisión de Producción.


## Diagnóstico de fuentes de reproducción y flujo de autenticación — 6 de diciembre de 2026

- **Consulta de solo lectura en Supabase Staging** (pyytoowwcmedwepwksqp): 10 fichas publicadas en total; 6 disponibles y 4 pendientes. Las seis disponibles (Big Buck Bunny, Coffee Run, Glass Half, Sintel, Spring y Sprite Fright) tienen URL de vídeo directa HTTPS con extensión MP4 en video.blender.org. Coffee Run y Glass Half tienen además una URL de respaldo; las otras cuatro no.
- **Revisión de campos de derechos en Staging:** las seis fichas disponibles declaran licencia Creative Commons (CC BY 1.0, 3.0 o 4.0), permiso comercial, fundamento escrito de al menos 40 caracteres y evidencia de derechos registrada. Esta consulta solo confirma que los campos existen; no constituye auditoría jurídica independiente de cada archivo, música, voces, traducción, subtítulos, territorio y atribuciones.
- **Límite de comprobación técnica:** el lector web de esta sesión no pudo abrir el MP4 de Big Buck Bunny en el host externo. Por tanto no se verificaron respuesta HTTP del proveedor, MIME real, solicitudes de rango 206 Partial Content, duración completa, búsqueda temporal ni reproducción sostenida en Android. No se alteraron URLs ni se añadieron fuentes alternativas inventadas.
- **Revisión del reproductor:** el frontend utiliza el elemento HTML5 video, eventos de carga/reproducción/error, guardado de progreso y selección de fallback cuando existe una segunda fuente. No hay proxy de streaming propio en el código revisado; la entrega depende del host de cada archivo.
- **Revisión del callback de autenticación:** /auth/confirm intercambia códigos PKCE y evita consumir token_hash en GET; el token de confirmación se verifica mediante POST del mismo origen después de la interacción del usuario. El registro y recuperación construyen el callback usando el origen actual y restringen la ruta de retorno. Las rutas responden HTTP 200, pero no se hizo una confirmación real por correo ni se cambió la configuración de Auth del proyecto.
- **Bloqueos restantes:** configurar manualmente Site URL y Redirect URLs de Supabase Staging, probar el correo con una cuenta de prueba autorizada y comprobar el MP4 en navegador Android con una sesión real. El SMTP integrado gratuito tiene límites y no se ha contratado un proveedor alternativo.
- **Seguridad/costes:** solo se ejecutaron lecturas y revisiones de código; no se modificaron filas, claves, configuración Auth, Producción, DNS ni Stripe Live. No se incurrió en gastos.

**Resultado:** los registros y la lógica de la aplicación están preparados para intentar reproducción directa, pero el proveedor de vídeo y el comportamiento real del dispositivo siguen sin verificarse. El flujo de callback tiene defensas en el código, aunque la entrega efectiva del correo y la allowlist del proyecto siguen pendientes.

## Integración del reproductor oficial Blender Video — 6 de diciembre de 2026

- **Compatibilidad añadida en la rama de Staging:** `lib/safe-external-embed.ts` admite ahora exclusivamente el host `video.blender.org` y rutas de inserción PeerTube `/videos/embed/<id>`, manteniendo HTTPS obligatorio y rechazo de puertos explícitos, credenciales, fragmentos y dominios impostores. Se añadieron pruebas positivas y negativas en `lib/safe-external-embed.test.ts`.
- **Catálogo:** el filtro de `app/api/catalog/route.ts` ahora considera las rutas oficiales de inserción Blender Video. El panel de administración informa que ese proveedor está permitido.
- **Datos de Staging:** Big Buck Bunny y Sintel dejaron de usar sus MP4 antiguos y ahora usan sus reproductores oficiales PeerTube. Las fichas siguen publicadas y disponibles. Se conservaron las licencias CC BY 3.0, la evidencia/fundamentos registrados y las atribuciones existentes. No se modificaron otras fichas ni Producción.
- **Verificación HTTP:** el build Preview de Vercel para el commit `19d45b09d1e87c16bcc1e4c38e8ccc33c9ae3990` finalizó READY. Next.js compiló correctamente y completó lint y comprobaciones de tipos. El alias estable de Staging apunta a este deployment. Las peticiones `/api/catalog?page=1` y las fichas individuales de Big Buck Bunny y Sintel devolvieron HTTP 200; la respuesta pública incluye los dos campos `external_embed_url` con rutas esperadas.
- **Límites:** la herramienta web no pudo cargar directamente las rutas `/videos/embed/`; las páginas oficiales `/w/<shortUUID>` sí identifican los dos vídeos. No se pudo ejecutar el reproductor JavaScript del proveedor ni probar reproducción completa, avance, audio, subtítulos o comportamiento real en Android. Tampoco se confirmó el resultado de una prueba manual del usuario.
- **Criterio de lanzamiento:** los dos títulos pueden abrir un embed oficial dentro de NOIR VAULT, sujeto a disponibilidad de Blender Video y a que el navegador del usuario permita el reproductor. El resto de fuentes directas del catálogo sigue sin una prueba completa de HTTP Range y reproducción móvil. No se habilita checkout ni se declara listo para comercialización.
- **Costes y alcance:** solo Staging y la rama `staging/noir-vault` fueron modificados. No se tocó Supabase Production, Vercel Production, DNS, Stripe Live ni servicios de pago; no se añadieron costes.

## Catálogo Blender embebido y validación de Staging — 6 de diciembre de 2026

- **Seis reproductores oficiales integrados:** Big Buck Bunny, Sintel, Coffee Run, Glass Half, Spring y Sprite Fright usan ahora el endpoint de inserción de Blender Video / PeerTube dentro de la ficha de NOIR VAULT. Para los cuatro últimos se retiraron las URLs MP4 directas del campo reproducible y se registraron sus páginas oficiales `/w/<shortUUID>` como fuente de catálogo.
- **Licencias corregidas/verificadas en páginas oficiales de Blender Studio:** Coffee Run CC BY 4.0; Glass Half CC BY 3.0; Spring CC BY 4.0; Sprite Fright CC BY 1.0. Glass Half se corrigió desde CC BY 4.0 a CC BY 3.0, actualizando `license`, `license_basis`, `license_url`, `source_page_url` y `rights_evidence_url`. Las atribuciones existentes se conservaron o se alinearon con Blender Foundation. Big Buck Bunny y Sintel mantienen CC BY 3.0.
- **Validación pública en Staging:** `/api/catalog?page=1` responde HTTP 200 y devuelve 10 fichas publicadas: 6 disponibles y 4 pendientes. Los seis endpoints de ficha individuales responden HTTP 200; los seis devuelven `external_embed_url` bajo `https://video.blender.org/videos/embed/` y no entregan MP4 directos en esos registros. El catálogo continúa deliberadamente sin publicar Agent 327, Cosmos Laundromat, Caminandes y Elephants Dream hasta verificar fuente y derechos.
- **Pruebas automatizadas:** GitHub Actions CI #1106 (commit `075e6d7a43a3cfd975a667f68754f47174f2ef21`) y CI #1107 (commit `a6689ac83a9b94f9bcd09be407b527f05b455b82`) finalizaron SUCCESS. #1107 ejecutó compilación, verificación de tipos, lint y todas las pruebas, incluida la aceptación de los seis IDs activos de Blender y el rechazo de URLs de embed no autorizadas.
- **Vercel Staging:** deployment `dpl_B6RjXQVmHkbgX8YwrxREdjuj16Ur`, commit de aplicación `075e6d7a43a3cfd975a667f68754f47174f2ef21`, estado READY; el alias estable de Staging apunta a ese deployment. El commit `a6689ac` solo amplía las pruebas automatizadas y no cambia el runtime de la aplicación.
- **Seguridad:** Supabase Staging devuelve cero hallazgos en la revisión de seguridad; RLS permanece activo en las tablas públicas de la aplicación. La comprobación de seguridad de Supabase Production no está autorizada por la conexión actual, por lo que Producción no se declara auditada.
- **Importación y catálogo ampliado:** `catalog_import_state` no tiene todavía filas para Wikidata o LibriVox; las importaciones no se han iniciado en Staging. Wikidata crea fichas sin vídeo y las deja pendientes de verificación de reproducción/derechos. LibriVox se limita a fichas y enlaces externos; su código mantiene deshabilitada la reproducción directa hasta revisar en Colombia los derechos del texto y de la grabación.
- **Pruebas manuales pendientes:** no se ha ejecutado una sesión real de reproducción en Android para confirmar carga del iframe, continuidad, audio y avance. Tampoco se ha realizado una confirmación real por correo con usuario de prueba. La configuración de URL/redirect de Supabase Staging y el SMTP propio siguen pendientes de validación manual.
- **Comercialización:** `/api/checkout` sigue devolviendo HTTP 503 de forma deliberada mientras no exista catálogo NOIR PREMIUM verificado. No se activó Stripe Live. Los datos legales del operador y el domicilio/contacto comercial aún deben completarse antes de publicar términos finales.
- **Alcance/costes:** solo se modificaron la rama y base de Staging. No se tocaron Supabase Production, Vercel Production, DNS ni Stripe Live. No se contrataron planes o servicios y no se incurrió en gastos.

**Resultado:** el catálogo de Staging ya tiene seis títulos conectados a reproductores oficiales integrados, y el código de validación está aprobado por CI. Esto no certifica reproducción sostenida en Android ni habilita todavía la venta de suscripciones.

## Revisión de credenciales Preview y automatización de importadores — 6 de diciembre de 2026

- **Separación de entornos Vercel confirmada:** el Preview de `staging/noir-vault` tiene `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` limitados a ese branch. Las claves privadas de Supabase y `CRON_SECRET` disponibles en el proyecto están limitadas a Producción; no se copiaron ni leyeron valores secretos.
- **Importadores bloqueados en Preview:** `app/api/catalog/sync` requiere una sesión administradora o `CRON_SECRET`, además de `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY` en el servidor. Las variables privadas no están configuradas para el branch Preview, y `catalog_import_state` no contiene todavía checkpoints de Wikidata ni LibriVox. Por tanto, el crecimiento automático del catálogo no se ha ejecutado en Staging.
- **Stripe de prueba deliberadamente cerrado:** aunque existen algunas variables de prueba de Stripe en el entorno Preview, `getStripeTestConfig` también requiere una referencia explícita a la base aislada y la clave privada de Supabase para ese Preview. No se alteró esa configuración ni se generó una sesión de Checkout. `/api/checkout` mantiene el HTTP 503/409 fail-closed hasta tener catálogo Premium verificado.
- **Producción:** las credenciales privadas de Supabase y Cron permanecen limitadas al entorno Production. No se intentó leer ni reutilizar esos secretos desde Staging. La auditoría de seguridad del proyecto Supabase Production no pudo ejecutarse con los permisos actuales de la conexión; solo Staging está verificado.
- **Acción requerida antes de automatizar:** provisionar credenciales privadas propias del proyecto Supabase Staging en el entorno Preview del branch, y un secreto de Cron independiente si se desea habilitar tareas programadas. No se debe reutilizar ninguna clave privada de Production. Después se debe probar una importación controlada por un administrador y confirmar los registros antes de publicarlos.
- **Costes y alcance:** no se añadieron, modificaron ni descifraron secretos en esta revisión. No se crearon funciones, proyectos, branches ni servicios de pago. Producción, DNS y Stripe Live siguen intactos.

**Resultado:** la aplicación pública y los seis reproductores Blender están operativos a nivel de API y despliegue; los importadores y la facturación continúan cerrados hasta provisionar secretos aislados de Staging y completar las verificaciones manuales.
## Corrección del destacado y revalidación de Staging — 6 de diciembre de 2026

- **Defecto encontrado:** el botón destacado de la portada solo elegía fichas con URL MP4/WebM directa. El catálogo actual usa seis embeds oficiales de PeerTube/Blender Video, por lo que la portada podía mostrar “CATÁLOGO NO DISPONIBLE” aun cuando la API devolvía títulos disponibles.
- **Corrección:** lib/player-surface.ts incorpora hasFeaturedPlaybackSurface, que reconoce vídeo directo, respaldo, audio directo, pistas de audio y embeds aprobados, pero no el mero enlace externo de lectura. app/page.tsx usa esa función para elegir el destacado. Se añadieron pruebas positivas y negativas en lib/player-surface.test.ts.
- **Commit de aplicación:** 986b1fe649351af84e32acfa40c4bd408cc9c619 — fix(home): feature available official embedded media, rama staging/noir-vault.
- **CI:** GitHub Actions #1114, run 47694274059, terminó SUCCESS. Pasaron compilación, TypeScript, migraciones, lint y todas las suites automatizadas, incluida Test player surface availability. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47694274059
- **Vercel Preview:** deployment dpl_Fghj54WnQGsfQoEzXqmPnF2wp2Wa terminó READY, con 29 páginas estáticas generadas. El alias estable de Staging apunta a este deployment. La portada responde HTTP 200 y sirve el bundle nuevo page-fcfa0114ad14beaa.js; el bundle contiene la lógica para embeds. /api/catalog?page=1 responde HTTP 200 y devuelve 10 fichas: seis disponibles con embed oficial y cuatro pendientes. La ficha individual de Big Buck Bunny también devuelve HTTP 200 y su embed PeerTube esperado.
- **Rutas de aplicación:** /, /registro, /login, /recuperar, /confirmar-correo, /restablecer, /admin, /privacidad, /terminos, /aviso-legal y /contacto responden HTTP 200. Los endpoints manuales de sincronización rechazan peticiones anónimas con 401; /api/checkout devuelve 503 deliberadamente porque no hay catálogo Premium verificado.
- **Runtime:** no se encontraron logs recientes de nivel error, warning o fatal para este deployment.
- **Revisión Supabase Staging:** los chequeos de seguridad, rendimiento y salud finalizaron. La revisión actual solo enumeró siete recomendaciones informativas de índices sin uso; no se eliminaron porque las estadísticas de un entorno de poco tráfico no justifican retirar índices preventivamente.
- **Bloqueo de administración confirmado por SQL de solo lectura:** auth.users = 0, perfiles admin = 0 y catalog_import_state = 0. Por tanto no hay primer administrador ni importaciones iniciadas; el manual docs/STAGING_ADMIN_BOOTSTRAP.md sigue siendo una acción necesaria del propietario. No se creó un usuario ni se elevó ningún rol.
- **Límites:** las respuestas HTTP y la carga del iframe no equivalen a comprobar reproducción sostenida, audio, subtítulos o búsqueda temporal en un Android real. No se realizó una confirmación real por correo.
- **Alcance/costes:** solo rama y entorno Preview/Staging. No se modificaron Producción, Supabase Production, dominios/DNS, Stripe Live ni secretos de Production. No se contrató ningún servicio ni se generaron cobros.

**Resultado:** la portada ya puede destacar las fuentes PeerTube oficiales presentes en el catálogo y el cambio está desplegado en Staging. El proyecto sigue en pruebas, no está listo para ventas ni para promoción a Producción.
## Protección de indexación para Staging/Preview y revisión de hosting — 6 de diciembre de 2026

- **Riesgo detectado:** `app/robots.ts` permitía rastreo para todos los entornos y `app/titulo/[id]/page.tsx` declaraba `index: true` incluso en Preview. Vercel añade un encabezado `X-Robots-Tag: noindex` a sus Preview, pero un despliegue en otro proveedor no debe depender de ese comportamiento de plataforma.
- **Corrección de código:** se añadió `lib/robots-policy.ts`, que permite indexar solo cuando todos los contextos de plataforma presentes declaran explícitamente `production`; los contextos ausentes, de Preview, Branch Deploy, Deploy Preview, desarrollo o contradictorios fallan cerrados. `app/layout.tsx` y la metadata de `app/titulo/[id]/page.tsx` emiten `noindex,nofollow` fuera de Producción. `app/sitemap.ts` no publica entradas en entornos no productivos. `app/robots.ts` permite que los buscadores lean la directiva noindex, pero conserva el bloqueo de rutas privadas y omite sitemap/host fuera de Producción.
- **Pruebas:** se añadieron `lib/robots-policy.test.ts` y el script `test:robots-policy`, integrado a `.github/workflows/ci.yml` como `Test public indexing is production-only`.
- **CI:** GitHub Actions #1125, run `47696370669`, commit `5b0d83c1f4d5138518724e91c881356d2b563ba8`, terminó **SUCCESS**. Build, TypeScript, lint, migraciones y todas las pruebas pasaron, incluida la nueva prueba de contextos de indexación. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47696370669
- **Vercel Preview:** deployment `dpl_F6fa5xAeAJojjGKxBHP7YtfRLgyq`, commit `5b0d83c1f4d5138518724e91c881356d2b563ba8`, estado **READY**, 29 páginas generadas. El alias estable de Staging apunta a este deployment.
- **Pruebas HTTP reales del alias estable:** `/robots.txt` HTTP 200 sin referencia a sitemap; `/sitemap.xml` HTTP 200 con `<urlset>` vacío; portada y ficha individual de Big Buck Bunny responden HTTP 200 y ambas incluyen `<meta name="robots" content="noindex, nofollow">`. Vercel añade además `X-Robots-Tag: noindex`. El endpoint `/api/catalog?page=1` devuelve 10 fichas (6 disponibles, 4 pendientes) y la ficha individual devuelve el embed oficial PeerTube esperado.
- **Runtime:** no se encontraron logs recientes de error, warning o fatal para el nuevo deployment.
- **Hosting comercial con presupuesto cero:** la cuenta Vercel conectada continúa en Hobby y no debe usarse para explotación comercial de acuerdo con sus términos actuales. Se actualizó `docs/NETLIFY_MIGRATION.md` y la guía Android para una evaluación separada de Netlify Free usando exclusivamente Branch Deploy `staging/noir-vault`; no se conectó Netlify, no se cambió DNS y no se movió el dominio. Netlify Free es una opción compatible con uso comercial según su FAQ, pero tiene 300 créditos/mes con límite rígido; las solicitudes, ancho de banda y cómputo de Branch Deploys también consumen créditos. Los trabajos programados permanecen desactivados.
- **Bloqueos sin cambio:** Supabase Staging sigue con cero usuarios, cero administradores y cero registros de importación. Crear la cuenta inicial de propietario sigue siendo acción exclusiva del usuario. El test de reproducción en Android, correo real, derechos comerciales, datos legales colombianos y auditoría de Supabase Production siguen pendientes.
- **Guardas:** no se tocó Vercel Production, Supabase Production, DNS, dominio personalizado, Stripe Live ni secretos de Production. No se contrató ningún plan o servicio.

**Resultado:** la rama de pruebas ya bloquea indexación fuera de Producción, y el cambio está aprobado por CI y desplegado en Staging. Netlify está documentado como candidato a evaluación, no conectado ni desplegado. NOIR VAULT sigue sin estar listo para vender suscripciones.
