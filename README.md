# NOIR VAULT

Plataforma web de descubrimiento y reproducción de cine, series, anime, manga, documentales, cortometrajes, podcasts y otros formatos. Construida con Next.js 15, React 19, TypeScript, Supabase y Stripe.

## Funcionalidades implementadas

- Portada editorial responsive con fondo cinematográfico animado y soporte para `prefers-reduced-motion`.
- Catálogo conectado a Supabase, paginado y con búsqueda por título, sinopsis y género.
- Filtros por formato, género, idioma de audio, tipo de acceso y largometrajes.
- Fichas con póster, sinopsis, autoría, créditos, fuente y licencia.
- Reproducción HTML5 de fuentes de vídeo y audio registradas, con fuente alternativa cuando existe, selección de pistas de audio/subtítulos y diagnósticos básicos del navegador.
- Enlaces a fuentes y lectores oficiales para contenidos que NOIR VAULT no aloja.
- Seguimiento del progreso de reproducción para usuarios autenticados.
- Biblioteca personal con favoritos y sección de continuar viendo, protegida por políticas RLS por usuario.
- Registro, inicio de sesión, recuperación de contraseña y página de cuenta.
- Panel de administración protegido por rol, con altas de catálogo, contadores por sección e importaciones.
- Importadores de metadatos desde Wikidata/Wikimedia Commons y fichas de audiolibros de LibriVox.
- Integración de Stripe Checkout, portal de facturación y webhook de sincronización de suscripciones, con barreras de seguridad que mantienen los cobros cerrados mientras no se cumplan las condiciones de prueba y derechos.
- Pruebas automatizadas para configuración segura de Stripe, duración de subtítulos, redirecciones de autenticación, allowlist de embeds, validación de URLs multimedia, elegibilidad Premium, respuestas de importación LibriVox y validación de respuestas SPARQL de Wikidata y de imágenes de Wikimedia Commons, preservación de metadatos de póster, recuperación acotada y bloqueos temporales de importación, deduplicación por QID y título, autorización de métodos de sincronización y protección de escrituras contra solicitudes cross-origin. Las licencias Creative Commons se enlazan conservando sus restricciones NC/ND.
- Bloqueo atómico por usuario para evitar sesiones de Checkout duplicadas; cada intento se identifica por UUID y se libera mediante webhooks firmados cuando termina o expira.

## Estado y límites importantes

NOIR VAULT es una biblioteca multiformato en desarrollo, no un servicio con derechos universales sobre películas comerciales. El catálogo mezcla obras con fuentes reproducibles y fichas que abren plataformas externas. La reproducción externa, las pistas disponibles y la disponibilidad territorial dependen del titular o proveedor correspondiente.

El reproductor HTML5 utiliza archivos directos registrados en el catálogo; no proporciona DRM, CDN privada, transcodificación propia ni garantías de reproducción para todos los códecs y dispositivos. Una URL externa puede dejar de funcionar sin que NOIR VAULT controle ese servicio.

Stripe y el estado de suscripción están conectados a nivel de checkout/webhook/cuenta. El servidor bloquea el inicio de Checkout mientras no exista al menos un título Premium publicado, disponible, con fuente multimedia y fundamento comercial verificable. La membresía permanece en modo de prueba y no se debe activar el modo Live hasta validar los derechos, las reglas de acceso premium y el recorrido de compra completo. No asumir que la suscripción por sí sola protege todo el catálogo.

El importador de Wikidata crea fichas de metadatos, no importa películas ni concede derechos de exhibición. Las imágenes de Commons solo se usan cuando la licencia identificada es reutilizable. Cada fuente audiovisual debe revisarse por separado antes de activarse.

## Requisitos

