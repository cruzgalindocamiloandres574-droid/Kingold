# Auditoría de prepublicación — NOIR VAULT

**Fecha de verificación:** 1 de diciembre de 2026  
**Alcance:** comprobaciones de solo lectura sobre la versión pública de Vercel, la API de catálogo, Supabase, GitHub y el endpoint de preparación de Checkout.

> Este informe describe el estado comprobado. No equivale a una certificación legal, una prueba completa de extremo a extremo ni una confirmación de despliegue en Netlify.

## Estado de publicación

- La URL pública verificada durante esta auditoría fue `https://noir-vault-psi.vercel.app`.
- El último despliegue de producción confirmado como `READY` sigue asociado al commit `731e51c96796c1b05ff767847d18f33543789b79`.
- Los cambios de preparación para Netlify están en GitHub, pero no se confirmó un sitio Netlify conectado ni un despliegue exitoso.
- `vercel.json` tiene desactivados los despliegues automáticos desde Git. Los commits posteriores no deben considerarse publicados por el solo hecho de existir en `main`.
- La versión Hobby de Vercel no debe usarse como alojamiento de producción de un servicio comercial. Mantener la migración a un alojamiento compatible con el uso comercial antes de cobrar.

## Comprobaciones públicas

Las siguientes páginas devolvieron HTTP 200 en la versión pública verificada:

- `/`
- `/login`
- `/registro`
- `/recuperar`
- `/planes`
- `/admin`
- `/mi-lista`
- `/cuenta`
- `/auth/callback`

También devolvieron HTTP 200 `/robots.txt`, `/sitemap.xml` y `/api/catalog`.

No se detectaron errores de ejecución agrupados por Vercel en las últimas 24 horas de la consulta.

## Catálogo público

La API pública `GET /api/catalog` informó 352 registros visibles en 18 páginas, con páginas de 20 registros y 12 en la última página. Los contadores comunicados por la API fueron:

| Estado de acceso | Registros |
|---|---:|
| Disponibles | 226 |
| Con medio integrado en NOIR | 175 |
| Enlace de proveedor externo | 51 |
| Próximamente | 4 |
| Fuente pendiente | 122 |

Desglose por formato devuelto por `GET /api/catalog?type=<formato>`:

| Formato | Total visible | Disponibles | Medio integrado | Fuente externa | Próximos | Pendientes |
|---|---:|---:|---:|---:|---:|---:|
| Películas | 144 | 19 | 3 | 16 | 3 | 122 |
| Series | 12 | 11 | 11 | 0 | 1 | 0 |
| Anime | 23 | 23 | 0 | 23 | 0 | 0 |
| Manga | 2 | 2 | 0 | 2 | 0 | 0 |
| Podcasts | 6 | 6 | 0 | 6 | 0 | 0 |
| Documentales | 44 | 44 | 43 | 1 | 0 | 0 |
| Audiolibros | 3 | 3 | 0 | 3 | 0 | 0 |
| Conciertos | 2 | 2 | 2 | 0 | 0 | 0 |
| Cortometrajes | 116 | 116 | 116 | 0 | 0 | 0 |

Las pruebas de paginación (páginas 1, 2 y 18) y de filtros `internal`, `external`, `soon` y `pending` devolvieron HTTP 200. Los IDs de los registros de cada página probada fueron únicos.

**Interpretación importante:** “medio integrado” indica que la ficha tiene un campo de medio reconocido por la API; no certifica por sí solo que el archivo siga disponible, que todas las pistas reproduzcan en todos los dispositivos ni que exista licencia comercial. Los enlaces externos salen del sitio y dependen del proveedor. En películas, la API solo informa 3 medios integrados y 16 enlaces externos disponibles.

## Pagos y derechos

- `GET /api/checkout` respondió `ready: false` y `premiumContentCount: 0`.
- La ruta de Checkout exige usuario autenticado, clave Stripe de prueba, precio configurado y al menos una ficha Premium disponible con evidencia HTTPS y base de reutilización comercial registrada.
- No se debe activar Stripe Live ni anunciar una membresía cobrable mientras el catálogo Premium no cumpla esos requisitos y el flujo de compra/webhook no haya sido probado de extremo a extremo.
- Una base de derechos registrada en metadatos no sustituye una revisión real del contrato, licencia o permiso de distribución.

## Bloqueos antes del lanzamiento

1. **Alojamiento comercial:** confirmar el sitio Netlify, el despliegue y las variables de entorno; no se confirmó aún una URL `.netlify.app`.
2. **Políticas y contacto:** las cuatro rutas `/privacidad`, `/terminos`, `/contacto` y `/aviso-legal` ya tienen páginas informativas provisionales en la rama principal de GitHub, y el pie de página ahora enlaza a ellas. Se marcaron `noindex` y se dejaron fuera del sitemap porque no son documentos legales definitivos. La versión pública anterior seguirá devolviendo 404 para esas rutas hasta que exista un nuevo despliegue. Falta completar la identidad legal del operador, datos de contacto y las políticas definitivas de tratamiento de datos, pagos, cancelaciones, derechos y reclamaciones. No completar esos datos con valores inventados.
3. **Reproducción de películas:** solo 3 películas visibles tienen un medio integrado; 16 de las disponibles llevan a fuentes externas y 122 están pendientes.
4. **Reproducibilidad de dependencias (corregido el 2 de diciembre de 2026):** el repositorio ahora incluye `package-lock.json` (lockfileVersion 3). GitHub Actions instala mediante `npm ci --no-audit --no-fund` y usa la caché de npm. La ejecución posterior a la fusión en `main`, GitHub Actions #766, terminó `success` para instalación, build/TypeScript, ESLint y las cinco suites automatizadas.
5. **Auth:** las rutas de login, registro y callback responden HTTP 200, pero esto no demuestra que el correo de confirmación real complete el recorrido correctamente en el nuevo dominio. Repetir la prueba de correo tras fijar la URL final y los redirects de Supabase.
6. **Supabase Auth:** el asesor de seguridad reporta que la protección contra contraseñas filtradas está desactivada. Revisar su disponibilidad en el plan vigente y habilitarla cuando sea posible sin incurrir en un coste no autorizado.

## Criterios para cerrar la publicación

- URL Netlify final confirmada y despliegue de producción verificado.
- Variables de entorno configuradas en Netlify, sin secretos en el repositorio y manteniendo Stripe en modo de prueba.
- URL de sitio y callback de Supabase actualizados y prueba real de registro, confirmación, inicio y recuperación de contraseña completada.
- Páginas definitivas de privacidad, términos, contacto y aviso legal publicadas con los datos correctos del operador.
- Reproducción probada por tipo de fuente y dispositivo; solo activar material con derechos y evidencia verificados.
- Lockfile agregado y CI verde para una compilación y lint reproducibles.
- Checkout, webhook, portal, cancelación y sincronización de suscripción probados en Stripe Test.
- Stripe Live solo después de una autorización explícita y revisión de derechos, impuestos, identidad comercial y condiciones de alojamiento.

## Referencias internas

- Configuración Netlify: `netlify.toml`
- Guía de migración: `docs/NETLIFY_MIGRATION.md`
- Checkout: `app/api/checkout/route.ts`
- Catálogo: `app/api/catalog/route.ts`
- CI: `.github/workflows/ci.yml`


## Verificación de compilación y CI

- El commit de documentación de esta auditoría no siempre tiene estados propios porque `.github/workflows/ci.yml` ignora cambios limitados a `docs/**` y archivos Markdown.
- La validación más reciente de código de la rama `main` es GitHub Actions run **#714**, commit `5007d2d7163b7f9fb264bfa108c12628a75891b8`, resultado `success`.
- Los pasos de instalación, build optimizado de Next.js/TypeScript, ESLint y pruebas de guard Stripe terminaron todos correctamente.
- Los commits posteriores consultados son cambios de documentación; no introducen código de aplicación posterior al commit validado.
- No se pudo ejecutar una compilación local en el entorno aislado porque este no pudo resolver `github.com`; la validación de build se basa en GitHub Actions.
- No hay un conector de Netlify disponible en esta sesión y no se confirmó el hostname final de Netlify. La existencia de `netlify.toml` y de esta guía no implica que el sitio ya esté conectado o desplegado.


## Cambios posteriores a la auditoría inicial

- Se añadieron páginas provisionales para privacidad, términos, aviso legal y contacto. Su texto explica qué información del operador sigue pendiente y evita inventar una dirección, correo o entidad legal.
- Se añadieron los enlaces a esas cuatro páginas en el pie de página de la portada.
- Las páginas se marcaron `noindex, nofollow` y no se incluyeron en el sitemap mientras no se completen y revisen como documentos legales definitivos.
- Los cambios están en la rama `main` de GitHub; no están confirmados en la versión pública porque no hay un despliegue nuevo verificado.


## Resultado de la vista previa posterior a los cambios legales

- Se creó una vista previa desde el commit `43c2ed16d4c8e5729650ecf12bf75505ef5ccbc6`. Next.js completó la compilación optimizada, pero la verificación de tipos detuvo el build: la propiedad `paragraphs` estaba marcada como obligatoria en secciones que solo contienen listas.
- Se corrigió el tipo en `app/legal-page.tsx` haciendo opcional `paragraphs`. El arreglo quedó guardado en el commit `088bc826ef4dd03d229e01d5c690b504783dd03c`.
- La comprobación de estados de CI de GitHub no devolvió estados para ese commit.
- No se pudo crear una segunda vista previa para verificar el arreglo: Vercel devolvió `402 payment_required` por el límite diario gratuito de despliegues de API (más de 100; reintento indicado por Vercel en 24 horas). No se subió el plan ni se intentó eludir el límite.
- La vista previa que falló no es producción. El dominio público y el alias de producción permanecen sin cambios. La corrección de tipos sí quedó cubierta por el build exitoso posterior de GitHub Actions #714; sin embargo, todavía falta una vista previa desplegada para probar las rutas en un host actualizado.


## Corrección preventiva del reproductor de audio

