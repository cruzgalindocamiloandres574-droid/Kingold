# NOIR VAULT

Plataforma web de descubrimiento y reproducción de cine, series, anime, manga, documentales, cortometrajes, podcasts y otros formatos. Construida con Next.js 15, React 19, TypeScript, Supabase, Stripe (pruebas heredadas) y Mercado Pago (integración de pruebas preparada).

Antes de fusionar o publicar, sigue la [lista de preparación de liberación](RELEASE_CHECKLIST.md), que registra las validaciones pendientes de dominio, autenticación, base aislada, licencias, hosting y pagos.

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
- Integración heredada de Stripe Checkout, portal de facturación y webhook de sincronización de suscripciones.
- Integración de suscripciones de Mercado Pago preparada para pruebas, con webhook firmado, sincronización de pagos recurrentes y cancelación desde Mi cuenta.
- Bloqueo atómico por usuario para evitar sesiones de Checkout duplicadas; cada intento se identifica por UUID y se libera mediante webhooks firmados cuando termina o expira.

## Estado y límites importantes

NOIR VAULT es una biblioteca multiformato en desarrollo, no un servicio con derechos universales sobre películas comerciales. El catálogo mezcla obras con fuentes reproducibles y fichas que abren plataformas externas. La reproducción externa, las pistas disponibles y la disponibilidad territorial dependen del titular o proveedor correspondiente.

El reproductor HTML5 utiliza archivos directos registrados en el catálogo; no proporciona DRM, CDN privada, transcodificación propia ni garantías de reproducción para todos los códecs y dispositivos. Una URL externa puede dejar de funcionar sin que NOIR VAULT controle ese servicio.

Stripe y el estado de suscripción están conectados a nivel de checkout/webhook/cuenta. El servidor bloquea el inicio de Checkout mientras no exista al menos un título Premium publicado, disponible, con fuente multimedia y fundamento comercial verificable. La membresía permanece en modo de prueba y no se debe activar el modo Live hasta validar los derechos, las reglas de acceso premium y el recorrido de compra completo. No asumir que la suscripción por sí sola protege todo el catálogo.

El importador de Wikidata crea fichas de metadatos, no importa películas ni concede derechos de exhibición. Las imágenes de Commons solo se usan cuando la licencia identificada es reutilizable. Cada fuente audiovisual debe revisarse por separado antes de activarse.

## Alojamiento y lanzamiento comercial

El despliegue actual de NOIR VAULT está en Vercel Hobby y se conserva únicamente para desarrollo y validación no comercial. Las condiciones vigentes de Vercel restringen Hobby al uso personal o no comercial; una plataforma que cobre membresías debe migrarse antes de iniciar operaciones comerciales o utilizar un plan que permita ese uso. No se debe activar la facturación real ni presentar el sitio como servicio comercial mientras siga en Hobby.

Para mantener el objetivo de no generar gastos iniciales, se ha identificado Netlify Free como alternativa candidata: Netlify indica que permite proyectos comerciales. El plan Free incluye 300 créditos al mes con límite estricto y sin recarga automática; al agotarlos, los proyectos se pausan hasta el siguiente ciclo. No ofrece SLA. Además, Free no incluye Secrets Controller ni la función de mantener las claves privadas protegidas en el panel; esa capacidad aparece desde Personal (US$9/mes). Por eso no se deben colocar credenciales de cobro en Netlify Free hasta aprobar una solución segura de secretos sin costo. La documentación de Netlify admite Next.js desde 13.5 y ofrece Scheduled Functions en todos los planes, pero estas tienen un límite de ejecución de 30 segundos y solo se ejecutan automáticamente en despliegues publicados. Las importaciones actuales usan rutas Next.js con `maxDuration = 60` y una petición externa de LibriVox con timeout de 35 segundos, por lo que no se deben conectar directamente a Scheduled Functions sin rediseñar la ejecución; una alternativa sería dispararlas desde GitHub Actions con un secreto guardado en GitHub o convertirlas en Background Functions (hasta 15 minutos) y probar la invocación. La compatibilidad de esta aplicación Next.js 15.2.4, las funciones Node.js, las rutas API, los dos procesos programados, las variables privadas, autenticación Supabase y webhooks Stripe/Mercado Pago debe probarse en una rama y un sitio aislados antes de cambiar DNS o producción. No se ha creado un sitio Netlify ni se ha movido el dominio. Si el límite gratuito se agota, el servicio podría pausarse; no se debe habilitar recarga automática ni incurrir en cargos.

