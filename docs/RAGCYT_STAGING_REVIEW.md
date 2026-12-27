# Revisión interna RAGCyT — Staging

Fecha de revisión: 26 de diciembre de 2026 (hora de Colombia)

## Criterio de admisión

La colección corresponde a entrevistas a mujeres científicas realizadas por la Red Argentina de Género, Ciencia y Tecnología (RAGCyT), con páginas individuales de Wikimedia Commons que identifican a RAGCyT como fuente/autora y muestran licencia CC BY-SA 4.0 y autorización archivada por Wikimedia VRT bajo el ticket 2018052810012679.

La licencia permite reutilización comercial con atribución, enlace a la licencia e indicación de cambios; cualquier adaptación debe respetar ShareAlike. Cada ficha conserva la atribución a RAGCyT y no implica respaldo de las entrevistadas a NOIR VAULT.

La información de Commons identifica la serie como entrevistas en español y en Argentina. Eso no demuestra por sí solo el idioma hablado de principio a fin ni la variante regional de cada pista. Por la regla editorial de NOIR VAULT, ningún candidato nuevo se marca como audio latino verificado hasta revisar muestras separadas de la pista original.

## Estado de fichas en Supabase Staging

La base contiene ocho fichas asociadas al mismo expediente VRT:

| Título | Estado de catálogo | Publicación |
|---|---|---|
| RAGCYT – Ana Franchi | available; audio y reproducción verificados en Chromium móvil | Publicada |
| RAGCYT – Dora Barrancos | pendiente de audio y prueba del reproductor | Oculta |
| RAGCYT – Alicia Dickenstein | pendiente de audio y prueba del reproductor | Oculta |
| RAGCYT – Andrea Gamarnik | pendiente de audio y prueba del reproductor | Oculta |
| RAGCYT – Diana Maffia | pendiente de audio y prueba del reproductor | Oculta |
| RAGCYT – Gloria Dubner | pendiente de audio y prueba del reproductor | Oculta |
| RAGCYT – Lucila Rodriguez | pendiente de audio y prueba del reproductor | Oculta |
| RAGCYT – Silvia Kochen | pendiente de audio y prueba del reproductor | Oculta |

Las seis fichas añadidas en esta revisión se guardaron con `published=false`, `status=soon`, sin URL de reproducción, `has_latin_spanish=false`, `audio_languages=[]` y verificación de idioma pendiente. Dora Barrancos ya existía con el mismo criterio de ocultación. Solo Ana Franchi está disponible públicamente.

## Fuentes

- Ana Franchi: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Ana_Franchi.webm
- Dora Barrancos: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Dora_Barrancos.webm
- Alicia Dickenstein: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Alicia_Dickenstein.webm
- Andrea Gamarnik: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Andrea_gamarnik.webm
- Diana Maffia: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Diana_Maffia.webm
- Gloria Dubner: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Gloria_Dubner.webm
- Lucila Rodriguez: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Lucila_Rodriguez.webm
- Silvia Kochen: https://commons.wikimedia.org/wiki/File:RAGCYT_-_Silvia_Kochen.webm
- Licencia: https://creativecommons.org/licenses/by-sa/4.0/

## Próximas comprobaciones

1. Confirmar las respuestas HTTP Range 206, Content-Type y transcodificaciones 1080p/720p de Dora Barrancos; una respuesta 429 o 5xx se registra como inconclusa.
2. Revisar muestras separadas de audio de cada candidata antes de declarar español latino.
3. Verificar reproducción sostenida en navegador móvil real, controles, sonido y selección de calidad.
4. Confirmar que la atribución y el enlace CC BY-SA 4.0 se muestran en cada ficha pública antes de publicar más entrevistas.

No se publicaron las seis fichas nuevas, no se habilitó la reproducción pública de Dora, y no se modificaron Production, DNS, Stripe ni las claves.

## Resultado de CI #1636 — 26 de diciembre de 2026 (hora de Colombia)

- GitHub Actions run 52050058587 terminó **SUCCESS**: build, TypeScript, lint y suites automatizadas pasaron.
- La comprobación específica de Dora Barrancos se ejecutó, pero Wikimedia respondió HTTP 429 en el primer intento 1080p. El script se detuvo para respetar el límite; 0 transcodificaciones fueron verificadas y 1 quedó inconclusa. La transcodificación 720p no se solicitó.
- La prueba de `Historias de conocimiento libre` también recibió HTTP 429 en 1080p y 480p; ambas respuestas se clasificaron como inconclusas, no como fallo del archivo.
- Resultado: la CI confirma que el manejo de límites del proveedor y el build funcionan. No confirma la entrega HTTP ni reproducción de esos dos archivos en esta ejecución. Se requiere repetir en una ventana permitida, sin insistir contra Wikimedia.
- Ejecución: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/52050058587

## Comprobación de la regla de idioma en Staging

La consulta directa de la función de cobertura de idioma de Supabase devolvió 32 de 32 fichas audiovisuales públicas/disponibles cumpliendo la regla (audio latino verificado o subtítulos en español); 0 quedaron sin ambas opciones. Las siete candidatas RAGCyT ocultas siguen sin cubrir la regla porque la revisión de audio está pendiente; permanecen sin publicar.