- Se detectó en `app/page.tsx` que, al seleccionar una pista alternativa de `audio_tracks`, el código podía asignar su URL al elemento de vídeo HTML.
- Se corrigió la selección para mantener por separado las fuentes de vídeo y las de audio. El reproductor de vídeo ya no recibe archivos de audio como fuente.
- La selección de varias pistas se considera solo para fichas sin vídeo principal ni vídeo alternativo. En fichas de vídeo, las pistas de audio adicionales registradas se señalan como pendientes de sincronización en vez de ofrecer un selector que no puede funcionar correctamente.
- La consulta de solo lectura sobre Supabase encontró actualmente 0 fichas disponibles con pistas adicionales en `audio_tracks`; no se alteraron filas ni permisos.
- Cambio guardado en el commit `0c154fc1190d6521d84b8a0cad67cb8d07b738f5`.
- El cambio requiere compilación y pruebas en una vista previa antes de llegar a producción. La verificación de despliegues continúa bloqueada por el límite diario gratuito de Vercel descrito arriba.


## Calidad de fuentes y límites de la verificación

- La consulta de Supabase identificó las fuentes integradas disponibles repartidas entre Wikimedia Commons, Archive.org, Blender, YouTube no-cookie, Vimeo y otros proveedores. La existencia de una URL HTTPS no se consideró prueba de reproducción completa.
- Se consultó el esquema actual de `audio_tracks`: no hay fichas disponibles con pistas alternativas registradas. Por eso la corrección anterior es preventiva para los lotes futuros; no certifica reproducción de archivos.
- No se pudo medir la duración real de todos los vídeos, comprobar todos los códecs, verificar cada URL desde Android ni confirmar que una fuente permanezca disponible durante toda la reproducción.
- Antes de la publicación comercial debe hacerse una prueba manual de reproducción completa de cada fuente integrada representativa por host y formato, con especial atención a los vídeos Wikimedia/VP9 y los fallbacks QuickTime/MP4.


## Endurecimiento de sesión — 1 de diciembre de 2026

- Se revisó el middleware de Supabase que actualiza las cookies de sesión.
- Se detectó que las cabeceras opcionales recibidas junto con la actualización de cookies se aplicaban después de `Cache-Control: private, no-store` y, por orden de escritura, podían sustituir esa política.
- Se corrigió `middleware.ts` para preservar las cabeceras no relacionadas y establecer al final `Cache-Control: private, no-store`, `Expires` y `Pragma`. Así se mantiene la política privada de las respuestas que refrescan o eliminan cookies de autenticación.
- El cambio quedó en el commit `fab664c9ec32e5f3e5700bd1897f9b5b82e95c0d`.
- La corrección es de código y aún no está publicada ni validada por una nueva compilación. La cuota diaria gratuita de despliegues Vercel sigue siendo el bloqueo para una vista previa; no se elevó el plan ni se intentó eludir el límite.


## Compatibilidad de enlaces de autenticación — 1 de diciembre de 2026

- Se revisó la rama correcta de la solicitud #42: sí incluía `/auth/confirm` y un helper compartido, pero estaba muy atrasada respecto a `main` (57 commits) y no actualizaba el reenvío ni la recuperación con la URL canónica. Se cerró como sustituida después de portar el comportamiento necesario directamente a `main`, no porque faltara la ruta en su propia rama.
- Se añadió `app/auth/confirm/route.ts` como ruta de compatibilidad que reutiliza el manejador existente de `/auth/callback`; por tanto conserva el intercambio PKCE, la verificación allowlist de `token_hash` y la protección de destinos internos.
- Registro, reenvío de confirmación y recuperación de contraseña ahora usan `/auth/confirm` como destino canónico y mantienen sus parámetros `next`.
- Commits: `613aa4a7018ca7dd23049e2cb42798961c90706d`, `82feafb05c05cc18cd966e148ecefd3e41382d25`, `01f904cd3ebd34bf53cbf14509b5097ce7c7f3f0` y `8af0d0a99291b064728c6246afbd878d7dea0a20`.
- Pendiente: confirmar que `/auth/confirm` figure en Redirect URLs permitidas de Supabase y completar una prueba real de registro, confirmación y recuperación desde el dominio final. La modificación de código por sí sola no verifica el correo recibido ni la configuración del panel de Supabase.


## Aislamiento de Stripe Test frente a Producción — 1 de diciembre de 2026

- Se detectó que el código previo aceptaba una clave Stripe Test en un despliegue Production y podía sincronizar el resultado del webhook en el proyecto Supabase real si posteriormente se añadían títulos Premium elegibles.
- Se añadió `lib/stripe-test-config.ts` como guard común: bloquea Vercel/Netlify Production, exige una clave Stripe de prueba, secreto de webhook, precio de prueba y una variable `STRIPE_TEST_SUPABASE_PROJECT_REF` que coincida exactamente con la URL de un proyecto Supabase distinto del proyecto de producción `ptnmewclkvgbzfrlvdow`.
- Checkout, portal, webhook y la pantalla de planes usan ahora este guard. En producción, el estado de Stripe de prueba se informa como deshabilitado y los endpoints de prueba responden sin escribir datos.
- Se añadieron ocho pruebas automatizadas de configuración de entorno y el workflow de CI ahora las ejecuta con Node.js 22 además de build y lint. No se cambió la versión Node de los entornos de despliegue.
- Se documentó la nueva variable en `.env.example`, `README.md` y `docs/NETLIFY_MIGRATION.md`.
- Commits principales: `c3fb56df857b23d572e4dcef496500347ef03732` (guard), `5bde4d32d47ca2bb1036c2657a368f66cdb4bcf3` (pruebas), `60a5c072e7e9737a6d3c5c7b881c99a97a97344a` (Checkout), `22ac244e651fec1bf5ecd8c7d33532c4c99f0893` (portal), `390e9657c15d479ec205099e5e017f611268b6f2` (webhook), `103b58a5c24946cde6c38c93460d34e1ccdb3290` (planes) y `85b3c2551e02e3166b9a3eac5b5ae2d026717fa3` (CI).
- Estado de prueba: no se creó un proyecto Supabase adicional ni se configuraron credenciales Preview. Por tanto Stripe Test queda cerrado también en Preview hasta que exista una base aislada. Stripe Live no se activa y no se hizo ningún cobro.
- El build y las pruebas de esta serie de cambios quedan pendientes de la nueva ejecución de GitHub Actions. No se ha desplegado a producción.


### Validación automatizada de aislamiento Stripe

- GitHub Actions run **#713** completó correctamente los pasos de instalación, Next.js/TypeScript build, ESLint y pruebas del guard; todos terminaron `success`.
- Las ocho pruebas de `lib/stripe-test-config.test.ts` validaron Preview de Vercel/Netlify con Supabase aislado, bloqueo de Production, rechazo de base de datos de producción, validación de URL/ref, rechazo de claves Live y compatibilidad controlada con la variable heredada.
- El cambio está en `main`; el PR de validación #45 se cerró sin fusionarse porque solo contenía un comentario temporal de CI. El PR #41 que originó la propuesta también se cerró como sustituido por la adaptación ya validada en `main`.
- Esta comprobación automatizada no incluye un registro real, un correo real ni una compra Stripe. Tampoco implica que la versión pública esté actualizada.


## Endurecimiento adicional de Checkout — 1 de diciembre de 2026

- Se endureció la elegibilidad Premium para exigir que las URLs de evidencia de derechos y los medios comiencen con `https://` seguido de un host no vacío, en lugar de aceptar cualquier texto después del esquema.
- Se agregó una segunda consulta de suscripción inmediatamente después de adquirir el bloqueo atómico de Checkout. Esto cubre la ventana en que un webhook puede guardar una suscripción pagada y liberar el bloqueo mientras otra solicitud ya pasó la comprobación inicial.
- Si la comprobación posterior detecta una suscripción en curso o falla, se libera únicamente el UUID del bloqueo que acaba de adquirir esta solicitud y Checkout se cierra con 409/503.
- Cambio en commit `5007d2d7163b7f9fb264bfa108c12628a75891b8`. Pendiente de nueva ejecución CI; no se desplegó a Producción.


## Verificación de permisos de suscripción y perfiles — 1 de diciembre de 2026

- El historial Supabase confirma las migraciones `20261129034334_grant_service_role_subscription_access` y `20261129034956_grant_service_role_profile_id_read` ya aplicadas.
- Consulta de privilegios de solo lectura: `service_role` tiene SELECT/INSERT/UPDATE sobre `public.subscriptions`, no tiene DELETE; no tiene SELECT de tabla completa sobre `public.profiles`, pero sí SELECT de la columna `id`; no puede leer `display_name`. `anon` no tiene SELECT sobre `profiles.id` ni sobre `subscriptions`.
- Los archivos de esas migraciones están presentes en `main`. No se volvió a ejecutar ninguna migración ni se modificó la base de datos durante esta revisión.
- La segunda validación de Checkout quedó aprobada por GitHub Actions **#715**: instalación, build, lint y pruebas de aislamiento Stripe terminaron `success`.
- Los PR #39 y #40 se cerraron como sustituidos por los cambios y migraciones ya registrados en `main`; el PR temporal #46 se cerró sin fusionar tras completar CI.


## Política de despliegue Vercel

- Se conserva `git.deploymentEnabled: false` en `vercel.json`: ningún push a GitHub debe desplegar automáticamente a Vercel mientras la migración comercial siga pendiente.
- La solicitud #36 proponía volver a habilitar despliegues automáticos desde `main`; se cerró y diferió porque eso podría publicar cambios sobre el proyecto Hobby antes de la migración.
- No se creó un despliegue nuevo ni se cambió el alias público durante esta sesión.


## Estado público y autenticación tras los cambios

- El alias público `noir-vault-psi.vercel.app` sigue asociado al despliegue de Producción `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`. Los commits recientes en `main` no se han publicado.
- El último despliegue de Vercel observado es una vista previa con error; los últimos intentos automáticos de Producción aparecen cancelados. No se volvió a crear ningún despliegue porque el proyecto alcanzó el límite diario gratuito y `git.deploymentEnabled` continúa desactivado.
- Consulta agregada de `auth.users`: 1 cuenta, 1 confirmada y 0 pendientes. No se consultaron ni copiaron direcciones de correo. `auth.audit_log_entries` no devolvió eventos en los últimos siete días, por lo que no hay registro reciente para reconstruir la incidencia original del correo.
- El código de registro, reenvío y recuperación ahora apunta a `/auth/confirm`, que comparte el verificador de `/auth/callback`; build y lint pasaron en CI. No se afirma que el enlace real de correo esté probado ni que la ruta nueva esté publicada.


## Revisión de variables Vercel sin revelar secretos

