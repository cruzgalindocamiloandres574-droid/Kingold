# Conectar NOIR VAULT a Netlify desde Android

**Objetivo:** enlazar el repositorio existente sin comprar un plan ni crear otro dominio.

## Antes de empezar

- Usa la misma cuenta GitHub que tiene el repositorio `cruzgalindocamiloandres574-droid/Kingold`.
- Selecciona únicamente el plan Free. No añadas funciones pagas, créditos automáticos ni complementos.
- No compartas contraseñas, códigos de GitHub ni claves de Supabase/Stripe en el chat.

## Pasos desde el teléfono

1. Abre https://app.netlify.com/signup o https://app.netlify.com/.
2. Elige continuar con GitHub y autoriza Netlify en GitHub. Cuando GitHub muestre la lista de repositorios, concede acceso a `Kingold`. No es necesario dar acceso a todos los repositorios.
3. En Netlify, abre **Add new site** o **Add new project** y elige **Import an existing project**.
4. Selecciona **GitHub**, busca `Kingold` y elige la rama `main`.
5. Conserva los ajustes que detecte Netlify desde el archivo `netlify.toml`: comando `npm run build` y Node.js 22. No cambies el comando ni añadas un plugin de Next.js antiguo.
6. El asistente de Netlify puede mostrarte un nombre provisional `.netlify.app`. Anótalo; será la URL pública inicial y la necesitaré para terminar la configuración de redirects.

## Variables que habrá que configurar en Netlify

Configúralas en la sección **Site configuration → Environment variables** (el nombre exacto puede variar según la interfaz):

| Variable | Origen / regla |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase actual |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública/anon de Supabase |
| `SUPABASE_SECRET_KEY` o `SUPABASE_SERVICE_ROLE_KEY` | Configura una sola credencial privada del servidor; nunca usar prefijo `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | La URL HTTPS `.netlify.app` que Netlify asignó |
| `CRON_SECRET` | Solo para futuras tareas protegidas de sincronización |

**Stripe:** no configures claves Live. Checkout debe continuar cerrado hasta crear y comprobar un proyecto Supabase aislado para las pruebas de Stripe y completar la validación de derechos del catálogo. No copies claves de Producción a Preview.

Si la interfaz intenta iniciar el despliegue antes de que puedas configurar las variables, no cambies el plan ni los ajustes del proyecto; completa el enlace del repositorio y detente en esa pantalla. Se puede ajustar la configuración del sitio antes del despliegue definitivo.

## Después de enlazarlo

Cuando Netlify asigne el hostname HTTPS, abre **Supabase → Authentication → URL Configuration** y configura:

- **Site URL:** `https://HOSTNAME-NETLIFY`.
- **Redirect URLs del hostname Netlify:** `https://HOSTNAME-NETLIFY/auth/confirm` y `https://HOSTNAME-NETLIFY/auth/callback`. Como el Site URL usa ese mismo host, Supabase puede mantener los parámetros de consulta del flujo de confirmación.
- **Dominio propio verificado:** añade los patrones `https://CUSTOM-DOMAIN/auth/confirm**` y `https://CUSTOM-DOMAIN/auth/callback**`. El callback de confirmación lleva parámetros como `?next=/cuenta`; una entrada exacta sin comodín puede no coincidir y Supabase podría redirigir al Site URL de Netlify. No escribas el carácter `?` en el patrón: en la lista de Supabase actúa como comodín.
- Si el dominio propio será el host canónico, establece tanto el **Site URL de Supabase** como `NEXT_PUBLIC_SITE_URL` en ese dominio verificado antes de usarlo para registro y confirmación.

El registro y reenvío de confirmación de NOIR VAULT generan actualmente `/auth/confirm?next=...`; `/auth/callback` se conserva para los flujos OAuth o compatibles.

Envía solo una captura de la página de Netlify donde se vea el nombre del sitio y su URL pública. Oculta cualquier variable, clave, token o dato sensible. Con el hostname podré revisar el ajuste de URL canónica, los redirects de Supabase y la lista final de pruebas.

**Importante:** enlazar GitHub no significa que la web esté publicada. El lanzamiento se considera terminado únicamente después de que el despliegue esté correcto y pasen las pruebas de cuenta, catálogo, administración y reproducción.
