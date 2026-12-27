# Auditoría de Staging — 27 de diciembre de 2026

Entorno auditado: Supabase `noir-vault-staging` (`pyytoowwcmedwepwksqp`) y rama GitHub `staging/noir-vault`. Producción no fue modificada.

## Estado de ejecución

- GitHub Actions **NOIR VAULT CI #1636** (run 52050058587) terminó **SUCCESS**. Pasaron build/Next.js, TypeScript, lint y las suites automatizadas.
- La prueba de stream de Dora Barrancos recibió HTTP 429 en el primer intento 1080p; se detuvo antes de consultar el 720p para respetar Wikimedia. Resultado: 0 variantes verificadas, 1 inconclusa y 1 no consultada.
- La prueba de `Historias de conocimiento libre` también recibió HTTP 429 en 1080p y 480p. Se clasificó como inconclusa, no como fallo de los archivos.
- El deployment de Staging que sirve la aplicación continúa READY en `dpl_F8xyrFyu3T7nLEZosi2vjFBDWzDL`, commit de aplicación `bdc445c1f3058e217eea58616b039b1593a3480a`. Los cambios recientes de script/CI y documentación no alteran por sí mismos la aplicación web ni requieren promover Producción.

Ejecución CI: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/52050058587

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
- 8 tienen evidencia de entrega HTTP Range y/o inspección de metadata del archivo, incluida la verificación 1080p/720p de El Corredor Verde de Cali registrada en Staging como `verified_http_range_video_webm`.
- 1 tiene evidencia de que el endpoint de embed responde HTTP 200.
- 12 no tienen una prueba individual guardada en el campo `playback_verification_status`.
- Desglose de esos 13 cortos, su cobertura de audio/subtítulos y las pruebas CI recientes: [SHORT_FILM_PLAYBACK_GAP_2026-12-27.md](./SHORT_FILM_PLAYBACK_GAP_2026-12-27.md).
- Ninguna de estas categorías equivale a reproducción continua confirmada en un teléfono Android físico. Las 11 pruebas móviles son emulación de navegador.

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
