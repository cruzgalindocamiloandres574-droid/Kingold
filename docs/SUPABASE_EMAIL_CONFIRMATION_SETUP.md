# Configuración de confirmación de correo — NOIR VAULT

## Estado verificado del proyecto

- Proyecto Supabase de pruebas `noir-vault-staging` (`pyytoowwcmedwepwksqp`): creado el **5 de diciembre de 2026**. No confundirlo con la base anterior/Producción.
- Organización: plan **Free**.
- La documentación oficial de Supabase indica que, desde el 3 de junio de 2026, los proyectos Free nuevos que usan el SMTP predeterminado no pueden modificar las plantillas de correo. Se mantienen las plantillas predeterminadas; para personalizarlas hace falta configurar un proveedor SMTP propio.
- Referencia: https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier

Por eso hay dos modos posibles. No se debe seguir la guía antigua de sustituir `{{ .ConfirmationURL }}` hasta que el propietario haya configurado un SMTP propio.

## Flujo de la aplicación

El registro y el reenvío envían `emailRedirectTo` a `/auth/confirm?next=...`.

La ruta `/auth/confirm` admite ambos formatos:

1. **Flujo estándar PKCE:** Supabase valida el enlace predeterminado `{{ .ConfirmationURL }}` y devuelve un parámetro `code`. El callback intercambia el código por sesión y redirige al destino seguro.
2. **Flujo de confirmación diferida:** cuando una plantilla editable envía `token_hash` y `type`, el GET no consume el token. La página `/confirmar-correo` lo guarda solo en memoria y, al pulsar **CONFIRMAR CORREO**, envía un POST del mismo origen. El servidor verifica el token con un cliente temporal que no persiste una sesión.

## Opción A — Mantener SMTP predeterminado de Supabase (sin coste nuevo)

Es el camino compatible con el plan actual y el presupuesto de cero, pero **solo para pruebas controladas con miembros del equipo de la organización Supabase**. El SMTP predeterminado rechaza cualquier dirección ajena al equipo, tiene un límite compartido muy bajo (actualmente 2 correos por hora, sujeto a cambios) y se ofrece sin garantía de entrega o disponibilidad. No es un servicio de producción.

**NOIR VAULT no debe abrir el registro a usuarios públicos mientras use este SMTP.** Antes de habilitar registros públicos será obligatorio configurar y verificar un SMTP propio o un Auth Send Email Hook, sin asumir que el proveedor externo sea gratuito.

1. En **Authentication → URL Configuration**, fijar el **Site URL** al hostname HTTPS definitivo de NOIR VAULT cuando Vercel esté conectado.
2. Añadir a **Redirect URLs** los callbacks del hostname definitivo: `https://HOSTNAME-FINAL/auth/confirm` (usado por registro y reenvío) y `https://HOSTNAME-FINAL/auth/callback` (OAuth/compatibilidad). Para un dominio propio verificado, añade los patrones `https://CUSTOM-DOMAIN/auth/confirm**` y `https://CUSTOM-DOMAIN/auth/callback**`: la confirmación incluye parámetros de consulta como `?next=/cuenta`, por lo que la ruta exacta sin comodín puede no coincidir. No escribas el carácter `?` en el patrón de Supabase. Si el dominio propio será el host canónico, actualiza también el Site URL de Supabase y `NEXT_PUBLIC_SITE_URL` al mismo dominio.
3. Mantener activa la confirmación de correo.
4. No intentar cambiar **Authentication → Email Templates → Confirm signup**; en este proyecto Free con SMTP predeterminado las plantillas no son editables.
5. Probar el correo predeterminado. El callback acepta el código PKCE de `{{ .ConfirmationURL }}`.

**Límite importante:** el correo predeterminado usa una URL de un solo uso. Si un escáner de seguridad del correo la abre antes que la persona, puede completar la confirmación o consumir el enlace. Si al pulsarlo aparece un error, primero intentar iniciar sesión: la cuenta podría haber quedado confirmada por la visita previa. Si Supabase indica que sigue sin confirmarse, usar **REENVIAR CORREO DE CONFIRMACIÓN**. Este modo no ofrece la protección completa del flujo de confirmación diferida.

## Opción B — Plantilla con confirmación diferida