- Node.js 20.9 o superior.
- npm.
- Proyecto Supabase.
- Cuenta de Stripe para pruebas; las claves y el precio deben configurarse antes de usar checkout.
- Alojamiento compatible con el uso comercial para el lanzamiento. El proyecto Vercel Hobby actual es una versión heredada y no debe usarse para operar un servicio comercial. La migración preparada está en `docs/NETLIFY_MIGRATION.md`.

## Despliegue y publicación

El proyecto conserva configuración de Vercel por compatibilidad con el sitio heredado, pero el alias público actual corresponde a una versión anterior y no recibe automáticamente los commits de `main`. Los despliegues automáticos de Git están desactivados para evitar publicar cambios sin validar.

La migración comercial a Netlify está preparada pero todavía no conectada. Sigue `docs/NETLIFY_CONNECT_FROM_ANDROID.md` para enlazar el repositorio y `docs/NETLIFY_MIGRATION.md` para configurar variables, callbacks y pruebas posteriores. No marques el sitio como publicado hasta comprobar un despliegue correcto y ejecutar las pruebas de humo.

**Plan de salida a producción:** consulta [`docs/RELEASE_PLAN.md`](docs/RELEASE_PLAN.md) para ver el orden de trabajo, el estado comprobado, los bloqueos, los criterios de cierre y las acciones que requieren acceso a las cuentas del propietario.

No habilites importaciones programadas al principio de la migración: los importadores actuales necesitan lotes y límites de tiempo adaptados a Netlify Scheduled Functions. Usa el panel de administración hasta que esa adaptación se pruebe.

## Desarrollo local

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Comprobaciones disponibles:

```bash
npm run lint
npm run build
npm run test:stripe-test-config
npm run test:subtitle-duration
npm run test:auth-redirect
npm run test:safe-external-embed
npm run test:safe-media-url
npm run test:premium-playback-readiness
npm run test:librivox-import
npm run test:catalog-import-dedupe
npm run test:wikidata-import
npm run test:commons-image-response
npm run test:wikidata-image-metadata
npm run test:wikidata-import-offset
npm run test:catalog-import-lock
npm run test:license-url
npm run test:catalog-sync-method
npm run test:same-origin-write
```

## Variables de entorno

Copia `.env.example` en `.env.local` y completa los valores:

