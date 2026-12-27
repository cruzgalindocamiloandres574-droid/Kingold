# Auditoría de Staging — 27 de diciembre de 2026

Entorno auditado: Supabase `noir-vault-staging` (`pyytoowwcmedwepwksqp`) y rama GitHub `staging/noir-vault`. Producción no fue modificada.

## Estado de ejecución

- GitHub Actions **NOIR VAULT CI #1640** (run 52119393570) terminó **SUCCESS**. Build, TypeScript, lint y suites automatizadas pasaron; la prueba dedicada de Blender Studio/Able Player registró 8/8 rangos HTTP 206 con Content-Type video/mp4.
- GitHub Actions **NOIR VAULT CI #1641** (run 52120006876) terminó **SUCCESS**. La compilación, TypeScript, lint y todas las suites pasaron después de eliminar reintentos automáticos de los sondeos de Ehécatl y de Historias de conocimiento libre.
- GitHub Actions **NOIR VAULT CI #1645** (run 52122389494) terminó **SUCCESS**. Validó el helper de selección de página fuente canónica, sus cuatro casos nuevos, TypeScript, compilación y todas las suites.
- GitHub Actions **NOIR VAULT CI #1646** (run 52124370597) terminó **SUCCESS**. Añadió y validó 24 correcciones editoriales en los subtítulos es-419 de Cuando las recompensas fallan, manteniendo IDs, tiempos, atribución y licencia.
- GitHub Actions **NOIR VAULT CI #1648** (run 52125201144) terminó **SUCCESS**. Extendió el corrector editorial a Qué es el fuera de lugar con 4 cambios de redacción, preservando los 111 IDs y tiempos; pasó compilación, TypeScript, lint y todas las suites.
- Los logs de CI #1641 verifican además HTTP 206 para Historias de conocimiento libre 1080p/480p y para tres MP4 principales de Archive.org (Buscando lugar, Nuestras maestras y Tragedia dorada). Los espejos Commons que respondieron 429 quedaron inconclusos y se omitieron sin reintentos.
- Ejecuciones: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/52119393570 y https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/52120006876

- GitHub Actions **NOIR VAULT CI #1636** (run 52050058587) terminó **SUCCESS**. Pasaron build/Next.js, TypeScript, lint y las suites automatizadas.
- La prueba de stream de Dora Barrancos recibió HTTP 429 en el primer intento 1080p; se detuvo antes de consultar el 720p para respetar Wikimedia. Resultado: 0 variantes verificadas, 1 inconclusa y 1 no consultada.
- La prueba de `Historias de conocimiento libre` también recibió HTTP 429 en 1080p y 480p. Se clasificó como inconclusa, no como fallo de los archivos.
- El deployment activo de Staging es **READY** en `dpl_2Pp9mgqVwaStDgq6ueRMRSJ67xNJ`, commit `322f450f93d4bd7ee2edd76b5c5e5d90e6af6956`. URL: https://noir-vault-9ibvched9-cruzgalindocamiloandres574-8998.vercel.app/ Es un deployment solo de `staging/noir-vault`; Producción no fue promovida.

Ejecución CI: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/52050058587

## Smoke test del deployment READY — 27 de diciembre de 2026

- Portada HTTP 200; catálogo público de cortos HTTP 200 con 19 registros y sin página adicional.
- Ocho rutas WebVTT respondieron HTTP 200 y `text/vtt; charset=utf-8` en el deployment `dpl_EoymYfRpFmyCqLHN445G9GPsK135`. Incluyen Cuando las recompensas fallan (91 cues), Qué es el fuera de lugar (111), THE DEADLINE (18), Morevna 3 (59), Morevna 4 (61), Pepper & Carrot 3 (20), 4 (22) y 6 (98).
- Los dos endpoints de detalle de los cortos devuelven `content_metadata.source_page_url` correcto. El helper de interfaz ahora prioriza esa página canónica y valida el enlace con HTTPS, usando el campo `catalog_source` como respaldo.
- No se encontraron logs Vercel de error, warning ni fatal en los 30 minutos consultados. El smoke test no sustituye la reproducción completa o sincronización en dispositivo físico.
- En el deployment actual, `cuando-recompensas-fallan-es-419` devuelve 91 cues, último cue 284.6 s, `complete-dialogue` y el encabezado de revisión editorial; los 91 IDs y tiempos coinciden exactamente con la versión anterior. CI #1646 verifica las 24 sustituciones y falla de forma cerrada si cambia el texto de origen.
- Filtros públicos en el deployment READY: `type=short&audio=latin` devolvió 11 fichas y `type=short&audio=spanish` devolvió 10; dos fichas aparecen en ambos, cubriendo la unión de 19 cortos. Esta consulta no reemplaza la revisión auditiva individual. `Wayuu – Sol, Sal, Sed` mantiene `pending_audio_sample_review`.
- El alias estable de rama también respondió HTTP 200 para la portada y ambos filtros de idioma.
## Revisión editorial doble y smoke test del deployment actual — 27 de diciembre de 2026