- Se inspeccionaron únicamente nombres, destinos y tipos de variables; no se solicitaron ni expusieron valores sensibles.
- `stripe_secret_client` está asignada solo a Production; `SUPABASE_SECRET_KEY` y `SUPABASE_SERVICE_ROLE_KEY` también están asignadas solo a Production. `STRIPE_SECRET_KEY` no aparece configurada.
- `STRIPE_WEBHOOK_SECRET` y `STRIPE_PRICE_ID` aparecen en Production, Preview y Development. La configuración pública de Supabase está presente en los tres destinos, pero no existe `STRIPE_TEST_SUPABASE_PROJECT_REF` ni un proyecto Supabase separado.
- Por diseño, el guard añadido no habilita Stripe Test en Preview sin clave de prueba en ese entorno y sin una referencia de Supabase aislada que coincida exactamente con la URL. No se copiaron variables, no se modificaron destinos y no se leyeron valores.


## Confirmación de acceso GitHub y validación final de CI — 1 de diciembre de 2026

- Se verificó la sesión autenticada de GitHub como `cruzgalindocamiloandres574-droid`.
- El repositorio `cruzgalindocamiloandres574-droid/Kingold` respondió con permiso de escritura y rama principal `main`.
- La última validación de código en `main` es el run #714: [GitHub Actions](https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/46767134368). El resultado fue `success` en instalación, build, lint y pruebas de aislamiento Stripe.
- Esta verificación no constituye una autenticación Sudo independiente del navegador ni demuestra que el usuario haya completado el desafío de GitHub Mobile; confirma la conexión de GitHub utilizada aquí y los permisos del repositorio.
- No se publicaron cambios ni se ejecutó ningún despliegue de Vercel o Netlify en esta verificación. El alias de producción sigue sin actualizarse.


## Verificación adicional de Vercel — 1 de diciembre de 2026, 20:50 (Colombia)

- La consulta del historial de Vercel mostró que la vista previa `dpl_AHHa1MtvSjpfedajchzAAMnWUEev`, basada en el commit `43c2ed16d4c8e5729650ecf12bf75505ef5ccbc6`, permanece en estado `ERROR`. El build alcanzó la compilación optimizada, pero la vista previa se creó antes de corregir el tipo de las secciones legales.
- El intento de Producción más reciente consultado, `dpl_3GjmSKwcqkZWpvidG7VKuWhEZhzo` (commit `f18bacb1f600c70cbcfc9d1433e743dbf1e5e4f6`), está `CANCELED` porque el paso de ignorar build devolvió código 0. No es una publicación correcta.
- El alias público `noir-vault-psi.vercel.app` sigue asociado al deployment anterior `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, que continúa en estado `READY` y corresponde al commit `731e51c96796c1b05ff767847d18f33543789b79`. Esto confirma que el sitio existente sigue respondiendo desde una versión antigua; no confirma que los cambios actuales estén publicados.
- La consulta de errores de ejecución de Vercel en Producción para las últimas 24 horas no encontró errores agrupados. Esto no sustituye una prueba funcional de registro, pagos ni reproducción.
- No se generó un nuevo despliegue ni se modificó el alias, la configuración del proyecto o las variables de entorno durante esta inspección.


## Ajustes de documentación de despliegue — 1 de diciembre de 2026

- Se añadió `docs/NETLIFY_CONNECT_FROM_ANDROID.md`, guía de conexión desde teléfono y selección explícita del plan Free.
- Se aclaró que la aplicación admite `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY` como credencial privada compatible del servidor.
- Se actualizó el README para identificar Vercel Hobby como alojamiento heredado no apto para el lanzamiento comercial y señalar la migración preparada a Netlify.
- Se mantienen desactivados los despliegues automáticos y las tareas programadas de importación durante la migración inicial.
- Commits: `1ab73a5b1f854d1de45819e8a3383ed5c0ef2917`, `6ce2b557455208b01da6b3b1ab53e4786cc2b314` y `34e7fcf8315f3058e303561369ba91752b52a13e`.
- Estos cambios son documentación únicamente; no contienen secretos ni modifican configuración de hosting, variables o bases de datos.


## Corrección de validación de subtítulos de Sintel — 1 de diciembre de 2026 (noche, Colombia)

- Al inspeccionar `app/api/subtitles/sintel/route.ts` se encontró que la expresión regular que extraía la duración del último cue estaba doblemente escapada. En un literal RegExp JavaScript eso buscaba caracteres literales de barra invertida y letra `d`, por lo que no encontraba timestamps válidos y devolvía duración cero.
- Se añadió `lib/subtitle-duration.ts` para extraer el final del último cue WebVTT, considerando horas, minutos, segundos, milisegundos y ajustes opcionales del cue.
- Se conectó el helper a la ruta de Sintel y se añadieron cuatro pruebas de regresión en `lib/subtitle-duration.test.ts`: final de subtítulos, ajustes de cue y más de una hora, archivo sin tiempos válidos y selección del último cue.
- Se añadió el script `test:subtitle-duration` y un paso dedicado en GitHub Actions.
- Commits de la corrección y pruebas: `53679ee5e88688b86a2aa5b8b231d193c993a787`, `13e7359fbdaf74f962c939c8c3ed319c3f69df41`, `d99c92b2dd72677084af44dd2930f05a68152dcd`, `863ee52dc536b08cb5bb582e6b3d5b3fbe9ca9bd`, `0972a8aa829d17a157aea58b058f07bb37fef1f6` y `83ed5dc4615ceb4ae80bf88d70214e9d62a417a9`.
- Se comprobó manualmente la lógica de cálculo con fixtures de 14:48, 1:00:01.500, y un último cue de 10:00:05. La ejecución Node de las pruebas y la compilación completa siguen pendientes del resultado de GitHub Actions para el commit final.
- La corrección de cálculo no habilita automáticamente el archivo de subtítulos: la ruta sigue rechazando las pistas cuyo último cue cubra menos del 90% de 14:48 (umbral 13:19.2). La nota de código existente dice que el archivo actual de Commons termina en 10:29; si continúa así, seguirá bloqueado por estar incompleto.
- No se modificó el catálogo, la base de datos, los permisos ni el estado de disponibilidad de títulos.


## Subtítulos españoles parciales de Sintel — verificación y publicación transparente

- Se verificó la página oficial de subtítulos TimedText de Wikimedia Commons y su historial. La versión actual contiene 26 cues; el primero comienza en 01:47.250 y el último termina en 10:29.800. El creador original indicado en el historial es `Neohitokiri~commonswiki`; la revisión visible más reciente es un traslado de página hecho por `JhsBot` el 11 de octubre de 2024.
- La ficha de vídeo de Commons informa una duración total de 14 minutos y 48 segundos. El último cue cubre 629.8 segundos, aproximadamente el 70.9% del vídeo; no cubre el final.
- La página de licencias de Wikimedia Commons aclara que el texto no estructurado de las páginas se licencia bajo CC BY-SA 4.0. La ruta de NOIR transforma el SRT a WebVTT, mantiene atribución al creador, enlaza fuente, historial y licencia, e indica la modificación de formato.
- Cambio de comportamiento: la ruta `/api/subtitles/sintel` ya no presenta la pista parcial como una respuesta fallida ni como completa. Sirve el WebVTT si encuentra timestamps válidos y declara `X-Subtitle-Completeness: partial|complete` y `X-Subtitle-Last-Cue-Seconds`. La ficha del cortometraje la etiqueta `Español (parcial, hasta 10:30)`, avisa que no cubre los 14:48 y enlaza al SRT original.
- Se conserva la validación: si no hay timestamps válidos, la ruta devuelve 422; si el contenido es parcial, se entrega solo con etiqueta explícita y atribución.
- Se agregaron cinco pruebas al helper de duración, incluyendo el timestamp real 00:10:29.800. Las cinco pasaron localmente con Node.js 22. GitHub Actions run **#727** para el commit `5283aa947009798768f5450d57a89ee505be544d` terminó `success`: instalación, build/TypeScript, ESLint, pruebas del guard de Stripe y pruebas de duración de subtítulos finalizaron correctamente.
- Fuentes consultadas:
  - TimedText/SRT y último cue: https://commons.wikimedia.org/wiki/TimedText:Sintel_movie_-_Blender_Fondation.ogv.es.srt
  - Historial y creador original: https://commons.wikimedia.org/wiki/TimedText:Sintel_movie_-_Blender_Fondation.ogv.es.srt?action=history
  - Duración original de 14:48: https://commons.wikimedia.org/wiki/File:Sintel_movie_-_Blender_Fondation.ogv
  - Licencia del texto de Commons: https://commons.wikimedia.org/wiki/Commons:Licensing
  - Licencia CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/
- Estos cambios no modificaron archivos audiovisuales, contenido del catálogo, registros de Supabase, pagos ni el despliegue público. El alias de Producción sigue en la versión anterior hasta que exista un alojamiento comercial configurado y una compilación de despliegue verificada.


## Resultado final de CI para la mejora de subtítulos — 2 de diciembre de 2026

- GitHub Actions run **#727**: [resultado exitoso](https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/46791731300).
- Commit validado: `5283aa947009798768f5450d57a89ee505be544d`.
- Pasos: instalación de dependencias, compilación optimizada de Next.js/TypeScript, ESLint, pruebas del guard Stripe y prueba de duración de subtítulos; todos en `success`.
- Las cinco pruebas de `lib/subtitle-duration.test.ts` pasaron, incluida la cobertura del último cue real de Sintel a 10:29.8.
- Esta validación confirma el código en GitHub, no un despliegue. Producción y el alias público continúan sin cambios.


## Estado de dominio de Producción comprobado tras la validación CI — 2 de diciembre de 2026

- La consulta de dominios de Producción del proyecto Vercel devolvió un único dominio adjunto y verificado: `noir-vault-psi.vercel.app`.
- No aparece un dominio personalizado adicional adjunto a este proyecto de Vercel. El dominio que el propietario tiene por fuera de Vercel aún no se ha identificado ni conectado en la configuración consultada.
- El último intento de despliegue de Producción que devolvió Vercel sigue `CANCELED`; la validación de GitHub Actions exitosa no publica ni actualiza el sitio.
- No se asignó ningún dominio, no se cambió DNS y no se modificó ningún alias durante la consulta.


## Diagnóstico de Vercel, rama de pagos y autenticación — 2 de diciembre de 2026

### Vercel: error histórico del build

- El último error de compilación consultado fue creado desde el commit antiguo `43c2ed16d4c8e5729650ecf12bf75505ef5ccbc6`. Vercel informa que TypeScript esperaba `paragraphs` en una sección legal que solo tenía `title` y `bullets`.
- En `main`, la interfaz de `app/legal-page.tsx` ahora declara `paragraphs?: string[]` y renderiza la propiedad opcionalmente. El build de GitHub Actions para el código actualizado terminó SUCCESS en run #727.
- La comparación entre el commit validado por CI `5283aa947009798768f5450d57a89ee505be544d` y `main` muestra cuatro commits posteriores, todos de documentación. Por tanto, el código de la aplicación en el último build de CI coincide con el código de la rama principal; no se debe tratar el error del commit viejo como un fallo del código actual.
- La producción activa sigue siendo el deployment READY `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, desde el commit `731e51c96796c1b05ff767847d18f33543789b79`. La versión actual de `main` todavía no está desplegada.

