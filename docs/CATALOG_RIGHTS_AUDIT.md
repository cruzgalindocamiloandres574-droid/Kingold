# Auditoría de derechos y reproducción del catálogo

**Última medición:** 2026-11-28  
**Entorno:** proyecto Supabase de producción de NOIR VAULT  
**Alcance:** filas publicadas con `status = 'available'` y `video_url IS NOT NULL`.

## Resultado actual de la medición

| Indicador | Resultado actual | Medición inicial del 2026-11-27 |
| --- | ---: | ---: |
| Videos publicados con URL reproducible | 184 | 184 |
| Sin `content_metadata.rights_checked_on` | 0 | 31 |
| Sin `content_metadata.license_basis` | 0 | 51 |
| Sin perfil de streaming (`streaming_profile` y `stream_profile`) | 0 | 0 |
| Con `commercial_reuse_permitted = 'true'` | 176 | 144 |
| Con `true` y `commercial_reuse_basis` explícito | 176 | — |
| Con `true` sin `commercial_reuse_basis` explícito (heredado) | 0 | — |
| Sin valor explícito para reutilización comercial | 8 | 40 |
| Con valor explícito `commercial_reuse_permitted = 'false'` | 0 | 0 |

El 27 de noviembre de 2026 se revisaron fuentes individuales: se completaron 51 fundamentos documentales y 31 fechas de revisión. La descripción por título, las URLs de evidencia, las restricciones y los casos ambiguos están en [CATALOG_RIGHTS_SOURCE_REVIEW_2026-11-27.md](./CATALOG_RIGHTS_SOURCE_REVIEW_2026-11-27.md).

Estos indicadores miden la **completitud de los metadatos**, no una conclusión jurídica. Una licencia escrita en la ficha, un enlace a una licencia o una URL reproducible no bastan por sí solos para demostrar que NOIR VAULT puede ofrecer cada obra en streaming comercial. También pueden existir derechos independientes sobre música, imágenes, intérpretes, restauraciones, materiales incorporados y otros componentes.

**Los 176 valores `true` tienen ahora un `commercial_reuse_basis` explícito.** No quedan valores `true` heredados sin fundamento. Ocho filas mantienen `commercial_reuse_permitted = null` porque no se ha acreditado toda la cadena de derechos para la copia concreta.

El 28 de noviembre de 2026 se reclasificaron como `null` seis valores `true` heredados: **LE ROI DES DOLLARS (1905)**, **A MIX-UP IN THE GALLERY (1906)**, **GOOD GLUE STICKS (1907)**, **FANTASMAGORIE (1908)**, **LES DÉS MAGIQUES (1908)** y **EL GABINETE DEL DOCTOR CALIGARI (1920)**. Las fuentes exactas apuntan a ediciones DVD/YouTube o una restauración 4K de 2014; no se ha despejado por copia la música añadida ni los derechos de restauración. Se registró `commercial_reuse_review_note` individual en cada fila y se actualizó `rights_checked_on` a 2026-11-28 en los ocho casos todavía no despejados. No se modificaron licencias declaradas, URLs, créditos ni disponibilidad.

Los 8 recursos con `audio_url` y los 158 con `reader_url` son campos que pueden coexistir con un vídeo en la misma fila; por eso no se suman como si fueran títulos únicos ni forman parte de las cifras de esta auditoría específica de vídeo.

## Uso comercial todavía sin determinar

8 de los 184 videos mantienen `commercial_reuse_permitted = null`. Los ocho casos requieren revisión antes de afirmar que el catálogo completo está despejado para distribución comercial.

Seis son las copias históricas enumeradas arriba, reclasificadas por falta de evidencia sobre música o restauración. Los otros dos son **Agent 327: Operation Barbershop — Teaser** y **Jan Haarhuis: El documental**. Agent 327 tiene CC BY-ND, pero el titular pide exhibición libre sin publicidad, remix ni reutilización separada de la música; no está aclarado que un catálogo por suscripción esté permitido. Jan Haarhuis tiene CC BY 3.0, pero la ficha sólo acredita la revisión automática de la licencia y requiere revisión humana de posibles obras derivadas, música o material de terceros.

