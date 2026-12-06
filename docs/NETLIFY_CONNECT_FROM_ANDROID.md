# Conectar NOIR VAULT a Netlify desde Android — Staging

**Objetivo:** preparar un despliegue de pruebas de la rama correcta sin mover el dominio, sustituir Vercel ni contratar un plan.

## Antes de empezar

- Repositorio: `cruzgalindocamiloandres574-droid/Kingold`.
- Rama que contiene el código revisado: `staging/noir-vault`.
- No selecciones `main` para esta primera prueba: no es la rama de Staging que acabamos de validar.
- Elige únicamente el plan **Free**. No agregues complementos, compra de créditos ni auto-recharge.
- No cambies DNS ni asignes el dominio propio.
- No compartas contraseñas, códigos de GitHub ni claves API en el chat.

## Crear el sitio de Staging

1. Abre https://app.netlify.com/ e inicia sesión o crea una cuenta.
2. Elige continuar con GitHub y autoriza acceso únicamente al repositorio `Kingold`.
3. En Netlify selecciona **Add new project** → **Import an existing project** → **GitHub** y elige `cruzgalindocamiloandres574-droid/Kingold`.
4. Crea un sitio separado para pruebas, con un nombre parecido a `noir-vault-staging`.
5. Configura la rama `staging/noir-vault` como **Branch deploy** del sitio. Mantén `main` sin publicar y no actives el dominio propio.
6. Conserva la configuración detectada desde `netlify.toml`: comando `npm run build` y Node.js 22. Deja que Netlify aplique su adaptador actual de Next.js; no instales el plugin antiguo manualmente.
7. Cuando Netlify genere la URL branch-deploy `.netlify.app`, anótala. La URL exacta se necesita para las variables públicas y los Redirect URLs de Supabase.

Crear un Branch Deploy no cobra el cargo de despliegue de Producción. Sin embargo, las solicitudes web, el cómputo de funciones y el ancho de banda del Branch Deploy sí consumen créditos. El plan Free tiene 300 créditos mensuales compartidos con límite rígido y auto-recarga desactivada. Netlify limita Free a un propietario de equipo; el repositorio es público, por lo que Git contributors pueden desplegar según la tabla actual. No cambies a un despliegue de Producción para esta prueba.

## Variables de entorno — solo contexto Branch Deploy

En **Site configuration → Environment variables**, configura para el contexto Branch Deploy:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://pyytoowwcmedwepwksqp.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave publicable/anon del proyecto Supabase Staging |
| `NEXT_PUBLIC_SITE_URL` | URL HTTPS exacta branch-deploy que Netlify acaba de asignar |

Introduce la clave publicable directamente en el panel de Netlify. No la envíes por el chat.

**No añadas en esta prueba:** `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID` ni claves de Production. La portada y el catálogo público deben funcionar con la clave publicable y RLS. Checkout queda cerrado.

## Supabase Auth de Staging

En Supabase Dashboard, selecciona el proyecto **noir-vault-staging** (ref. `pyytoowwcmedwepwksqp`) y en Authentication → URL Configuration añade a Redirect URLs:

- `https://TU-SITIO-BRANCH.netlify.app/auth/confirm**`
- `https://TU-SITIO-BRANCH.netlify.app/auth/callback**`

Sustituye el host por la URL exacta que asignó Netlify. No cambies la configuración de Supabase Production. Mantén la Site URL vigente hasta haber comprobado que el flujo de confirmación/redirección desde la URL branch-deploy funciona correctamente; cualquier cambio de Site URL se hace solo en Staging.

El primer administrador sigue siendo una acción del propietario. Crea una cuenta de tu propiedad desde Authentication → Users en Supabase Staging y sigue `docs/STAGING_ADMIN_BOOTSTRAP.md`. No concedas rol admin a otra persona ni pegues credenciales en GitHub.

## Pruebas antes de mover el dominio

- La portada y las rutas de cuenta deben responder.
- `/api/catalog?page=1` debe mostrar las seis fichas disponibles y las cuatro pendientes.
- `/api/catalog/sync` debe rechazar a visitantes sin sesión administrativa.
- `/api/checkout` debe permanecer cerrado; no agregues Stripe ni claves privadas.
- Prueba registro, confirmación y recuperación con una cuenta de Staging controlada.
- Comprueba reproducción real de cada embed en Android; HTTP 200 no demuestra que el vídeo se reproduzca.
- Revisa en Netlify el consumo de créditos y detén las pruebas antes de alcanzar el límite. Un Branch Deploy no es gratis en consumo de tráfico, ancho de banda o cómputo.

## Límites del plan Free

Netlify confirma que Free admite proyectos comerciales, pero dispone de 300 créditos mensuales con límite rígido y sin recarga automática. Si se agotan, el proyecto puede pausarse hasta el siguiente ciclo mensual o hasta pasar a un plan de pago. El tráfico web (incluidas solicitudes a Branch Deploys), ancho de banda y cómputo consumen créditos; cada despliegue de Producción también cuesta créditos. La creación de un Branch Deploy no cobra el cargo de publicación de Producción, pero su uso sí se mide. No alojes archivos de películas en Netlify; los vídeos deben permanecer en fuentes autorizadas externas.

Fuentes oficiales:
- https://www.netlify.com/platform/
- https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- https://docs.netlify.com/manage/accounts-and-billing/billing/resume-paused-projects/

**Importante:** los imports programados no se activan en esta primera prueba. Netlify limita Scheduled Functions a 30 segundos; las rutas actuales de importación pueden exceder ese tiempo. Las solicitudes de servidor normales disponen de hasta 60 segundos, pero deben probarse antes de confiar en ellas. Consulta el análisis técnico en docs/NETLIFY_MIGRATION.md. Conectar GitHub no completa la migración. Vercel y el dominio actual permanecen intactos hasta que el branch-deploy de Netlify pase las pruebas y el propietario autorice por separado el cambio.