Referencias: [Términos de Vercel — Hobby](https://vercel.com/legal/terms), [Netlify — planes y créditos](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/), [Netlify — soporte Next.js](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/), [Netlify — funciones programadas](https://docs.netlify.com/build/functions/scheduled-functions/), [Netlify — comparativa Free/Personal](https://www.netlify.com/pricing/), [Netlify — Secrets Controller](https://docs.netlify.com/build/environment-variables/secrets-controller/).

## Requisitos

- Node.js 22.6 o superior (los scripts de prueba usan `--experimental-strip-types`; CI usa Node 22).
- npm.
- Proyecto Supabase.
- Cuenta de Mercado Pago Developers para credenciales de prueba. Stripe queda disponible como integración heredada de pruebas.
- Proyecto Vercel para despliegue y tareas programadas.

## Desarrollo local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Comprobaciones disponibles:

```bash
npm run lint
npm run build
```

## Variables de entorno

Copia `.env.example` en `.env.local` y completa los valores:

- `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: clave pública/publishable para navegador y sesiones.
- `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY`: credencial privada para tareas administrativas del servidor. Configura solo la que corresponda y nunca la expongas con prefijo `NEXT_PUBLIC_`.
- `STRIPE_SECRET_KEY`: clave secreta de Stripe. Mantén una clave de prueba hasta completar validaciones y aprobar el lanzamiento. El backend conserva compatibilidad con el nombre heredado `stripe_secret_client`; para instalaciones nuevas usa `STRIPE_SECRET_KEY`.
- `STRIPE_TEST_SUPABASE_PROJECT_REF`: referencia de una base Supabase aislada donde se permiten los webhooks y checkout de Stripe en modo de prueba. Debe coincidir con `NEXT_PUBLIC_SUPABASE_URL` y ser distinta de Production.
- `STRIPE_WEBHOOK_SECRET`: secreto de firma del webhook.
- `STRIPE_PRICE_ID`: identificador del precio de suscripción de Stripe.
- `MERCADOPAGO_TEST_ACCESS_TOKEN`: Access Token del bloque Credenciales de prueba de la aplicación de Mercado Pago.
- `MERCADOPAGO_WEBHOOK_SECRET`: firma secreta para validar las notificaciones de Mercado Pago.
- `MERCADOPAGO_TEST_COLLECTOR_ID`: User ID numérico de la cuenta vendedora de prueba, que el backend compara con el `collector_id` devuelto por Mercado Pago antes de mostrar el checkout.
- `MERCADOPAGO_TEST_PAYER_EMAIL`: correo de una cuenta compradora de prueba de Mercado Pago, con dominio `@testuser.com` (por ejemplo, `test@testuser.com`). El backend deshabilita el checkout si el correo no pertenece a ese dominio; nunca uses el correo personal del usuario de NOIR VAULT.
- `MERCADOPAGO_TEST_SUPABASE_PROJECT_REF`: identificador de un proyecto Supabase aislado para pruebas. También en desarrollo local debe ser distinto del proyecto de Production. En Vercel, la integración de prueba solo se permite en Preview; en Netlify, únicamente en `deploy-preview` o `branch-deploy`. En cualquiera de esos entornos configura la URL, clave publicable y clave secreta/service-role del mismo proyecto aislado; nunca reutilices las claves de Production.
- `MERCADOPAGO_TEST_CHECKOUT_ENABLED`: debe permanecer `false` hasta completar la configuración y aprobar las pruebas.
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

## Mercado Pago (integración de pruebas)

La integración de suscripciones de Mercado Pago está preparada en una rama de trabajo y permanece deshabilitada por defecto. No configura credenciales productivas ni activa cobros reales. Como protección adicional, el backend rechaza cualquier configuración de Mercado Pago en producción salvo que el contexto sea un Preview de Vercel (`VERCEL_ENV=preview`) o un Preview/branch deploy de Netlify (`CONTEXT=deploy-preview` o `CONTEXT=branch-deploy`). También exige que `MERCADOPAGO_TEST_SUPABASE_PROJECT_REF` coincida con `NEXT_PUBLIC_SUPABASE_URL` y sea distinto del proyecto Supabase de Production. Esto evita que un webhook de prueba escriba una suscripción ficticia en la base de datos real y active Premium en el sitio público. Para habilitar pruebas, usa el Access Token del selector **Prueba**, la clave secreta generada para el webhook de prueba, el User ID de la cuenta vendedora de prueba y el correo de una cuenta compradora de prueba. El Access Token de prueba puede compartir el prefijo `APP_USR` con producción; confirma el entorno en el panel antes de copiarlo. Como el prefijo `APP_USR` no distingue el entorno, el backend consulta `/users/me` y exige simultáneamente el User ID configurado y la etiqueta de cuenta de prueba `test_user` en el campo `tags`; si falta cualquiera de esas señales, bloquea la creación de la preaprobación. Mercado Libre documenta esa etiqueta para las cuentas de prueba generadas. El backend comprueba que el `collector_id` de cada preaprobación coincida con el vendedor configurado. Antes de procesar una notificación firmada también consulta `/users/me` y exige el ID exacto del vendedor y la etiqueta `test_user`; no usa el campo `live_mode` del cuerpo como prueba de entorno, porque la decisión se basa en la identidad verificada de la cuenta.

Actualmente Vercel omite intencionalmente los despliegues Preview de ramas y solo permite Production desde `main`: las variables Preview todavía comparten claves de Supabase con Production y la cuota diaria de despliegues Hobby se agotó. Por tanto, el webhook de Mercado Pago no puede probarse todavía en un Preview de Vercel. No relajes el filtro de despliegue ni configures webhooks de prueba contra el dominio público. Primero se necesita un proyecto Supabase aislado, credenciales de Preview correspondientes a ese proyecto y una revisión explícita del filtro antes de reactivar despliegues de ramas.

Rutas:
- `GET /api/mercadopago/checkout`: informa si la configuración y el inventario Premium están presentes; no valida la identidad del vendedor. Esa comprobación ocurre al iniciar el checkout.
- `POST /api/mercadopago/checkout`: crea una suscripción mensual de prueba de $20.000 COP. Exige sesión autenticada, contenido Premium con evidencia de derechos y bloqueo de intento duplicado. Compara el `collector_id` devuelto con la cuenta vendedora de prueba configurada en el servidor antes de devolver `init_point`; intenta cancelar la preaprobación si la cuenta no coincide. Si el proveedor no confirma esa cancelación, no entrega el enlace de pago y conserva el bloqueo temporal; un error de checkout no debe interpretarse como confirmación de cancelación. El estado debe reconciliarse con el proveedor antes de reintentar.
- `POST /api/mercadopago/webhook`: valida la firma HMAC y consulta el recurso correspondiente en la API del proveedor antes de sincronizar la suscripción.
- `POST /api/mercadopago/cancel`: cancela la suscripción de Mercado Pago asociada a la cuenta autenticada.

Las confirmaciones de email con `token_hash` no se consumen durante el GET inicial, porque algunos proveedores de correo inspeccionan enlaces automáticamente. El enlace lleva a `/confirmar-correo`; solo al pulsar **CONFIRMAR CORREO** se envía un POST same-origin que verifica el token con un cliente Supabase sin persistencia de sesión. Así se activa la cuenta sin iniciar ni reemplazar la sesión del navegador que abre el enlace. Después, la persona vuelve a `/login` y se autentica con su contraseña. Los flujos de login por enlace y recuperación usan el flujo PKCE con `code`.

Para usar el flujo resistente a prefetch, en Supabase Dashboard abre **Authentication → Email Templates → Confirm signup** y cambia el enlace de confirmación para que use el redirect recibido por la app más el hash: `<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirmar correo</a>`. La página de la app muestra entonces el botón de confirmación explícita. El template predeterminado `{{ .ConfirmationURL }}` sigue usando la verificación hospedada de Supabase y puede consumirse por sistemas que inspeccionan enlaces; confirma que el template quedó guardado antes de publicar el registro.

El acceso Premium no se concede por regresar del checkout ni por crear una preaprobación. Solo se habilita después de comprobar una factura recurrente aprobada, moneda COP, importe de $20.000 y estado autorizado de la suscripción. Sin un periodo pagado futuro, el acceso permanece cerrado. Una cancelación conserva el acceso hasta el final del periodo ya pagado cuando este sigue vigente. Además, una factura recurrente aprobada antes o durante la cancelación puede llegar tarde al webhook; si se verifica su importe, moneda y periodo futuro, se concede únicamente el tiempo efectivamente pagado y se mantiene la no renovación. La cancelación no reactiva cargos futuros.

Cuando exista un Preview aislado y habilitado, configura en la aplicación de pruebas de Mercado Pago su URL terminada en `/api/mercadopago/webhook` y activa los tópicos `payment`, `subscription_preapproval` y `subscription_authorized_payment`. Añade las credenciales de prueba únicamente al entorno **Preview** del proveedor de alojamiento aislado; nunca las copies a Production. El webhook valida `x-signature` y `x-request-id`, verifica la identidad del vendedor de prueba con la API del proveedor, consulta el recurso y sincroniza el resultado. Antes de habilitar el checkout de Preview, envía una notificación de prueba desde Mercado Pago y confirma que llega al handler firmado y obtiene la respuesta esperada. La protección SSO de Vercel puede bloquear webhooks externos; comprueba la entrega sin modificar la protección de Production. No uses el dominio público de producción para estas pruebas. Consulta la documentación oficial de [Webhooks de Mercado Pago](https://www.mercadopago.com.co/developers/es/docs/subscriptions/additional-content/your-integrations/notifications/webhooks).

Guarda Access Tokens, claves privadas y secretos de webhook únicamente como variables privadas del servidor en el entorno Preview seleccionado de Vercel o Netlify; nunca en variables públicas, repositorio, código cliente, mensajes ni capturas. Antes de la prueba E2E aprobada, confirma que el Preview apunta a un proyecto Supabase aislado. Mantén la bandera desactivada por defecto; actívala solo durante la prueba E2E con credenciales verificadas y vuelve a desactivarla al terminar. Production debe permanecer siempre desactivado mientras no exista aprobación expresa del lanzamiento.

## Stripe

El checkout y webhook de Stripe conservan **solo modo de prueba**. Como un evento de prueba también puede crear una fila de suscripción, ambos extremos quedan bloqueados en Vercel/Netlify Production. Para probarlos se exige `STRIPE_TEST_SUPABASE_PROJECT_REF`, coincidente con `NEXT_PUBLIC_SUPABASE_URL` y distinto de la base pública de Production; Vercel Preview, Netlify deploy-preview/branch-deploy y desarrollo local con esa base aislada son los únicos contextos permitidos. Nunca apuntes un webhook de prueba a la base real. Las claves Live y los eventos `livemode` se rechazan.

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

Prueba el flujo completo en modo test antes de activar cobros reales. El bloqueo de Checkout expira automáticamente; no borres manualmente registros de intentos para resolver una sesión todavía abierta.

## Repositorio

- Aplicación: `app/`
- Endpoints: `app/api/`
- Cliente de Supabase: `lib/supabase/`
- Esquema y migraciones: `supabase/`
- Configuración de tareas programadas: `vercel.json`
- Integración continua: `.github/workflows/`