### Mercado Pago: protección incorporada solo a la rama experimental

- PR #38 se fusionó mediante squash dentro de `feat/mercadopago-test-subscriptions`, no en `main`. Commit de resultado: `820b683c1adf061e85a318f41b07ced930f2770e`.
- El cambio exige una referencia Supabase aislada para pruebas de Mercado Pago en todos los entornos, incluido desarrollo local. Los checks del commit de PR #38 antes de la fusión finalizaron SUCCESS. El commit de squash resultante no tiene todavía una ejecución CI propia registrada.
- PR #35 sigue abierto hacia `main`. Tras la actualización de la rama, GitHub lo reporta `mergeable = false`, `mergeable_state = dirty`. La comparación de ramas indica que la rama experimental está 340 commits adelantada y 89 commits atrasada respecto a `main`, con base común `53e469ff8cf6cd3cd5e5adc4f01b13b44d25bbd1`.
- No fusionar PR #35 ni migraciones Mercado Pago a Production. Resolver esta divergencia requiere una reconciliación de ramas y revisión de conflictos, seguida de CI y pruebas E2E aisladas.

### Confirmación de correo: código revisado, ajuste de Auth externo pendiente

- En `main`, el registro construye `emailRedirectTo` con la URL canónica `NEXT_PUBLIC_SITE_URL` y la ruta `/auth/confirm`. La ruta de confirmación delega en el mismo handler de `/auth/callback`, que soporta intercambio PKCE mediante `code` y verificación de token hash con los tipos OTP permitidos.
- El entorno Vercel consultado tiene `NEXT_PUBLIC_SITE_URL=https://noir-vault-psi.vercel.app` configurado para Production, Preview y Development.
- No fue posible consultar desde las herramientas conectadas la configuración privada de Supabase Auth `Site URL`, `Redirect URLs` ni el template actual de Confirm signup. Los logs unificados visibles tampoco incluyen una fuente de Auth independiente.
- Por eso el error histórico de confirmación no está resuelto ni diagnosticado hasta verificar en Supabase Authentication → URL Configuration que el Site URL sea el host canónico y que esté permitido el callback exacto `https://noir-vault-psi.vercel.app/auth/confirm`. Si el template de correo es personalizado, debe usar `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email` porque el `RedirectTo` enviado por NOIR VAULT ya incluye `/auth/confirm?next=...`; no se debe concatenar una segunda ruta `/auth/confirm`.

- Referencias de documentación oficial: [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Supabase Next.js SSR tutorial](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs).


## PR #47 — protección de enlaces de confirmación de correo — 2 de diciembre de 2026

- PR abierta: https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/47
- Rama: `fix/auth-confirmation-link-scanners`; commit validado: `dc25d18205f9bdb56f1421d374b29f5dcd6c224d`.
- GitHub Actions run #729 terminó `success`: build/TypeScript, ESLint, guard de Stripe, pruebas de duración de subtítulos y cinco pruebas de redirección de autenticación.
- La PR está abierta, limpia y mergeable, pero no se fusionó ni se desplegó.
- El cambio evita consumir `token_hash` en GET, solicita una acción explícita del usuario mediante POST same-origin, mantiene la recuperación PKCE y añade una pantalla de confirmación.
- La plantilla **Confirm signup** de Supabase y la URL Configuration son pasos administrativos externos pendientes; no pueden leerse ni editarse desde las conexiones disponibles. Hasta cambiar la plantilla para incluir `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email` y verificar el allow-list del callback exacto, no afirmar que el problema del escáner está resuelto.
- Guía incluida en la rama: `docs/SUPABASE_EMAIL_CONFIRMATION_SETUP.md`.
- No se alteraron usuarios, sesiones, configuración Supabase, pagos, datos ni Production.


## Verificación posterior de autenticación, hosting y aislamiento de Stripe — 1 de diciembre de 2026 (noche, Colombia)

### GitHub y CI
- PR #47 quedó integrada en `main`. La cabecera actual de `main` coincide exactamente con el commit `ab805305514da1f826f3d4b192af159128d0adee` (`compare main...ab805` = `identical`). Esto corrige el estado histórico anterior que todavía la describía como abierta.
- El commit protege los enlaces de confirmación contra escáneres de correo: el GET no consume `token_hash`, la confirmación exige el POST same-origin del usuario, se conserva el flujo PKCE y se valida el destino de redirección.
- GitHub Actions run #730 terminó `success`: instalación, compilación Next.js/TypeScript, ESLint, protección de Stripe, duración de subtítulos y validación de redirecciones de autenticación.
- Enlace: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/46795721001

### Vercel
- Proyecto vinculado: `noir-vault`, repositorio `cruzgalindocamiloandres574-droid/Kingold`, plan Hobby.
- Se ajustó el Node.js del proyecto de `26.x` a `22.x` para coincidir con el entorno LTS usado por CI.
- `NEXT_PUBLIC_SITE_URL` sigue configurada como `https://noir-vault-psi.vercel.app`; el deployment Production READY anterior confirma ese host entre sus alias.
- El deployment Production READY que todavía conserva la web antigua es `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`.
- Al inspeccionar el commit nuevo `ab805305514da1f826f3d4b192af159128d0adee`, Vercel todavía no mostraba un deployment asociado. La compilación aprobada en GitHub no implica que el sitio público haya cambiado.
- No se creó un deployment manual: hay un antecedente reciente de respuesta 402 por el límite diario de despliegues de la cuenta Hobby y no se debe forzar un bypass ni contratar un plan. La publicación sigue pendiente.

### Stripe: reducción de exposición de secretos
- Se cambiaron los alcances de `stripe_secret_client`, `STRIPE_WEBHOOK_SECRET` y `STRIPE_PRICE_ID`: ahora se aplican solo a `preview` y `development`, no a `production`.
- Se comprobó el resultado volviendo a listar los nombres y destinos de las variables, sin descifrar ni leer sus valores.
- El código bloquea Stripe en Production mediante `VERCEL_ENV=production`. Además no existe `STRIPE_TEST_SUPABASE_PROJECT_REF` ni un proyecto Supabase aislado para pruebas, así que Stripe de prueba permanece deshabilitado también en Preview.
- No se creó ningún precio, checkout, webhook nuevo ni cobro; no se activó Stripe Live.

### Supabase y observabilidad
- Proyecto `ptnmewclkvgbzfrlvdow`: estado `ACTIVE_HEALTHY`.
- La auditoría de Supabase muestra una advertencia de seguridad: protección contra contraseñas filtradas deshabilitada. No se intentó activar porque podría requerir un plan de pago.
- Vercel no reportó errores de ejecución agrupados en las últimas 24 horas ni registros `error/fatal` en los últimos 50 minutos consultados.
- La plantilla privada de correo y los Redirect URLs de Supabase Auth siguen pendientes de comprobar manualmente en el panel; las herramientas conectadas no exponen esa configuración.
- No se modificaron tablas, usuarios, sesiones, RLS, datos de catálogo ni claves secretas.