- Portada HTTP 200 y catálogo de cortos HTTP 200 con 19 fichas.
- `/api/subtitles/cuando-recompensas-fallan-es-419`: HTTP 200, es-419, 91 cues, último 00:04:44.600, revisión editorial declarada. Se aplicaron 24 correcciones; los 91 IDs y tiempos coinciden exactamente con el deployment previo.
- `/api/subtitles/fuera-de-lugar-es-419`: HTTP 200, es-419, 111 cues, último 00:03:52.160, revisión editorial declarada. Se aplicaron cuatro correcciones; los 111 IDs y tiempos coinciden exactamente con el deployment previo.
- Ambos endpoints se validaron también por el alias estable de rama; las respuestas conservan `text/vtt; charset=utf-8`, atribución, referencia CC BY-SA 4.0 y encabezado `x-subtitle-editorial-review`.
- En el deployment actual `dpl_2Pp9mgqVwaStDgq6ueRMRSJ67xNJ`, las otras seis rutas ya asociadas también respondieron HTTP 200 y `text/vtt`: THE DEADLINE (18 cues), Morevna 3 (59), Morevna 4 (61), Pepper & Carrot 3 (20), 4 (22) y 6 (98). Así, las ocho pistas comprobadas siguen disponibles en el mismo build READY.
- No hubo logs Vercel de error, warning o fatal en los 30 minutos consultados del deployment actual. No se ha comprobado la sincronización en un Android físico.
## Salud Supabase

- Los checks de salud no reportaron alertas de salud.
- La revisión de errores/advertencias de autenticación encontró `auth_leaked_password_protection`: la protección nativa de Supabase Auth contra contraseñas filtradas está desactivada.
- La documentación oficial de Supabase indica que esta función está disponible en el plan Pro y superiores: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection. El proyecto está en Free; no se hizo upgrade ni se modificó facturación. Queda registrado como limitación pendiente para cuando se apruebe presupuesto.
- El linter de rendimiento informa tres índices sin uso observado: `movies_catalog_genre_idx`, `watch_progress_movie_id_idx` y `user_library_movie_id_idx`. No se eliminaron: la alerta es informativa, el historial de uso puede ser limitado y hace falta revisar carga real/planes antes de cualquier DDL.
- La consulta de logs de la ventana de las últimas 24 horas no encontró coincidencias de errores de Edge/Postgres con el filtro aplicado. Esto no equivale a una prueba de ausencia absoluta de errores.
- Hubo respuestas de API REST de catálogo con HTTP 200 en los logs consultados.

## Catálogo público de Staging

Consulta directa de `public.movies`, solo fichas audiovisuales `published=true` y `status=available`:

- 32 títulos: anime 2, documentales 7, película 1, series 3 y cortos 19.
- 32/32 pasan `public.has_catalog_language_coverage`: audio latino declarado/verificado según las reglas internas, una pista directa de audio latino validada o una pista de subtítulos en español marcada como completa/verificada. No hay brechas en el control de cobertura de la base.
- No debe confundirse este control de metadata con una revisión humana de cada pista o con reproducción continua.

### Evidencia de reproducción por ficha

- 11 fichas tienen evidencia guardada de prueba en Chromium móvil simulado.
- **20 fichas** tienen evidencia guardada de entrega parcial por HTTP Range: incluye la evidencia previa, El Corredor Verde de Cali (WebM 1080p/720p), los ocho cortos MP4 auditados en CI #1640 y cuatro registros con evidencia adicional en CI #1641.
- 1 tiene evidencia de que el endpoint de embed responde HTTP 200.
- **4 de los 19 cortometrajes** publicados/disponibles siguen sin prueba individual de reproducción/entrega guardada; dependen de Wikimedia y los sondeos actuales quedaron inconclusos por HTTP 429.
- **10 de los 19 cortometrajes** tienen ahora una pista de subtítulos asociada en Staging. Se conectaron las rutas internas es-419 para `Cuando las recompensas fallan` y `Qué es el fuera de lugar`; ambas son opcionales (no predeterminadas). `Pasión Oriental` (es-AR) y `Qué es un algoritmo` (es-CO) conservan audio original latino y no requieren subtítulos para el criterio de idioma.
- **8 de las 16 rutas de subtítulos asociadas** respondieron HTTP 200 con `text/vtt` en el smoke test de Preview: Cuando las recompensas fallan, Qué es el fuera de lugar, THE DEADLINE, Morevna episodios 3 y 4, y Pepper & Carrot episodios 3, 4 y 6. Los ocho adaptadores restantes siguen pendientes de comprobación HTTP en vivo.
- El recuento mezcla estados de evidencia independientes y no debe sumarse como si fueran reproducciones completas únicas: 11 fichas cuentan con prueba en Chromium móvil simulado, 20 con HTTP Range y 1 con endpoint de embed HTTP 200.
- Desglose de los cuatro cortos pendientes, cobertura de audio/subtítulos y pruebas CI: [SHORT_FILM_PLAYBACK_GAP_2026-12-27.md](./SHORT_FILM_PLAYBACK_GAP_2026-12-27.md).
- Ninguna de estas categorías equivale a reproducción continua confirmada en un teléfono Android físico. Las 11 pruebas móviles son emulación de navegador. El smoke test HTTP de ocho WebVTT tampoco confirma sincronización durante reproducción real.