Public Domain Mark 1.0 es un indicador, no una licencia. Para una determinación en Colombia deben verificarse los artículos 26 y 27 de la Ley 23 de 1982 (artículo 27 modificado por la Ley 1915 de 2018): plazo cinematográfico general de 80 años desde terminación/primera comunicación pública; si el titular es persona jurídica, 70 años desde el final del año de primera publicación autorizada. También deben verificarse titular/productor, fecha de primera comunicación/publicación, bandas sonoras añadidas, restauraciones y derechos complementarios. Fuentes: [Ley 23 de 1982, compilación oficial de Cancillería](https://www.cancilleria.gov.co/normograma/compilacion/docs/ley_0023_1982.htm) y [Ley 1915 de 2018, Gestor Normativo](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=87419).

Los 8 campos nulos se mantienen así hasta completar la revisión. Los seis valores `true` heredados se cambiaron a `null` después de revisar la fuente de cada copia; la sola presencia de PDM o una licencia de la película original no despeja derechos independientes de música o restauración.

## Consulta de verificación

Ejecutar en Supabase SQL Editor. Es una consulta de solo lectura y permite reproducir los indicadores:

```sql
select
  count(*) as playable_video,
  count(*) filter (
    where coalesce(content_metadata->>'rights_checked_on', '') = ''
  ) as missing_rights_checked_on,
  count(*) filter (
    where coalesce(content_metadata->>'license_basis', '') = ''
  ) as missing_license_basis,
  count(*) filter (
    where coalesce(content_metadata->>'streaming_profile', '') = ''
      and coalesce(content_metadata->>'stream_profile', '') = ''
  ) as missing_stream_profile,
  count(*) filter (
    where content_metadata->>'commercial_reuse_permitted' = 'true'
  ) as commercial_reuse_true,
  count(*) filter (
    where content_metadata->>'commercial_reuse_permitted' = 'false'
  ) as commercial_reuse_false,
  count(*) filter (
    where coalesce(content_metadata->>'commercial_reuse_permitted', '') = ''
  ) as commercial_reuse_unset
from public.movies
where published = true
  and status = 'available'
  and video_url is not null;
```

Para obtener las filas que requieren revisión de evidencia:

```sql
select
  id,
  title,
  release_year,
  creator,
  license,
  credit,
  catalog_source,
  content_metadata->>'source_page_url' as source_page_url,
  content_metadata->>'license_url' as license_url,
  content_metadata->>'rights_checked_on' as rights_checked_on,
  content_metadata->>'license_basis' as license_basis,
  content_metadata->>'commercial_reuse_permitted' as commercial_reuse_permitted
from public.movies
where published = true
  and status = 'available'
  and video_url is not null
  and (
    coalesce(content_metadata->>'rights_checked_on', '') = ''
    or coalesce(content_metadata->>'license_basis', '') = ''
    or coalesce(content_metadata->>'commercial_reuse_permitted', '') = ''
  )
order by title;
```

## Criterios operativos

1. `rights_checked_on` registra la fecha de la consulta más reciente de la página de origen. Si se vuelve a consultar la fuente, actualizar la fecha aunque la licencia no cambie. La fecha documenta una revisión, no la obtención de autorización.
2. Completar `license_basis` con la evidencia concreta: declaración del titular, licencia del archivo, registro oficial o análisis de dominio público, junto con la URL primaria y cualquier limitación relevante. No copiar una frase genérica a registros que no se hayan comprobado individualmente.
3. Marcar `commercial_reuse_permitted` como verdadero solo cuando la evidencia cubra el uso comercial y los componentes incorporados relevantes. Un campo nulo debe seguir siendo “no verificado”, no convertirse automáticamente en verdadero o falso.
4. Revisar por separado licencias con condiciones NoDerivatives (ND), ShareAlike (SA), declaraciones de licencia contradictorias y obras que incorporen música, archivos o material de terceros.
5. Mantener bloqueada la reproducción cuando falte autorización suficiente o exista una restricción no resuelta. Una ficha publicada o un enlace externo pueden servir como referencia, pero no sustituyen el permiso para alojar, retransmitir o monetizar la obra.
6. No cambiar licencias, créditos, URLs ni disponibilidad mediante un backfill masivo. Al revisar una fuente concreta, actualizar `rights_checked_on` a la fecha de la consulta más reciente y conservar la URL de evidencia y una nota específica para esa obra.

## Estado de los cambios

Se completaron 51 fundamentos de licencia y 51 fechas de consulta más reciente (31 vacías y 20 actualizadas desde 2026-11-26). Se documentaron 29 determinaciones comerciales específicas, se añadieron notas a 82 filas CC BY/CC BY-SA/CC0, se revisaron 70 copias PDM adicionales y una copia estadounidense (Enchantment), y se asignó `commercial_reuse_permitted = true` con base específica a 11 películas mudas PDM y 4 películas CC BY/CC BY-SA tras revisar sus copias y fuentes. Resultado: 176 filas con `commercial_reuse_basis`, 0 valores `true` heredados sin base y 8 valores nulos. El 28-11-2026 se reclasificaron seis permisos heredados sin fundamento como `null` y se registraron notas individuales de revisión; no se modificaron licencias, URLs, créditos ni disponibilidad. Se corrigió un campo `license` para KARINDING: la URL WebM exacta de Commons está bajo CC BY 4.0 y la copia MP4 distinta de Internet Archive está bajo CC BY-SA 4.0. La auditoría no constituye asesoría jurídica ni certificación de derechos para todos los territorios.

## Protección de reproducción aplicada en producción (2026-11-28)

La migración `supabase/migrations/20261128161225_require_explicit_commercial_rights_for_playback.sql` añade políticas RLS restrictivas de lectura para visitantes y usuarios autenticados. Una fila con fuente reproducible (vídeo principal o alternativo, audio, pistas de audio o reproductor embebido) solo se entrega a usuarios no administradores cuando `content_metadata.commercial_reuse_permitted = true`.

Los administradores conservan la excepción de revisión mediante `private.is_admin()`. La política no elimina ni reescribe fichas, licencias, créditos o URLs; mantiene los recursos sin autorización explícita en la base para su revisión y evita que sus fuentes se entreguen al catálogo público o a cuentas de suscriptor mientras el permiso siga sin verificarse.

Medición al aplicar la protección:
- 213 registros publicados con estado disponible y fuente directa o embebida.
- 190 con permiso comercial explícito.
- 23 sin permiso explícito: 8 vídeos, 6 audios y 9 reproductores embebidos.
- Los 23 se excluyen de la lectura de usuarios no administradores; no se borraron.

Verificación posterior: `/api/catalog?playback=internal` respondió HTTP 200 en sus 10 páginas, con 190 registros reproducibles y cero filas devueltas sin `commercial_reuse_permitted = true`. Las consultas RLS como `anon` y `authenticated` también devolvieron cero recursos reproducibles no verificados.

La habilitación futura de cada recurso requiere revisar la copia y sus componentes, documentar evidencia concreta en `commercial_reuse_basis`, registrar `rights_checked_on` y establecer `commercial_reuse_permitted = true` solo después de confirmar el permiso. La auditoría sigue sin ser asesoría jurídica ni una certificación territorial.

## Captura de derechos desde el panel de administración (2026-11-28)

El formulario de alta de `/admin` permite registrar vídeos, audios, lectores y reproductores oficiales embebidos mediante URLs HTTPS. La URL de embed se guarda en `content_metadata.external_embed_url`; no se descarga ni se aloja el material del proveedor.

La autorización comercial permanece sin establecer por defecto. Para activar `content_metadata.commercial_reuse_permitted = true`, el administrador debe marcar expresamente la confirmación de revisión, indicar la licencia, aportar una URL HTTPS de evidencia y escribir un fundamento concreto de al menos 40 caracteres que cubra la copia exacta, el uso comercial y los componentes de terceros (música, voces, subtítulos, restauración y otros materiales incorporados). El sistema registra `rights_checked_on`, `license_basis`, `license_url`, `source_page_url`, `rights_evidence_url` y el texto escrito literalmente en `commercial_reuse_basis`, además de `catalog_source`. La interfaz no genera automáticamente una justificación genérica: exige la explicación del administrador antes de guardar el permiso.

Esta confirmación es una declaración de revisión manual del administrador, no una verificación jurídica automática. Debe comprobarse el derecho aplicable en Colombia y los elementos de terceros (música, subtítulos, imágenes, traducciones, intérpretes y grabaciones, entre otros). Cuando no se tenga evidencia suficiente, se deja la casilla desmarcada: la ficha puede guardarse para revisión, pero las políticas RLS mantienen bloqueadas sus fuentes para visitantes y miembros no administradores.


## Revisión complementaria de bases comerciales para vídeo alternativo, embeds y audio (2026-11-28)

La auditoría anterior de 184 vídeos usa deliberadamente el alcance `video_url IS NOT NULL`; por tanto, no detectaba todos los recursos servidos mediante `fallback_video_url`, `audio_url` o `content_metadata.external_embed_url`.

Al cruzar los 213 registros disponibles con fuente multimedia contra `commercial_reuse_basis`, se detectaron 14 filas que tenían `commercial_reuse_permitted = true` pero no una justificación comercial específica en ese campo. El grupo incluía 12 reproductores embebidos (uno coexistía con un vídeo de respaldo) y 2 audios directos:

- Embeds: **(OO)**, **AKI**, **BARCELONE ET SON PARC (1911)**, **BEWARE OF BUNNY**, **EL HOTEL ELÉCTRICO (1905)**, **NATURE OF AUSTRALIA**, **OTHER LILY**, **PINE DEVIL**, **SPOOKY MONTH 7: THE WACKY WICKED WOODS**, **TAG TEAM**, **THE MINOS PARADOX** y **YO TE QUIERO!**.
- Audio: **PAISAJE SONORO BIOCULTURAL RAIZAL DE SAN ANDRÉS (2026)** y **REGISTRO AUDIBLE DE ENTREVISTA CON ANDRÉS STEELE MITCHELL 1 (2026)**.

El 28-11-2026 se reclasificaron esos 14 valores como `commercial_reuse_permitted = null` y se añadió una `commercial_reuse_review_note` individual para cada fila. No se estableció ningún valor `false`, no se borraron títulos ni se modificaron licencias declaradas, créditos, URLs o archivos. Las notas distinguen los casos donde existe `license_basis` (por ejemplo, las fichas PDM o CC BY-SA de Commons) de los casos donde el registro solo tenía una declaración de licencia y un embed; la falta de un campo comercial específico no prueba por sí sola una infracción ni que la obra no tenga licencia.

### Medición posterior a la revisión

| Indicador | Estado posterior |
| --- | ---: |
| Filas publicadas en base de datos | 381 |
| Filas publicadas y disponibles en base de datos | 254 |
| Registros disponibles con fuente multimedia directa o embebida | 213 |
| Registros con `commercial_reuse_permitted = true` y `commercial_reuse_basis` no vacío | 176 |
| Registros disponibles con fuente multimedia cuyo permiso no es `true` | 37 |
| Registros con `true` pero sin `commercial_reuse_basis` | 0 |
| Permisos nuevos concedidos por esta revisión | 0 |

Los 37 registros disponibles sin permiso comercial explícito se mantienen fuera de la lectura pública y de miembros no administradores por las políticas RLS ya instaladas: 23 ya carecían de permiso `true` y 14 se reclasificaron en esta revisión. Un registro adicional, **BEYOND THE DUNES**, permanece con estado `soon` y `commercial_reuse_permitted = false`; tampoco se expone a lectores no administradores.

Verificación de la API pública después del cambio:

- `/api/catalog?playback=internal`: 176 recursos, nueve páginas. Se descargaron todas las páginas; los 176 registros tenían el permiso en `true`, un `commercial_reuse_basis` no vacío y URLs multimedia HTTPS.
- `/api/catalog?playback=external`: 41 registros, tres páginas. Todos son accesos externos sin vídeo, audio o embed interno, con `reader_url` HTTPS.
- `/api/catalog?page=1`: 343 títulos visibles en 18 páginas; 217 disponibles, 176 internos, 41 externos, 4 próximos y 122 pendientes.

### Refuerzo RLS aplicado en producción (2026-11-28)

La migración `supabase/migrations/20261128222319_require_commercial_reuse_basis_for_playback.sql` ya se aplicó al proyecto de producción y quedó registrada en el historial de Supabase como `20261128222319_require_commercial_reuse_basis_for_playback`.

Las dos políticas restrictivas de SELECT (para `anon` y `authenticated`) ahora exigen simultáneamente:
- `commercial_reuse_permitted = true`;
- `commercial_reuse_basis` no vacío después de `btrim`.

La excepción de lectura para administradores mediante `private.is_admin()` se mantiene. Las fichas que no contienen fuentes internas (por ejemplo, las que solo tienen `reader_url`) siguen sujetas a sus políticas de publicación normales. No se modificaron grants, ni se concedieron permisos a `anon`, ni se tocaron las reglas de facturación.

Verificación posterior a la migración:
- `pg_policies` confirma que ambas políticas son `RESTRICTIVE` y comprueban el campo de fundamento comercial.
- No queda ninguna fila publicada/disponible con medio interno que tenga `commercial_reuse_permitted = true` y un `commercial_reuse_basis` vacío.
- La API pública continúa entregando 176 recursos internos con fundamento comercial y 41 enlaces externos.
La reclasificación es conservadora y reversible tras una revisión humana documentada. Para reactivar cualquiera de estas obras se debe comprobar la copia exacta, las partes incorporadas y, cuando corresponda, la autorización de participantes/intérpretes; registrar la fuente y el análisis en `commercial_reuse_basis`; y establecer `commercial_reuse_permitted = true` solo cuando la evidencia cubra el uso comercial. Esta revisión no es asesoría jurídica ni certificación territorial.


## Refuerzo de evidencia aplicada el 2026-11-28

Las políticas restrictivas de lectura de medios internos exigen un `license_basis` no vacío y al menos una URL HTTPS en `license_url`, `rights_evidence_url` o `source_page_url`, además del permiso explícito y su fundamento específico. El servidor y el panel administrativo aplican los mismos requisitos antes de considerar un título apto para NOIR PREMIUM.

En la medición de producción del 2026-11-28, los 176 registros que ya tenían `commercial_reuse_permitted = true` y fundamento específico también tenían `license_basis` y al menos una URL HTTPS de evidencia en uno de esos tres campos. 165 usan `license_url` como ubicación; los restantes conservan la evidencia en los campos alternativos. La presencia de estos metadatos sigue siendo evidencia documental que debe analizarse por copia y territorio; no constituye una garantía jurídica automática.


La base de datos también valida las altas y actualizaciones administrativas con `requires_premium = true`: el título debe estar publicado, disponible, tener una fuente HTTPS, permiso comercial explícito, un fundamento de al menos 40 caracteres, análisis de licencia y URL HTTPS de evidencia en uno de los tres campos aceptados. Esta validación se aplica mediante las políticas de escritura RLS, además de la comprobación del formulario de administración y del endpoint de Checkout.


## Rendimiento de biblioteca

Se añade un índice B-tree sobre `public.user_library(movie_id)` para cubrir la clave foránea hacia `movies(id)` y evitar búsquedas secuenciales al borrar o actualizar títulos referenciados. No se eliminan índices anteriores basándose únicamente en métricas de uso recientes.


## Revisión transversal de medios, derechos y afirmaciones de idioma — 2026-12-04

Esta medición amplía el alcance de la auditoría de 2026-11-28: en lugar de contar solo `video_url IS NOT NULL`, toma las filas publicadas con `status = 'available'` y busca URLs cuyo formato coincide con los validadores actuales del reproductor (vídeo MP4/WebM, audio admitido, pistas directas o embeds de proveedores aprobados). Es una comprobación estructural de URL, **no** una prueba de disponibilidad de red, decodificación real, autorización contractual ni alcance territorial.

| Indicador | Resultado |
| --- | ---: |
| Fichas totales | 385 |
| Fichas publicadas | 381 |
| Fichas publicadas y marcadas `available` | 254 |
| Fichas marcadas `available` con una fuente de formato compatible | 192 |
| Filas con `audio_url` directo | 0 |
| Filas con `audio_tracks` directas no vacías | 0 |
| Marcas históricas `has_latin_spanish = true` | 47 |
| Marcas históricas de Audio Latino con pista directa registrada | 0 |

Los 192 registros con formato compatible se distribuyen así: conciertos 2, documentales 45, películas 4, series 12 y cortometrajes 129. Anime, manga, podcasts y audiolibros tienen páginas externas registradas, pero no una URL de reproductor interno compatible en esta medición.

### Declaraciones de reutilización y revisión

Entre las 192 filas con fuente de formato compatible:

| Campo de metadatos | Filas |
| --- | ---: |
| `commercial_reuse_permitted = true` | 175 |
| `commercial_reuse_permitted = false` | 0 |
| Indicador de reutilización comercial ausente | 17 |
| `commercial_reuse_basis` no vacío | 179 |
| `rights_checked_on` presente | 188 |
| `audiovisual_rights_status` presente | 0 |

Estos campos recogen lo que el catálogo declara; no certifican que la copia, el doblaje, la banda sonora, los subtítulos, los intérpretes y las restauraciones estén despejados para streaming comercial en Colombia. No se cambió ningún permiso ni dato de derechos durante esta revisión.

### Rectificación de Audio Latino en la interfaz

Las 47 marcas históricas de `has_latin_spanish` no bastan para demostrar una pista de audio reproducible. La UI ahora separa:

- **AUDIO LATINO VERIFICADO:** exige una pista directa de audio aceptada por el validador, un código regional latinoamericano explícito (por ejemplo, `es-419`, `es-MX` o `es-CO`) y `verified = true` en la pista.
- **ESPAÑOL LATINO INDICADO POR FUENTE:** el código regional aparece en metadatos del proveedor, pero NOIR VAULT no tiene una pista directa verificada.
- **AUDIO EN ESPAÑOL · VARIANTE POR CONFIRMAR:** la fuente declara únicamente `es` genérico, sin confirmar variante regional.

El idioma `es-ES` no se cuenta como español latinoamericano y la etiqueta genérica `es` tampoco. La interfaz no transforma una página externa en una pista de audio interna. La base de datos permanece sin cambios: 0 URLs de audio y 0 pistas directas no vacías.

### Regla operativa

No habilitar el reproductor interno ni activar una suscripción de pago basándose únicamente en `status = 'available'`, `reader_url`, `audio_languages`, `has_latin_spanish` o una declaración de reutilización. Revisar la fuente exacta, que la URL responda y se decodifique en los dispositivos soportados, la cadena de derechos aplicable en Colombia y la pista regional de audio, antes de cambiar cualquier permiso. Mantener las fichas externas como enlaces de consulta mientras no exista una pista interna compatible y autorización demostrable.


## Hallazgo adicional de notas de revisión pendientes — 2026-12-04

La lectura completa de las nueve páginas del filtro público `/api/catalog?playback=internal` del staging integrado devolvió 175 medios internos. En los 175 se observan los campos `commercial_reuse_permitted = true`, `commercial_reuse_basis`, `license_basis` y al menos una URL HTTPS de evidencia.

Sin embargo, **70** de esas fichas declaran Public Domain Mark 1.0 en el campo `license`. En **68** de las 70 también existe `content_metadata.rights_review_note` con una advertencia sustantiva: revisión documental preliminar, no dictamen jurídico; confirmar titular, primera comunicación pública y ausencia de derechos independientes de restauración o música añadida **antes de explotación comercial**. Son 68 cortometrajes históricos. Los 68 tienen simultáneamente `commercial_reuse_permitted = true` y una base comercial escrita. Esto deja una contradicción entre el permiso booleano y una nota que aún condiciona expresamente la explotación comercial.

El PDM por sí solo no concede una licencia ni garantiza que no existan otros derechos; Creative Commons indica que puede haber otros derechos o restricciones por jurisdicción, privacidad, imagen y derechos morales. La Ley 23 de 1982 debe analizarse en su versión vigente: el artículo 26 remite al 27 cuando el titular cinematográfico sea una persona jurídica; el artículo 27 vigente establece, en general, 70 años desde el final del año calendario de la primera publicación autorizada y prevé un cómputo desde la creación si no hubo publicación autorizada durante los 50 años siguientes. No basta con una fecha de rodaje o con el PDM de Commons para despejar todos los elementos de la copia concreta. Fuentes: [Creative Commons PDM 1.0](https://creativecommons.org/publicdomain/mark/1.0/), [Ley 23 de 1982 — Cancillería, arts. 26–27](https://www.cancilleria.gov.co/normograma/compilacion/docs/ley_0023_1982.htm).

### Medida preparada

Se añadió a `main` la migración `supabase/migrations/20261204194000_require_resolved_media_rights_notes_for_playback.sql`. Su política restrictiva conserva los registros y el acceso de administración, pero exige para visitantes y miembros no administradores: permiso comercial explícito, fundamento comercial y de licencia, evidencia HTTPS, y ausencia de notas pendientes tanto en `rights_review_note` como en `commercial_reuse_review_note`. De esa forma, la nota de revisión no puede coexistir con acceso de reproducción no administrativa.

También se extendió `scripts/test-initial-migration-order.sh` para comprobar que las políticas anon y authenticated incluyan los filtros de notas pendientes y evidencia.

**Estado de aplicación:** el intento de aplicar esta migración al proyecto Supabase `ptnmewlckvgbzfrlvdow` fue rechazado por el conector con un error de permisos. Por lo tanto, la migración está versionada en GitHub, pero **todavía no está aplicada en la base de datos**. Mientras no se aplique, los 68 registros pueden seguir apareciendo en la API pública. No se modificaron filas, banderas comerciales, licencias, URLs ni créditos. La medida debe considerarse pendiente hasta que la aplicación y el comportamiento RLS se verifiquen.


## Filtro temporal en la API de catálogo por notas de revisión — 2026-12-04

Se añadieron condiciones en `app/api/catalog/route.ts` para que visitantes y miembros no administradores no reciban fichas que tengan simultáneamente notas pendientes (`rights_review_note` o `commercial_reuse_review_note`) y medios reproducibles (vídeo, vídeo alternativo, audio, pista validada o embed). Se conserva la visibilidad de las fichas de metadatos sin medios, incluidas las 122 importadas desde Wikidata, y la ficha por ID aplica la misma regla. Las cuentas administradoras quedan exentas del filtro de la aplicación al comprobar su propio perfil `role=admin`.

Verificación en staging `dpl_7HRSnApknvcXyFXn1WHN9ty8Tonw`, commit `a9619364bd329fa6fe4530f2e9d103e1bf2f4d82`:
- 107 medios internos: cero fichas con notas pendientes.
- 51 lectores externos: cero URLs de reproducción interna.
- 122 fichas `source_pending`: todas conservadas como metadatos sin medios.
- 4 próximas.
- Detalle por ID: un título con nota y medio interno queda oculto; otro con evidencia y sin nota sigue visible.
- CI #983 exitoso, incluida prueba de políticas RLS en una base desechable.

**Límite importante:** la regla de API no protege llamadas directas a Supabase Data API. La migración `20261204194000_require_resolved_media_rights_notes_for_playback.sql` aún no está aplicada a la base compartida porque las acciones de lectura y escritura del conector Supabase devuelven un error de permiso. La migración está probada en CI, no en producción. Hasta aplicarla y validar RLS live, las 68 filas podrían continuar siendo visibles con sus URLs desde el Data API directo y la auditoría no puede considerarse cerrada.


## Protección de la ficha individual — staging 2026-12-04

La API del catálogo y la ficha individual se protegen ahora con la misma regla de visibilidad. Se comparte `shouldHidePlayableMediaForNonAdmin`: visitantes y miembros no administradores no reciben una ficha con medio reproducible y nota de revisión pendiente; las fichas sin medios permanecen visibles como metadatos y el administrador conserva acceso de revisión. La lectura de la ficha también gobierna `generateMetadata`, por lo que el detalle bloqueado devuelve 404 y no expone el título en el HTML/SEO público.

Verificación en `dpl_ER93pLhPvask9WEU5DLpbvtt6xr2`:
- `LE ROMAN DE MAX (1912)` con nota pendiente: HTTP 404; sin título ni CTA de reproducción.
- `CAMINANDES 3: LLAMIGOS` sin nota pendiente: HTTP 200; título y CTA de reproducción presentes.
- CI #988, run `47416581300`: SUCCESS con la nueva suite `catalog-rights-visibility`.
- API: 107 internos sin notas pendientes, 51 externos, 122 pendientes de fuente sin URL multimedia y 4 próximos.
- Staging no registró logs warning/error/fatal durante la última ventana consultada de 30 minutos.

La protección de página/API sigue siendo una barrera de aplicación, no reemplaza RLS. La migración `20261204194000_require_resolved_media_rights_notes_for_playback.sql` aún no está aplicada en Supabase debido al error de permisos del conector. El Data API directo puede seguir siendo una vía de lectura de filas afectadas hasta aplicar y verificar dicha migración.



## Flujo del reproductor y verificación Premium — 2026-12-04

La navegación `/?watch=<id>` fue revisada en el cliente. Los títulos visibles usan el listado servido por `/api/catalog`; las fichas fuera de la página visible se recuperan por `/api/catalog?id=<id>`, no por consulta directa del navegador a `movies`. La ruta por ID valida UUID, consulta solo filas publicadas y aplica el mismo filtro de derechos a perfiles no administradores. Las respuestas son privadas y sin caché compartida (`Cache-Control: private, no-store`, `Vary: Cookie`).

Pruebas en staging `dpl_ER93pLhPvask9WEU5DLpbvtt6xr2`:
- Recorrido de las 15 páginas: 284 fichas, HTTP 200 en todas.
- `LE ROMAN DE MAX (1912)` por ID: HTTP 200, cero resultados.
- `CAMINANDES 3: LLAMIGOS` por ID: HTTP 200, una ficha.
- Fichas públicas con `requires_premium=true`: **0 de 284**.

La prueba confirma el control de derechos dentro de la API usada por el reproductor. No confirma el control de membresía Premium porque no hay un título Premium público de prueba. No inferir que la etiqueta visual Premium equivale a autorización verificada ni que el acceso de pago esté listo.

La política RLS de derechos sigue pendiente de aplicación a Supabase, debido a que el conector continúa rechazando tanto lectura de estado/migraciones como escritura con error de permisos. No publicar Production hasta que se aplique y verifique la política en la base compartida.



## Protección de membresía Premium en aplicación y RLS — 2026-12-04

Se cerraron rutas de acceso adicionales al contenido `requires_premium`:
- API de catálogo: el listado, la consulta por ID y sus contadores excluyen títulos Premium salvo para el administrador o una cuenta cuya propia tabla `subscriptions` tenga estado `active` o `trialing` y fecha `current_period_end` futura.
- Ficha individual: devuelve 404 cuando el título es Premium y no existe entitlement vigente.
- Reproductor: vuelve a consultar el título mediante `/api/catalog?id=...` al iniciar la reproducción Premium; no confía en datos previamente cargados si la membresía expiró.
- Mi lista y Mi cuenta: omiten los títulos Premium de favoritos e historial cuando el entitlement no se valida.
- Readiness de Checkout: tanto el filtro de base como el helper `hasSafePremiumPlayback` descartan notas no vacías o malformadas en `rights_review_note` y `commercial_reuse_review_note`. Esto es importante porque el helper de Checkout usa una consulta de servidor que no debe depender de RLS para filtrar contenido con revisión pendiente.

Se creó `supabase/migrations/20261204220000_require_active_subscription_for_premium_media.sql` con políticas restrictivas:
- Visitantes anónimos no pueden leer filas Premium.
- Usuarios autenticados solo pueden leerlas con suscripción propia `active` o `trialing` no vencida.
- El administrador mantiene acceso para revisión.
- Se mantiene además la migración separada de notas de derechos `20261204194000_require_resolved_media_rights_notes_for_playback.sql`.

Las pruebas automatizadas incluyen la regla de fecha/estado y la ejecución de la cadena completa de migraciones en PostgreSQL desechable, con fixtures para visitante, miembro sin suscripción, miembro activo, en prueba, vencido, en mora y administrador.

**CI #999:** SUCCESS para commit `f752ad3eea4d5b93539ed214a6dd889d3f82abc0`; esa ejecución incluyó la migración Premium, sus pruebas RLS y la suite de entitlement. El commit posterior `5533445042af929c110b2df3008472c438762926` añade revalidación inmediata de reproducción y filtros finales de readiness; su CI #1005 todavía figuraba pendiente sin jobs iniciados al momento de esta anotación.

**No asumir que la migración ya está activa en Supabase:** el conector continúa denegando permisos incluso para leer el proyecto. Las dos migraciones de derechos y Premium están en Git y probadas en base temporal de CI, pero no se aplicaron ni verificaron contra el proyecto compartido. La aplicación puede ocultar contenido, pero solo la RLS live protege la Data API directa.

El staging aún no contiene títulos Premium públicos para hacer una prueba real de suscripción y reproducción. No realizar cobros ni promover a Production hasta recuperar permisos Supabase, aplicar y comprobar las dos migraciones y probar el flujo con un título Premium autorizado.


## Revisión de Premium y staging actualizado — 4 de diciembre de 2026

- GitHub Actions CI #1005 (run 47443008037), commit 5533445042af929c110b2df3008472c438762926: **SUCCESS**.
- Vercel staging `dpl_8NJtGgnAX2NJWNBj5HEVUDEbCV3L` está **READY** con el código de revalidación de entitlement Premium antes de iniciar la reproducción. Build Next.js, lint, tipos, 29/29 páginas estáticas y funciones serverless terminaron correctamente.
- Los dos aliases de staging se asignaron a este deployment. El alias canónico `noir-vault-psi.vercel.app` permanece asignado al deployment anterior de Production; no hubo promoción ni cambio productivo.
- Los logs warning/error/fatal del staging en la ventana de 30 minutos consultada no devolvieron registros.
- El SQL final conserva la política `Subscriptions select own` para que cada usuario lea solo sus propias suscripciones; la limpieza de una política heredada usa otro nombre. La cadena de pruebas automatizadas confirma la política canónica y los casos de acceso activo, trialing, vencido y past_due.
- La migración de derechos `20261204194000_require_resolved_media_rights_notes_for_playback.sql` y la migración Premium `20261204220000_require_active_subscription_for_premium_media.sql` siguen pendientes de confirmación live porque el conector Supabase deniega lectura y migración. No inferir que las políticas están activas solo porque CI las probó en una base desechable.
- El catálogo público de staging previamente auditado no contiene títulos `requires_premium=true`; queda pendiente la prueba real de membresía Premium y reproducción con un título autorizado. Las pruebas reales de Android y confirmación de correo también continúan pendientes.

**Conclusión:** la barrera de aplicación y la revalidación Premium están integradas y CI está verde; la protección de base de datos compartida sigue sin verificación. No publicar Production ni habilitar cobros hasta aplicar y comprobar las dos migraciones RLS, terminar las pruebas de extremo a extremo y revisar derechos.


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