### Aclaración importante sobre cambios de variables Vercel
- La modificación de alcance de las variables Stripe se aplica a **los próximos despliegues**, no retroactivamente al deployment que ya está publicado. Vercel documenta que los deployments anteriores conservan la instantánea de variables que recibieron al construirse; para aplicar el nuevo alcance se necesita un nuevo deploy.
- El deployment antiguo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` fue inspeccionado en su código fuente. Sus rutas históricas de Checkout, Portal y Webhook aceptan únicamente claves con prefijo `sk_test_`/`rk_test_`; rechazan claves Live. Checkout requiere además al menos un título Premium con permisos comerciales verificados; la última comprobación del catálogo registró cero títulos elegibles. El nuevo código de `main` añade un bloqueo explícito para Vercel Production y exige una base Supabase aislada para pruebas.
- Por tanto, la restricción de variables queda preparada para el siguiente despliegue, pero no debe describirse como eliminación instantánea de secretos de la instancia actualmente activa. No hay evidencia de cobros reales ni se ha habilitado Stripe Live.
- Documentación oficial: https://vercel.com/docs/environment-variables y https://vercel.com/docs/environment-variables/managing-environment-variables.


## Despliegue de validación de autenticación en Vercel Staging — 1 de diciembre de 2026 (noche, Colombia)

- Se creó el deployment de validación `dpl_5JFq4jkk8fxCpFr8JfjsW5yANdKz` con destino `staging`, desde el commit `ab805305514da1f826f3d4b192af159128d0adee`.
- URL directa: https://noir-vault-9yh5xyoh5-cruzgalindocamiloandres574-8998.vercel.app
- Estado final de Vercel: `READY`. La instalación añadió 320 paquetes en 27 segundos; la compilación optimizada de Next.js completó, se trazaron archivos de servidor y funciones serverless y Vercel terminó el despliegue. Se utilizó Node.js 22.x.
- Esta es una validación de staging, no un despliegue de Producción. No se cambió el alias público `noir-vault-psi.vercel.app`, que continúa sirviendo el deployment anterior `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` desde el commit `731e51c96796c1b05ff767847d18f33543789b79`.
- GitHub Actions run #730 para el código de autenticación terminó `success` incluyendo build/TypeScript, ESLint y las pruebas de Stripe, subtítulos y redirecciones.
- El acceso HTTP automatizado al hostname de staging no fue disponible desde la herramienta de navegación/entorno; por tanto la revisión de las páginas, endpoints, registro real y reproducción en un navegador todavía no se declara completada. Los logs de ejecución agregados de Vercel no muestran errores de runtime en el período consultado.
- No se hicieron cambios de DNS ni de dominio.

## Preparación adicional de migración Netlify — 1 de diciembre de 2026 (noche, Colombia)

- Se actualizó `netlify.toml` a Node.js 22 para coincidir con GitHub Actions y Vercel; commit `ae3338f8c0d2651be9e2c5f669c6c299e22a2178`.
- Se actualizaron las guías de Android y migración para Node.js 22; commits `4633eb20f54373b356437b9fbfe4ea2023962410` y `c6adff374a1ff187b45406b6abd63f26ffeba8da`.
- En Vercel se ajustó el Ignored Build Step para excluir `netlify.toml`, además de docs y migraciones. Así una modificación de configuración exclusiva de Netlify no solicita un build de la aplicación en Vercel Hobby, mientras que cambios de código de la app siguen activando la validación.
- Investigación actual de Netlify: el plan Free permite proyectos comerciales y contiene 300 créditos mensuales con límite duro; no permite recargar automáticamente. Netlify debe servir la aplicación y sus funciones, no los archivos de películas/episodios como CDN de medios. Mantener medios autorizados en proveedor/CDN especializado.
- Enlaces oficiales consultados: https://www.netlify.com/platform/ ; https://docs.netlify.com/manage/accounts-and-billing/billing/credit-based-pricing-plans/ ; https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/ ; https://www.netlify.com/legal/acceptable-use-policy/ .
- Netlify todavía no está conectado a la cuenta ni al repositorio. La conexión OAuth desde Android y la comprobación de la URL Netlify asignada siguen siendo pasos externos pendientes.


## Recuento de catálogo y condición de membresía — consulta directa Supabase — 1 de diciembre de 2026 (noche, Colombia)

- Consulta de solo lectura sobre `public.movies` en el proyecto de Producción `ptnmewclkvgbzfrlvdow`:
  - Registros totales en `movies`: **385**.
  - Publicados y disponibles: **254**.
  - Publicados/disponibles con `requires_premium=true`: **0**.
  - Premium con permiso comercial explícito, base/licencia/evidencia HTTPS y fuente HTTPS elegible: **0**.
- La membresía permanece cerrada por falta de contenido Premium con derechos y evidencia verificados. No se creó ni publicó ningún precio de cobro nuevo ni se habilitó checkout.
- La consulta fue de solo lectura; no modificó registros ni políticas.

## Verificación de no-promoción a Producción tras staging — 1 de diciembre de 2026

- El historial reciente de Vercel sigue identificando `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` como deployment READY de Producción para `noir-vault-psi.vercel.app`.
- El deployment nuevo `dpl_5JFq4jkk8fxCpFr8JfjsW5yANdKz` es únicamente `staging` y está `READY`; no reemplazó el host de Producción.
- Los seis commits posteriores al código validado solo modifican `netlify.toml` y documentación. No introducen cambios de aplicación tras el build de autenticación validado.
- El estado combinado de commit para el cambio Netlify no expuso checks de estado a través del endpoint de GitHub consultado. No se declara un nuevo run CI para `netlify.toml`; el código funcional ya está cubierto por el run #730 exitoso.


## Validación segura de reproductores externos — 2 de diciembre de 2026

### Código
- Se agregó `lib/safe-external-embed.ts`, que solo acepta URLs HTTPS de reproductores con rutas específicas:
  - `www.youtube-nocookie.com/embed/<id>`
  - `player.vimeo.com/video/<id>`
  - `archive.org/embed/<identifier>`
- Se rechazan dominios no revisados, HTTP, credenciales dentro de la URL, puertos no estándar, fragmentos, rutas que no sean de embed, valores inválidos y URLs excesivamente largas.
- `app/page.tsx` usa el helper antes de presentar un iframe o clasificar una ficha como reproducible mediante embed.
- `app/api/catalog/route.ts` usa el helper para el detalle por ID y filtros SQL explícitos para los tres patrones permitidos. Los contadores de embeds dejaron de considerar cualquier cadena HTTPS como un reproductor.
- Se agregaron cuatro pruebas unitarias en `lib/safe-external-embed.test.ts` y el script `test:safe-external-embed`; GitHub Actions incorpora el paso correspondiente.
- Commits: helper `ecca28eb38df454bc6be79bf208e9a711b8070f3`, pruebas `d47a6143e8b4bb664534897e7e88aa2a04f7ca8d`, integración en home `50284067cd4832e47fc877ac422bacd783f6d919`, API `b558317f285153d77fe065975c6d4ac1ef37e5b8`, script de pruebas `cf0e4d5d47477b61ae18e1a8405df5768b4bde88`, CI `ac11664f681ce7672fe4bc868696d1e80e0ea1e9`.
- Las cuatro pruebas del helper se ejecutaron localmente con Node.js 22.16.0 y finalizaron correctamente (4/4). El build de Vercel para el commit final también completó; el endpoint de estado de GitHub no expuso un resultado de Actions para este push, por lo que no se afirma CI verde de esta última mejora.

### Verificación contra los datos actuales
- Consulta de solo lectura en `public.movies`: 20 registros publicados tienen un `external_embed_url`.
- Los 20 cumplen uno de los tres patrones aprobados; 0 requieren revisión adicional.
- Dominios presentes: YouTube No-Cookie, Vimeo Player y Archive.org.
- La consulta no modificó datos, RLS, usuarios ni licencias.

### Vercel
- Deployment de staging `dpl_FLvHSCTY4CHzqemSEuRRnwys57oy` terminó `READY`, compilando el commit `ac11664f681ce7672fe4bc868696d1e80e0ea1e9` con Next.js 15.5.29 y Node.js 22.x.
- URL: https://noir-vault-of90n0it4-cruzgalindocamiloandres574-8998.vercel.app
- La primera tentativa de staging se canceló por el Ignored Build Step porque el commit HEAD solo modificaba `.github/workflows/ci.yml`. Para el segundo build se retiró temporalmente la regla, se inició staging y se restauró inmediatamente la regla original. La regla actual conserva el comportamiento: los cambios solo de documentación/CI/migración no crean builds automáticos.
- El build mostró una advertencia de dependencias SWC en el caché, pero completó y creó el deployment. El repositorio no tiene lockfile npm versionado. Se intentó generar un lockfile localmente, pero no se pudo descargar el árbol de dependencias por falta de acceso al registro npm; no se añadió un lockfile incompleto.
- La URL de staging no se pudo abrir con el navegador de esta sesión; la protección SSO de Preview está activa y se conservará. No se ha probado en un navegador autenticado el flujo de registro, la vista de catálogo ni el reproductor.
- El deployment de Producción `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` y el alias `noir-vault-psi.vercel.app` permanecen sin cambios. No se promovió staging a Producción.

### Límites que siguen pendientes
- La URL de staging usa la configuración de Supabase de Producción; no se deben crear cuentas de prueba desde allí. Hace falta un proyecto Supabase aislado o un procedimiento de pruebas autorizado antes de probar registro real sin contaminar usuarios.
- Supabase Auth sigue mostrando la advertencia `auth_leaked_password_protection` (protección contra contraseñas filtradas desactivada). No se activó porque podría requerir un plan de pago.
- Los embeds oficiales siguen controlados por los proveedores: sus restricciones, anuncios, disponibilidad y compatibilidad no están bajo control de NOIR VAULT.


## Validación del panel administrativo y staging final del allowlist — 2 de diciembre de 2026

- Se alineó `app/admin/page.tsx` con el mismo validador seguro:
  - El formulario rechaza embeds que no sean URLs oficiales de YouTube No-Cookie, Vimeo Player o Archive.org.
  - La elegibilidad de `NOIR PREMIUM` deja de contar una URL genérica como prueba de reproductor.
  - El cálculo de disponibilidad al guardar también exige que el embed supere el allowlist.
- Commit: `dfa20293a6da66e798c3078f9ae5c21274e0dc0b`.
- Revisión posterior de los tres puntos de integración (home, API de catálogo y panel administrativo) confirma que los tres importan y utilizan `getSafeExternalEmbedUrl`.
- Se desplegó un staging nuevo desde este commit:
  - Deployment: `dpl_F9HBkHbmF9JLdZjMej3CZP1ZmvZU`
  - URL: https://noir-vault-gx0xp5fq6-cruzgalindocamiloandres574-8998.vercel.app
  - Estado Vercel: `READY`
  - Vercel reportó `Build Completed`, creación de middleware/funciones serverless y `Deployment completed`.
  - El commit tiene un check de Vercel `success` enlazado al deployment. No se obtuvo un resultado de GitHub Actions nuevo para esta última actualización; no se declara CI Actions verde para el commit `dfa2029`.
- No se promovió el staging. Producción sigue siendo `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias `noir-vault-psi.vercel.app`.
- Para crear el build de staging se retiró brevemente el Ignored Build Step, se creó el deployment y se restauró inmediatamente la regla original. La regla actual conserva exclusión para cambios solo de documentación, CI y configuración específica de Netlify.
- La protección SSO de Preview sigue activa. Las herramientas de navegación disponibles no pudieron abrir la URL de staging; el registro real, los endpoints privados, el panel autenticado y la reproducción real requieren una sesión de navegador autorizada. No se modificó la protección SSO para eludir esa restricción.

### Comprobaciones complementarias
- La consulta de Supabase confirma que los 20 embeds publicados actuales usan uno de los tres proveedores permitidos: 20 permitidos, 0 fuera del allowlist.
- Las cuatro pruebas de `lib/safe-external-embed.test.ts` se ejecutaron localmente con Node.js 22.16.0 y finalizaron correctamente (4/4). El workflow contiene el paso `test:safe-external-embed`; no hay confirmación de una ejecución GitHub Actions para el último commit.
- La comprobación de Supabase sigue mostrando un único aviso: `auth_leaked_password_protection`. No se habilitó porque podría requerir un plan de pago.
- No se modificaron tablas, permisos RLS, usuarios, datos de catálogo, credenciales ni dominios. No se activó Stripe Live ni se procesaron cobros.


## Validación de formatos multimedia directos y pistas de audio — 2 de diciembre de 2026