Esta opción requiere que el propietario configure un **SMTP propio** en Supabase. La personalización de plantillas vuelve a estar disponible en Free cuando se usa un proveedor SMTP propio. Antes de elegirlo, revisar sus límites gratuitos y asegurarse de que no active cobros automáticos. No se debe introducir un proveedor ni una clave sin autorización del propietario.

Después de configurar y verificar el SMTP:

1. En **Authentication → URL Configuration**, establecer el Site URL y permitir el callback HTTPS definitivo `/auth/confirm`. Si se utilizará un dominio propio, el patrón permitido debe cubrir la query string: `https://CUSTOM-DOMAIN/auth/confirm**`; también puede hacerse canónico estableciendo el Site URL y `NEXT_PUBLIC_SITE_URL` en ese mismo dominio.
2. En **Authentication → Email Templates → Confirm signup**, reemplazar el enlace `{{ .ConfirmationURL }}` por:

```html
<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">
  Confirmar correo
</a>
```

3. La aplicación ya envía `emailRedirectTo` como `/auth/confirm?next=...`; por eso se añaden los parámetros con `&`. No volver a añadir la ruta `/auth/confirm`.
4. Repetir la prueba manual del flujo diferido.

Si se usa la plantilla indicada, el escáner solo llega a la pantalla intermedia: el token no se verifica hasta que la persona pulsa el botón.

## Pruebas manuales necesarias

### Con SMTP predeterminado

1. Usar únicamente una dirección de prueba que pertenezca a un miembro del equipo de la organización Supabase; las direcciones externas serán rechazadas por el SMTP predeterminado.
2. Crear una cuenta de prueba y abrir el enlace de confirmación desde Android.
3. Verificar que el callback devuelve a NOIR VAULT.
4. Probar iniciar sesión. Si la cuenta aún aparece sin confirmar, usar el reenvío.
5. Repetir con otro correo controlado para comprobar el reenvío.

### Con SMTP propio y plantilla diferida

1. Crear una cuenta de prueba con un correo controlado.
2. Abrir el correo desde Android sin pulsar el botón.
3. Confirmar que aparece **Confirma tu correo** y que el GET no consume el token.
4. Pulsar **CONFIRMAR CORREO** una sola vez.
5. Verificar el mensaje de confirmación e iniciar sesión.
6. Probar el reenvío con otra cuenta de prueba.

No desactivar la confirmación de correo para ocultar el problema. No usar cuentas reales de terceros.

## Alcance y límites

- Los códigos PKCE siguen intercambiándose en el callback; la recuperación de contraseña mantiene su destino `/restablecer`.
- La configuración efectiva de Site URL, Redirect URLs, SMTP y plantillas privadas solo puede comprobarse desde el panel de Supabase. La conexión disponible no expone esos ajustes.
- La configuración del hostname y los callbacks debe hacerse después de decidir el dominio/hostname final; no fijar el dominio heredado de Vercel como URL final si se va a migrar a otro proveedor de hosting.
- No requiere un plan Supabase de pago, pero el SMTP predeterminado solo permite pruebas con direcciones del equipo y no es apto para el registro público. Antes del lanzamiento público, configurar y verificar SMTP propio o un Auth Send Email Hook.
- Un proveedor SMTP externo puede tener límites o condiciones propios; no contratarlo ni configurarlo hasta verificar sus costes y contar con autorización.
- No enviar claves, contraseñas ni tokens por chat.

## Documentación oficial

- https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/testing-auth-flows
- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs


## Aviso de seguridad del plan Free — protección de contraseñas filtradas

La revisión de Auth de Supabase reporta `auth_leaked_password_protection` desactivada. La documentación oficial actual de Supabase indica expresamente que la comprobación de contraseñas filtradas mediante HaveIBeenPwned está disponible en Pro y superiores, no en Free:

https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection

La organización de NOIR VAULT está verificada en el plan **Free**. Por tanto, este aviso no se puede corregir desde el plan actual sin un cambio de plan. No intentar activarlo mediante SQL ni cambiar la suscripción para ocultar el aviso. Se conserva el presupuesto de $0. La limitación debe permanecer registrada en el checklist de seguridad previo al lanzamiento; una actualización de plan solo se considerará cuando exista autorización y presupuesto.

La recomendación general de Supabase sigue siendo exigir contraseñas robustas y no reutilizadas. Los ajustes disponibles en el panel de Auth deben revisarse, pero no se modificaron durante esta auditoría.