- `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: clave pública/publishable para navegador y sesiones.
- `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY`: credencial privada para tareas administrativas del servidor. Configura solo la que corresponda y nunca la expongas con prefijo `NEXT_PUBLIC_`.
- `STRIPE_SECRET_KEY`: clave secreta de Stripe. En esta etapa se admiten claves de prueba únicamente en vistas previas con una base Supabase distinta a Producción. El backend conserva compatibilidad con el nombre heredado `stripe_secret_client`; para instalaciones nuevas usa `STRIPE_SECRET_KEY`.
- `STRIPE_TEST_SUPABASE_PROJECT_REF`: referencia de un proyecto Supabase aislado, diferente del proyecto de Producción. Debe coincidir exactamente con el hostname de `NEXT_PUBLIC_SUPABASE_URL`. No se habilita Stripe Test si esta variable falta o apunta al proyecto real.
- `STRIPE_WEBHOOK_SECRET`: secreto de firma del webhook.
- `STRIPE_PRICE_ID`: identificador del precio de suscripción.
- `NEXT_PUBLIC_SITE_URL`: URL pública del sitio.
- `CRON_SECRET`: secreto **obligatorio** en producción para autorizar las dos importaciones programadas de Vercel. Sin esta variable, las rutas de Cron responden `401`.

Las claves privadas solo deben guardarse en el entorno del servidor (por ejemplo, variables de entorno de Vercel), no en GitHub, código cliente ni capturas públicas.

## Supabase

El esquema inicial y los cambios versionados están en `supabase/schema.sql` y `supabase/migrations/`. El proyecto desplegado ya contiene cambios posteriores al esquema inicial; **no ejecutes el archivo `schema.sql` sobre la base de datos existente**. Antes de instalar en una base nueva, revisa y aplica las migraciones en el orden correspondiente y comprueba las políticas RLS. La clave privada de Supabase nunca debe usarse en componentes cliente.

La lectura pública del catálogo está limitada a registros publicados por las políticas RLS. Las escrituras de administración requieren el rol `admin`; las importaciones usan una credencial privada del servidor.

El bloqueo anti-duplicados de Checkout se versiona en:
- `20261127200000_prevent_duplicate_checkout_sessions.sql`: tabla privada con RLS y adquisición atómica del intento.
- `20261127200500_bind_checkout_lock_to_attempt.sql`: UUID del intento para que un webhook atrasado no libere un bloqueo nuevo.

Ambas migraciones ya están aplicadas al proyecto conectado. En una instalación nueva, aplícalas después del esquema base y las migraciones de autenticación/suscripciones.

La biblioteca personal usa las migraciones `20261128224026_create_user_library.sql` y `20261128224320_restrict_user_library_targets.sql`. La ruta de reproducción usa `/?watch=<movie_id>&track=<n>` y `GET /api/catalog?id=<uuid>` para localizar una ficha en cualquier página bajo la sesión y las políticas RLS vigentes. La tabla solo concede acceso a usuarios autenticados, limita cada fila al propietario y solo permite guardar títulos publicados visibles para esa sesión.

La biblioteca personal añade el índice `20261128225941_index_user_library_movie_fk.sql` sobre `user_library.movie_id` para acelerar las operaciones de clave foránea y las cascadas al borrar títulos.

Las políticas de reproducción usan `20261128222319_require_commercial_reuse_basis_for_playback.sql`, `20261128225017_require_license_evidence_for_playback.sql` y `20261128225312_allow_alternate_https_license_evidence.sql`. Para leer medios internos se exige permiso explícito, fundamento comercial específico, análisis de licencia y una URL HTTPS de evidencia en `license_url`, `rights_evidence_url` o `source_page_url`. La migración `20261128225452_enforce_premium_rights_on_admin_writes.sql` refuerza además las políticas RLS de escritura: impide crear o actualizar títulos como Premium si no cumplen disponibilidad, fuente HTTPS y evidencia comercial completa.

## Tareas programadas

`vercel.json` define dos importaciones diarias:

- `/api/catalog/sync`: metadatos de cine desde Wikidata y datos/imágenes reutilizables de Wikimedia Commons.
- `/api/catalog/sync/librivox`: fichas de audiolibros de LibriVox.

Las rutas de sincronización exigen una sesión administradora o un encabezado `Authorization: Bearer <CRON_SECRET>`. No publiques ni compartas ese secreto.

## Stripe

Rutas implementadas:

- `POST /api/checkout`: crea una sesión de Checkout para el usuario autenticado y bloquea intentos simultáneos duplicados.
- `POST /api/portal`: abre el portal de facturación del cliente autenticado.
- `POST /api/stripe-webhook`: valida la firma del webhook, sincroniza el estado de suscripción y libera únicamente el intento de Checkout asociado.

El webhook debe escuchar estos eventos:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.expired`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `customer.subscription.paused`
- `customer.subscription.resumed`
- `invoice.paid`
- `invoice.payment_failed`

Stripe Test, Checkout, el portal y el webhook sólo se habilitan en Preview/desarrollo con `STRIPE_TEST_SUPABASE_PROJECT_REF` válido y una base Supabase aislada. En los entornos Production de Vercel y Netlify se bloquean los endpoints de prueba para evitar que webhooks de prueba escriban en la base real. El bloqueo de Checkout expira automáticamente; no borres manualmente registros de intentos para resolver una sesión todavía abierta.

## Repositorio

- Aplicación: `app/`
- Endpoints: `app/api/`
- Cliente de Supabase: `lib/supabase/`
- Esquema y migraciones: `supabase/`
- Configuración de tareas programadas: `vercel.json`
- Integración continua: `.github/workflows/`