### Código
- Se agregó `lib/safe-media-url.ts` con `getSafeVideoUrl` (HTTPS directo MP4/WebM) y `getSafeAudioUrl` (HTTPS directo MP3/M4A/M4B/OGG/OPUS/WAV). Rechaza páginas web, HTTP, credenciales, puertos no estándar, fragmentos, formatos desconocidos y URLs excesivamente largas.
- `app/page.tsx` sanea las URLs de vídeo, fallback, audio y cada pista antes de crear el modelo que consume el reproductor. Un registro con URL no admitida ya no se considera reproducible por tener simplemente una cadena HTTPS.
- `app/api/catalog/route.ts` actualiza los filtros SQL de reproducción interna para extensiones de medios directas y conserva los tres patrones permitidos de embed externo.
- `app/admin/page.tsx` exige formatos directos válidos para vídeo y audio, valida embeds con el allowlist y usa esos mismos validadores para calcular disponibilidad y elegibilidad Premium. Las pistas de audio inválidas detienen el guardado con un mensaje concreto, en vez de descartarse silenciosamente.
- Se retiró una función obsoleta sin uso de `app/page.tsx` que Vercel había señalado como warning de ESLint.
- El último commit de aplicación comprobado es `53a4e7c6f84ff1f5e56201bfda2ae65bde48da2f` (validación explícita de pistas de audio del panel). El commit de limpieza de código muerto inmediatamente anterior fue `401d88fba6f3a17df200d0046b8d6582e91b506a`.

### Pruebas y datos
- GitHub Actions run **#751** finalizó `success`: build/TypeScript, ESLint, protección Stripe, pruebas de subtítulos, redirecciones de Auth, allowlist de embeds y formatos multimedia directos. URL: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/46800002543
- La PR #49, con cobertura adicional para extensiones en mayúsculas y límites de longitud, se fusionó por squash en el commit `5265307e4751349298275f655841207fdc6e2302`.
- Consulta de solo lectura de `public.movies`: `video_url` 184/184 formatos permitidos, `fallback_video_url` 183/183 formatos permitidos; 0 fuentes directas fuera de los formatos esperados. No se encontraron pistas `audio_tracks` pobladas en el catálogo actual.
- Los 20 embeds publicados continúan dentro de la allowlist; 0 fuera de ella.
- La corrección final de validación de pistas de audio en Admin (`53a4e7c`) se verificó con una compilación Vercel staging; no se obtuvo una nueva ejecución de GitHub Actions específica para ese commit. No afirmar CI Actions verde para `53a4e7c`.

### Staging final
- Deployment: `dpl_6j1YbLiBL51UqP4yZmTXn7TTHRVC`
- URL: https://noir-vault-8jw479q51-cruzgalindocamiloandres574-8998.vercel.app
- Commit: `53a4e7c6f84ff1f5e56201bfda2ae65bde48da2f`
- Estado final: `READY`. Build completado, tipos/lint comprobados por Next.js, 29 páginas estáticas generadas, middleware y funciones serverless creados. El log de esta compilación no muestra warning de la función obsoleta; permanece la advertencia de Vercel sobre dependencias SWC ausentes del lockfile npm, aunque el build termina correctamente.
- Vercel no registra errores agrupados de runtime en los últimos 30 minutos consultados, ni logs de error/fatal del entorno Preview en ese intervalo. La ausencia de logs no demuestra que el flujo de la aplicación se haya probado funcionalmente.
- La protección SSO de Preview continúa activa. No se ha completado una prueba de navegador autenticado de registro, login, panel Admin, playback, APIs privadas ni proveedor externo. No se ha intentado evadir SSO ni se han creado usuarios de prueba en la base de Producción.
- Producción sigue intacta: `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias `noir-vault-psi.vercel.app`. El staging no se promovió.

### Automatización y costes
- Se dejó el Ignored Build Step del proyecto Vercel en `exit 0`: los despliegues Git automáticos quedan omitidos mientras el proyecto siga en Hobby y no esté resuelta la migración a un hosting apto para una plataforma comercial. Se mantienen despliegues manuales explícitos de staging para validación; el alias de Producción no se cambia.
- El proyecto Vercel mantiene Node.js 22.x.
- No se activó Stripe Live, no se crearon pagos ni precios nuevos, no se habilitó Premium y no se modificaron registros, usuarios, RLS, claves ni dominios de Supabase.
- Bloqueos externos pendientes: conectar GitHub con Netlify Free desde la cuenta del propietario, definir el hostname asignado, aplicar el template/redirects Supabase Auth cuando exista el host final y ejecutar un smoke test en navegador autorizado. Los medios deben servirse desde proveedores/CDN autorizados, no desde Netlify como CDN de películas.


## Validación final del formulario de audio y staging actualizado — 2 de diciembre de 2026

- En `app/admin/page.tsx` se agregó una validación explícita antes de guardar: si alguna pista de audio no es una URL directa HTTPS de formato MP3/M4A/M4B/OGG/OPUS/WAV, se rechaza el formulario y se muestra un mensaje al administrador.
- Commit: `53a4e7c6f84ff1f5e56201bfda2ae65bde48da2f`.
- Deployment Vercel staging `dpl_6j1YbLiBL51UqP4yZmTXn7TTHRVC`, URL https://noir-vault-8jw479q51-cruzgalindocamiloandres574-8998.vercel.app, terminó en `READY` desde el commit `53a4e7c`.
- Vercel completó Next.js 15.5.29, la comprobación de tipos/lint del build, generación de 29 páginas estáticas, middleware y funciones serverless. El log incluye la advertencia existente de lockfile SWC ausente, pero el build completó. La función sin uso que había aparecido en el staging anterior fue retirada en `401d88fba6f3a17df200d0046b8d6582e91b506a`.
- El estado combinado de checks GitHub para `53a4e7c` no devolvió runs verificables. El CI #751 está verde para el código anterior y las pruebas ampliadas; no se afirma una nueva ejecución Actions para el último cambio Admin. El build de Vercel en staging sí valida compilación, tipos y lint de este commit.
- Se abrió y fusionó PR #50 (`ci/validate-current-admin-media`) en el commit `80a5e9d19d50a6ba03cb3e6f279c4f5e2f69cb23`, agregando un caso de regresión para asegurar que una URL de página web no supere el validador solo porque el query string contenga `.mp4` o `.m4b`. El conector de GitHub no expuso una ejecución Actions para el commit final; la prueba adicional está en `lib/safe-media-url.test.ts`.
- La regla de Vercel `commandForIgnoringBuildStep: exit 0` se dejó activa: los despliegues automáticos por Git quedan omitidos mientras el alojamiento comercial no esté resuelto. Los despliegues de validación staging se lanzaron explícitamente y el cambio no altera el alias público.
- Confirmación posterior: Producción sigue siendo deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias `noir-vault-psi.vercel.app`. Staging no fue promovido.
- Las consultas de errores de Vercel no reportaron errores de ejecución agrupados en los últimos 30 minutos; tampoco había registros de error/fatal visibles en Preview. La ausencia de logs no sustituye la prueba de navegación.
- No se realizó prueba E2E de registro/login, panel admin o playback desde navegador autorizado: la protección SSO de Preview sigue activa, y staging apunta a la base Supabase de Producción. No se creó ninguna cuenta de prueba ni se tocó la base de datos.


## Filtro estricto de extensiones en el catálogo y CI final — 2 de diciembre de 2026

### Código del API
- Se ajustaron los filtros PostgREST de `app/api/catalog/route.ts` para que una fuente directa coincida únicamente cuando la URL termina en una extensión de medio admitida o cuando dicha extensión va seguida de parámetros de consulta:
  - Vídeo/fallback: MP4 y WebM.
  - Audio/audio track: MP3, M4A, M4B, OGG, OPUS y WAV.
- Se sustituyeron comodines amplios como `%.mp4%`, que podían coincidir con extensiones contenidas solo en el query string, por patrones para el sufijo del path (`%.mp4`) o el sufijo seguido de query (`%.mp4?%`).
- El helper del reproductor sigue siendo la validación definitiva de cada URL; los filtros SQL sirven para reducir los resultados y contadores antes de mapear el catálogo.
- Commit del cambio API: `e4bd43b52b073db7442759ce358fb4a34b8ed643`.

### Verificación de datos
- Consulta de solo lectura en Supabase tras el cambio:
  - `video_url`: 184 filas; 184 coinciden con los patrones de sufijo, 0 sin coincidencia.
  - `fallback_video_url`: 183 filas; 183 coinciden, 0 sin coincidencia.
- Los 20 embeds publicados siguen dentro del allowlist (YouTube No-Cookie, Vimeo Player y Archive.org).
- No se alteraron tablas, registros, RLS, cuentas de usuario, secretos ni licencias.

### Prueba y fusión
- PR #51: https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/51
- Se añadió regresión que rechaza `https://media.example/watch?file=movie.mp4` y `...?file=chapter.m4b`, pero acepta archivos reales con query string, por ejemplo `/movie.mp4?download=1`.
- GitHub Actions run **#758** terminó `success`: instalación, build/TypeScript, ESLint, protección Stripe, subtítulos, redirecciones de Auth, embeds externos y validación de medios directos. Enlace: https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/46801120961
- PR #51 se fusionó por squash en `3244a50ae428ce6dc678c0612c0f262d2218d777`. La ejecución #758 se realizó sobre la rama de la PR basada en el código actual de `main`, incluido el rechazo explícito de pistas de audio no admitidas del commit `53a4e7c`.

### Staging del código integrado
- Deployment Vercel: `dpl_EaNDVgPMNtRxb6Gu73qVhUQSvwxq`
- URL: https://noir-vault-7datiokc5-cruzgalindocamiloandres574-8998.vercel.app
- Commit: `3244a50ae428ce6dc678c0612c0f262d2218d777`
- Estado final: `READY`. Next.js 15.5.29 completó build, TypeScript/lint, generación 29/29, middleware y funciones serverless. Se mantiene el warning de SWC/lockfile ausente; no impidió la compilación.
- No se promovió a Producción. La versión pública sigue en el deployment `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias `https://noir-vault-psi.vercel.app`.
- La regla de Vercel `commandForIgnoringBuildStep: exit 0` permanece activa para impedir despliegues Git automáticos en este proyecto Hobby; los staging se crean explícitamente y se restauró la regla tras cada compilación.
- SSO de Preview permanece activo. No se pudo ejecutar smoke test con navegador autenticado. El staging sigue apuntando a Supabase Producción; no se crearon cuentas de prueba desde ese entorno.

## Estado de publicación tras la validación final — 2 de diciembre de 2026