## Revisión de idioma más fina

- `Caja Negra: El mito del voto electrónico` conserva la declaración de español rioplatense por fuente/producción argentina, pero ahora indica explícitamente `pending_audio_sample_review`.
- `Wayuu – Sol, Sal, Sed` conserva la procedencia de español colombiano indicada por la fuente, pero ahora indica explícitamente `pending_audio_sample_review`. Su ficha no tiene una pista VTT integrada en NOIR VAULT; no se inventó una.
- Ambas siguen publicadas porque su ficha conserva audio declarado de la región y la regla de cobertura de la base se cumple, pero el reproductor debe explicar que faltan muestras auditivas separadas. No se debe afirmar que la variante del audio se haya escuchado y verificado.

## Colección RAGCyT

- 8 registros asociados al ticket de permiso VRT `2018052810012679`.
- Ana Franchi es la única ficha disponible/publicada y tiene evidencia de audio español original y pruebas Chromium móvil 1080p/720p guardadas.
- Dora Barrancos y seis entrevistas añadidas (Alicia Dickenstein, Andrea Gamarnik, Diana Maffia, Gloria Dubner, Lucila Rodriguez y Silvia Kochen) permanecen sin publicar, sin URL de reproducción y con revisión de audio pendiente.
- La entrega del stream de Dora no se verificó en CI debido a HTTP 429; no se promocionó.

## Nuevos prospectos evaluados pero no importados

- `PIXIED` (Argentina, 2017), original WebM/VP9 1080p, 8 min 24 s. Wikimedia Commons declara CC BY 3.0 y referencia la fuente original de Vimeo, pero el expediente que figura es una revisión automatizada, no una autorización VRT. No hay evidencia en la página que pruebe la pista de audio completa ni la cadena de derechos de todos los contribuyentes/sonido/música. No se insertó ni publicó.
  - https://commons.wikimedia.org/wiki/File:Mar%C3%ADa_Bel%C3%A9n_Tagliabue_-_PIXIED_short_film.webm
  - https://vimeo.com/414045790
- `Experiencias Wir Desde Argentina` (19 nov 2026), video de evento de 51 min 16 s, WebM VP9/Opus 1080p, declaración CC BY-SA 4.0 del uploader. La página solo identifica el video como “Día 1”; no acredita por sí sola el idioma hablado en toda la grabación, la titularidad/consentimiento de todas las personas participantes ni la aptitud editorial para una sección de películas. No se importó.
  - https://commons.wikimedia.org/wiki/File:Experiencias_Wir_Desde_Argentina.webm
- `CÍRCULO 01` (Riohacha, 2026), grabación de diálogo indígena/comunitario de 1 h 16 min 43 s, 1080p y CC BY-SA 4.0 declarada; Wikimedia Commons marca expresamente la licencia como pendiente de revisión. Se excluye hasta resolución de ese aviso y auditoría de idioma/accesibilidad.
  - https://commons.wikimedia.org/wiki/File:C%C3%8DRCULO_01.webm
- `Buscando lugar` (México, 2010), documental de 16 min 8 s, 640×360, CC BY-SA 4.0. La resolución es demasiado baja para la prioridad premium actual; se deja fuera de la selección.
  - https://commons.wikimedia.org/wiki/File:Buscando_lugar.webm

## Decisiones y límites

- No se promovió ningún deployment a Producción, no se cambió DNS, no se modificó Stripe Live y no se contrató ningún servicio.
- No se eliminaron índices, no se cambió el plan Supabase y no se habilitó una función que requiere plan Pro.
- Las nuevas candidatas no se publican sin confirmar derechos aplicables a la copia íntegra, audio latino o subtítulos completos verificados, calidad suficiente y reproducción en dispositivo real.