- Código funcional actual en `main`: commit `3244a50ae428ce6dc678c0612c0f262d2218d777`.
- CI #758: `success` con siete grupos de comprobación (build/TypeScript, ESLint y cinco suites de pruebas).
- Staging desde ese commit: `READY`.
- Producción: todavía el deployment anterior, sin promoción ni cambio de alias.
- Bloqueos restantes para lanzamiento real: conectar el repositorio a Netlify Free desde una cuenta del propietario; conocer el hostname final; actualizar en Supabase la URL permitida y la plantilla de confirmación; ejecutar pruebas de registro/login y reproducción en navegador autenticado; disponer de evidencia/licencias comerciales para títulos Premium. Stripe real sigue desactivado y no se contrató ningún plan.


## Cobertura real de audio latino y subtítulos — consulta de solo lectura — 2 de diciembre de 2026

- En `public.movies` hay 381 registros publicados.
- 47 registros tienen el indicador `has_latin_spanish=true`; solo 10 de ellos tienen además un vídeo directo disponible en `video_url` o `fallback_video_url`.
- 122 registros tienen metadatos de idiomas de audio; entre los registros publicados disponibles, 37 declaran `es-419` y 57 declaran algún idioma cuyo código empieza por `es`.
- **No hay pistas alternativas reales en `audio_tracks` para ninguno de los registros publicados.** Los códigos de idioma son metadatos; no crean por sí solos un selector de doblajes ni una pista reproducible separada.
- Solo 1 registro publicado contiene una pista en `subtitle_tracks` en la base de datos.
- La revisión de interfaz encontró que la etiqueta anterior `Audio latino verificado` podía confundirse con una pista alternativa seleccionable. Se actualizó el reproductor para indicar que la ficha declara audio latino y que la reproducción usa la pista integrada de la fuente; para otros códigos de español, la interfaz aclara que el idioma se indica en la ficha y depende del proveedor.
- Commit del copy: `baf41182368228a6d9542922d4ad0a232347472d`.
- Staging: `dpl_ARAtxZp35sXy2BZdq4H8Mt7Sf6yp`, URL https://noir-vault-ep3qaycqr-cruzgalindocamiloandres574-8998.vercel.app, estado `READY`; Next.js compiló, validó tipos/lint y generó las 29 páginas estáticas y funciones serverless.
- Se confirmó que Producción continúa sin cambios en `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d` y `https://noir-vault-psi.vercel.app`.
- No se importaron pistas nuevas ni se inventaron doblajes/subtítulos. Esta comprobación no modifica datos.

### Corrección del commit actual
- El commit funcional actual de `main` después del ajuste de idioma es `baf41182368228a6d9542922d4ad0a232347472d`; el staging READY asociado es el anterior.
- CI #758 continúa siendo la ejecución verde del código de catálogo/media y pruebas; el cambio de copy posterior fue validado por el build de Vercel staging, no por una nueva ejecución GitHub Actions.
- No hay evidencia todavía de una prueba funcional en un navegador autenticado para reproductor, login o administración.


## Idiomas y cobertura real del catálogo reproducible — 2 de diciembre de 2026

### Datos de audio y subtítulos
- Consulta directa de solo lectura en `public.movies`:
  - 381 registros publicados.
  - 47 fichas con `has_latin_spanish=true`.
  - De esas 47, 10 tienen además fuente de vídeo directa y disponible.
  - 122 fichas incluyen metadatos `audio_languages`; 37 disponibles declaran `es-419`, y 57 disponibles declaran un idioma con prefijo `es`.
  - 0 fichas publicadas tienen pistas alternativas en `audio_tracks`.
  - 1 ficha publicada tiene una pista en `subtitle_tracks`.
- `audio_languages` y `has_latin_spanish` son datos de catálogo, no archivos de audio ni pistas seleccionables. Se corrigió el texto del reproductor para decir que la ficha declara el idioma y que se utiliza la pista integrada del vídeo. No se promete un selector de doblaje separado.
- Commit de copy: `baf41182368228a6d9542922d4ad0a232347472d`.
- Staging READY desde ese commit: `dpl_ARAtxZp35sXy2BZdq4H8Mt7Sf6yp`, URL https://noir-vault-ep3qaycqr-cruzgalindocamiloandres574-8998.vercel.app. Build de Next.js, comprobación de tipos/lint y 29 páginas estáticas completados.

### Fuentes disponibles por sección
Consulta de solo lectura para los 254 registros publicados con `status='available'`:
| Sección | Disponibles | Vídeo directo | Embed permitido | Enlace de lector/proveedor |
|---|---:|---:|---:|---:|
| Anime | 23 | 0 | 0 | 23 |
| Audiolibros | 3 | 0 | 0 | 3 |
| Conciertos | 2 | 2 | 0 | 2 |
| Documentales | 48 | 44 | 4 | 46 |
| Manga | 2 | 0 | 0 | 2 |
| Películas | 23 | 4 | 3 | 20 |
| Podcasts | 6 | 0 | 0 | 6 |
| Series | 12 | 11 | 1 | 1 |
| Cortos | 135 | 123 | 12 | 56 |

- Los totales por columnas de vídeo directo y embeds pueden superponerse en una ficha; el API y la interfaz aplican sus verificadores por separado.
- Los registros con enlaces de lector/proveedor no se presentan como archivos de vídeo alojados por NOIR VAULT. Los formatos multimedia directos se limitan a MP4/WebM y audio MP3/M4A/M4B/OGG/OPUS/WAV.
- Para ofrecer archivos o pistas nuevas dentro de NOIR VAULT hacen falta fuentes autorizadas, derechos y URLs reales de esos medios. No se generaron archivos ficticios ni se modificó la base.

### Última validación de staging y Producción
- La nueva UI de idioma está validada por Vercel staging `dpl_ARAtxZp35sXy2BZdq4H8Mt7Sf6yp`, estado `READY`.
- Producción continúa sin cambios en `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias `https://noir-vault-psi.vercel.app`.
- Vercel no reportó errores runtime agrupados en los últimos 30 minutos consultados; no había logs de error/fatal de Preview en ese intervalo. Esto no sustituye pruebas de navegador autenticado.
- No se crearon cuentas de prueba, no se modificaron usuarios/tablas/RLS, no se habilitó Stripe Live y no se cambiaron los dominios.

### Pendientes externos que impiden declarar terminado el lanzamiento
- La conexión OAuth GitHub → Netlify Free requiere autorización desde la cuenta del propietario. Netlify no está conectado a las herramientas disponibles.
- Aún falta el hostname final Netlify para configurar Site URL/Redirect URLs y el template de confirmación de Supabase Auth.
- SSO de Preview permanece habilitado y staging apunta a Supabase Producción; por seguridad no se eludió SSO ni se usó Preview para crear usuarios de prueba.
- Faltan pruebas E2E en navegador autorizado de registro/login, administración, catálogo, reproducción HTML5 y embeds externos.
- El catálogo Premium comercialmente verificado sigue en 0; checkout permanece bloqueado y no hay cobros reales.


## Auditoría de integridad de metadatos de licencias — 2 de diciembre de 2026

- Consulta de solo lectura en `public.movies`: 381 fichas publicadas.
- Las 381 tienen texto de licencia, crédito y referencia de fuente de catálogo no vacíos.
- 196 contienen `source_page_url` explícita; 212 contienen al menos uno de `license_url`, `rights_evidence_url` o `source_page_url` con HTTPS.
- 175 tienen `commercial_reuse_permitted=true`, fundamento comercial no vacío, base de licencia no vacía y una referencia HTTPS de evidencia/fuente.
- Una búsqueda literal de términos habituales como `NonCommercial`, `CC BY-NC`, `CC BY-ND` o `NoDerivatives` no encontró conflictos obvios dentro de las fichas marcadas con permiso comercial, ni resultados publicados con esos términos en `license`/`license_basis`. Esta búsqueda es heurística: no sustituye la lectura de la licencia original, la verificación de autoría/territorio, términos de proveedores o asesoramiento legal.
- `requires_premium=true`: 0. El contenido no se habilitó para cobro, aunque algunos registros dispongan de metadatos de reutilización comercial.
- La consulta fue de solo lectura; no cambió disponibilidad, licencias, registros, usuarios, RLS ni cobros.


## Revisión adicional de seguridad RLS — 2 de diciembre de 2026

- Inspección SQL de solo lectura: las 7 tablas de la aplicación en el esquema `public` tienen Row Level Security habilitado (`catalog_import_state`, `checkout_attempts`, `movies`, `profiles`, `subscriptions`, `user_library`, `watch_progress`).
- Las políticas observadas limitan perfiles, biblioteca, progreso, suscripciones y reservas de checkout a la identidad autenticada correspondiente; las operaciones administrativas usan `private.is_admin()`.
- En `profiles`, el rol `authenticated` solo tiene permiso SQL UPDATE para la columna `display_name`; no se le concedió UPDATE sobre `role`. Esto evita que el permiso de edición del nombre permita autoasignarse rol administrativo mediante esa tabla.
- Las políticas de lectura de `movies` aplican una regla restrictiva para fuentes multimedia: los medios reproducibles requieren metadatos explícitos de permiso comercial, base de licencia y evidencia HTTPS; los registros sin fuentes multimedia pueden seguir siendo legibles según las políticas de publicación.
- Esta revisión cubre las tablas/políticas/grants inspeccionados; no equivale a una auditoría integral de seguridad, pruebas de penetración ni revisión legal de licencias. No se modificaron tablas, políticas, grants, perfiles ni usuarios.

## Verificación de CI y runtime — 2 de diciembre de 2026

- GitHub Actions #758 (run `46801120961`): el único job `validate` terminó `success`; build/TypeScript, lint y las cinco suites de pruebas completaron correctamente.
- El commit funcional de copy `baf41182368228a6d9542922d4ad0a232347472d` tiene build Vercel staging `READY`; los logs muestran compilación correcta, validación de tipos/lint y generación de páginas estáticas. Se mantiene la advertencia no bloqueante de dependencias SWC ausentes en el lockfile.
- Consulta de errores Vercel de las últimas 24 horas: no se encontraron errores runtime agrupados. La consulta de logs individuales de la última media hora tampoco devolvió errores/fatales. La retención de logs del plan Hobby no permite consultar ventanas mayores; esto no demuestra ausencia de fallos no registrados.
- Producción sigue apuntando al commit `731e51c96796c1b05ff767847d18f33543789b79`; no se promovió staging ni se modificaron alias, DNS o variables.

## Revisión de permisos de funciones SQL y rama alternativa de pagos — 2 de diciembre de 2026

- Inspección SQL de solo lectura sobre `pg_proc` y `information_schema.routine_privileges`:
  - `private.is_admin()` es `SECURITY DEFINER`, pertenece a `postgres` y sus permisos EXECUTE observados son `authenticated` y `postgres`.
  - `public.handle_new_user()` es `SECURITY DEFINER`, pertenece a `postgres` y su permiso EXECUTE observado está limitado a `postgres`.
  - `public.acquire_checkout_attempt()` es `SECURITY INVOKER`; EXECUTE está concedido a `authenticated` y `postgres`.
  - No se observó permiso EXECUTE del rol `anon` en estas funciones.
- Esta comprobación revisa metadatos de permisos y atributos de seguridad; no sustituye la lectura integral de cada función, una prueba de penetración ni una auditoría de seguridad. No se ejecutaron cambios SQL.

### Solicitud de cambios alternativa #35
- Sigue abierta y sin fusionar la PR [#35 — Add guarded Mercado Pago test subscriptions](https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/35).
- La comparación actual con `main` informa ramas divergentes: 340 commits por delante y 135 por detrás; el estado reportado es `diverged` y la PR figura como no fusionable.
- La propuesta incorpora rutas nuevas de checkout/cancelación/webhook de Mercado Pago y modifica partes centrales de checkout Stripe, autenticación, panel y migraciones. No es un cambio pequeño ni puede incorporarse de forma segura mediante fusión automática.
- No se fusionó ni se cerró la PR, no se aplicaron sus migraciones a Supabase y no se desplegó su código. Mantenerla separada hasta rebasarla sobre el `main` actual, revisar conflictos, ejecutar toda la CI y probarla en una base aislada. No habilitar Mercado Pago ni pagos Live con esta rama.
- La auditoría no cambia la decisión vigente de mantener el proyecto sin gastos y los pagos reales desactivados.

### Configuración interna de las funciones SQL
- Se inspeccionó la definición de las funciones relevantes, además de sus permisos:
  - `private.is_admin()` consulta el perfil del UID autenticado y tiene `SET search_path TO ''`.
  - `public.handle_new_user()` inserta el perfil del nuevo UID y tiene `SET search_path TO ''`; EXECUTE sigue limitado al rol `postgres`.
  - `public.acquire_checkout_attempt()` usa `SECURITY INVOKER` y `SET search_path TO ''`; comprueba `auth.uid()` y crea un único intento por usuario.
- Las referencias a objetos se encuentran calificadas por esquema en las definiciones inspeccionadas. No se observaron privilegios EXECUTE para `anon`.
- La lectura no ejecutó las funciones ni modificó la base de datos.


## Corrección de reproducibilidad de dependencias — 2 de diciembre de 2026

- Se añadió `package-lock.json` (lockfileVersion 3), generado por npm 10.9.9 en Node.js 22.23.5 mediante GitHub Actions. El archivo fija 371 entradas de paquete y permite que los entornos instalen las mismas versiones resueltas.
- Pull request #52 fue fusionada a `main` mediante el commit `d0c9e9354021721591df622f4e2d9473b78d95b6`.
- `.github/workflows/ci.yml` quedó con Node.js 22, caché npm, permisos `contents: read` y `npm ci --no-audit --no-fund`. Se retiraron los pasos temporales de generación/subida de artefactos y no quedó habilitado ningún permiso de escritura en CI.
- La validación previa a la fusión, GitHub Actions #765, y la ejecución posterior a la fusión en `main`, #766 (run `46896676501`), terminaron `success`. Ambas ejecutaron instalación, build/TypeScript, ESLint y las cinco suites automatizadas.
- La alerta anterior de SWC/lockfile corresponde a builds de staging anteriores a la incorporación del archivo. Aún hace falta un nuevo build Preview autorizado para confirmar que Vercel ya no emite esa advertencia; no se creó ese deploy en esta operación.
- Producción Vercel continúa en `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias `https://noir-vault-psi.vercel.app`. No se promovió ni se publicó una nueva versión.

## Cierre estricto del contador Premium y smoke test de staging — 2 de diciembre de 2026

- La PR #53 se fusionó en `main` mediante `ff1339db78f2fee8d04c5eef66ca0d626a24cf4b`.
- `getPremiumCatalogReadiness()` ya no cuenta cualquier URL HTTPS como reproducción válida. Consulta los registros candidatos que tienen metadatos de derechos comerciales y posibles fuentes multimedia, y valida las URLs con los mismos allowlists del catálogo/reproductor: vídeo HTTPS MP4/WebM, audio HTTPS en formatos soportados y embeds HTTPS únicamente de YouTube no-cookie, Vimeo Player o Archive.org.
- La comprobación examina todas las pistas de audio, no solo la primera. Se añadió `lib/premium-playback-readiness.test.ts` con cinco pruebas. Las cinco pasaron con Node.js 22 en una ejecución aislada; la compilación Vercel de la rama también pasó TypeScript, lint y generación de 29 páginas.
- Deployment de staging listo: `dpl_8UHJZmNgxDc6FbQzLF22tyAnMAT4`, URL `https://noir-vault-4ptcw2rl4-cruzgalindocamiloandres574-8998.vercel.app`, código de la rama de la PR. La protección SSO de Preview sigue activada.
- Smoke tests HTTP en staging: home 200; `/confirmar-correo` 200; `/api/catalog?page=1` 200; ficha de Caminandes 3: Llamigos 200. El GET de `/api/checkout` devuelve 503 porque Preview no tiene una clave secreta de servidor de Supabase y apunta al proyecto de Producción, no a una base aislada. Es el bloqueo esperado: no se deben copiar claves de Producción a Preview ni habilitar Stripe Test hasta preparar un Supabase separado.
- GitHub Actions no había creado todavía una ejecución para el commit de fusión #53 al momento de esta anotación. Por eso no se declara una CI verde para este cambio: la evidencia disponible es la compilación Vercel lista y las cinco pruebas ejecutadas aparte.
- No se modificó Supabase, no se agregaron secretos, no se configuraron cargos y no se promovió el staging. Producción Vercel permanece separada y sin cambios.


## Importación LibriVox: reducción del payload y diagnóstico — 2 de diciembre de 2026

- Se investigó el error runtime agrupado de `/api/catalog/sync` registrado el 2 de diciembre de 2026 a las 05:56 UTC en el deployment de Producción antiguo. El mensaje agrupado disponible era `Bad Request`; no conserva el cuerpo HTTP del proveedor ni permite asegurar la causa exacta.
- Consulta Supabase de solo lectura: el estado `librivox` permanece en `next_offset=0`, `completed=false`, `total_imported=0`; no se importaron audiolibros en ese primer intento.
- La PR #54 se fusionó en `main`: https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/54. Commit de merge/squash: `0ad021485a5a5ffedb714c77816eee4a80323d82`.
- El importador pide ahora lotes de 100 en lugar de 500 y omite los objetos ampliados `sections`, que no se convertían en pistas reproducibles. Conserva `num_sections` como metadato y mantiene `audio_tracks=[]`, `playable_audio_sections=0` y `direct_playback_enabled=false`. Los errores HTTP no exitosos incluyen un fragmento breve y saneado de la respuesta; un JSON inválido recibe un diagnóstico explícito.
- La documentación oficial de LibriVox confirma que el límite superior de `limit` es 500 y que `sections` forma parte de los campos opcionales activados por `extended=1`: https://librivox.org/api/info. La reducción de lote y payload es una optimización defensiva y mejora el diagnóstico; **no prueba que se haya aislado la causa original del 400**.
- Staging Vercel de la rama probada: `dpl_DyrHmEuoECJvwzytBL18HzQ2usNA`, URL https://noir-vault-ftt2zu2vo-cruzgalindocamiloandres574-8998.vercel.app, estado `READY`; Next.js build terminó correctamente, incluido chequeo de tipos y lint. GitHub Actions no reportó una ejecución para el commit de merge; no se declara CI Actions verde para esta modificación.
- Producción permanece sin cambios: `dpl_AxKTa8rRP9sdcAERfzXXDNRZVr1d`, commit `731e51c96796c1b05ff767847d18f33543789b79`, alias https://noir-vault-psi.vercel.app.
- No se ejecutó de nuevo la sincronización administrativa contra Supabase de Producción; no se insertaron ni actualizaron registros. Tampoco se activó reproducción de audiolibros, no se alteraron permisos o claves y Stripe Live sigue desactivado.
- Siguiente validación requerida: después de desplegar este código en un entorno de prueba aislado y autorizado, ejecutar un lote de LibriVox y comprobar el código HTTP/detalle devuelto, el estado de importación y los registros creados antes de continuar otros lotes. No reutilizar Production para pruebas de escritura.


## Panel administrador: ritmo de importación LibriVox — 2 de diciembre de 2026

- La PR #55 se fusionó en `main`: https://github.com/cruzgalindocamiloandres574-droid/Kingold/pull/55. Commit: `fb4d06f08b031f2a760a4f4b194806b1c631a7e9`.
- El botón del panel ahora informa el máximo real de cada ejecución: cinco lotes de 100 fichas (hasta 500 por pulsación), no 2.500.
- Entre lotes, el panel espera tres segundos para espaciar las solicitudes a LibriVox, en línea con la recomendación oficial del proveedor para consultas de grandes catálogos.
- Staging Vercel validado antes de la fusión: `dpl_6t6ZFhWLmybtRTmUGsfvgaioDEmb`, URL https://noir-vault-1l0kzn0iv-cruzgalindocamiloandres574-8998.vercel.app, estado `READY`; compilación Next.js, comprobación de tipos/lint y generación de 29 páginas completadas. No se obtuvo una ejecución de GitHub Actions para esta PR; no se declara CI Actions verde.
- La espera se ejecuta únicamente cuando hay otro lote pendiente; no modifica el progreso ni hace peticiones adicionales por sí misma.
- No se lanzó la importación desde el panel, no hubo escrituras a Supabase ni se alteró el catálogo. No se cambió el reproductor, los permisos, secretos, dominio ni configuración Stripe.
- Producción permanece sin promoción al commit nuevo. El staging mantiene SSO de Preview activado.
