# Configuración de confirmación de correo — NOIR VAULT

## Motivo

Algunos proveedores de correo abren automáticamente enlaces para comprobar si son seguros. Si el correo usa `{{ .ConfirmationURL }}`, esa visita puede consumir el enlace de un solo uso antes de que la persona lo pulse. Supabase documenta este riesgo y propone una página intermedia con confirmación explícita.

## Flujo que implementa esta rama

1. El correo abre `/auth/confirm` con `token_hash` y `type=email`.
2. El GET no verifica ni consume el token; redirige a `/confirmar-correo`.
3. La pantalla guarda el token solo en memoria y lo retira de la barra de direcciones.
4. Solo cuando la persona pulsa **CONFIRMAR CORREO**, el navegador envía un POST del mismo origen.
5. El servidor verifica el token con un cliente temporal que no persiste una sesión. Después abre el login y muestra el mensaje de confirmación.

## Ajuste necesario en Supabase

Este ajuste se realiza desde el panel del proyecto; no se puede cambiar desde el repositorio.

En **Authentication → URL Configuration**, verifica:

- **Site URL:** `https://noir-vault-psi.vercel.app`.
- **Redirect URLs:** incluir exactamente `https://noir-vault-psi.vercel.app/auth/confirm`.

En **Authentication → Email Templates → Confirm signup**, usa este enlace en lugar de `{{ .ConfirmationURL }}`:

```html
<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">
  Confirmar correo
</a>
```

La aplicación ya envía `emailRedirectTo` con una dirección que termina en `/auth/confirm?next=...`; por eso la plantilla añade parámetros con `&` y no debe añadir otra ruta `/auth/confirm`.

Si se usa `{{ .ConfirmationURL }}` o se modifica el template de forma distinta, el escáner podría consumir el enlace antes de que la pantalla intermedia intervenga.

## Prueba manual después de publicar la corrección

1. Crear una cuenta de prueba con una dirección controlada.
2. Abrir el correo desde Android, sin pulsar todavía el botón de confirmación.
3. Confirmar que aparece la pantalla **Confirma tu correo**.
4. Pulsar **CONFIRMAR CORREO** una sola vez.
5. Verificar el mensaje de confirmación en Login e iniciar sesión con correo y contraseña.
6. Probar el reenvío de confirmación con otra cuenta de prueba.

No desactivar la confirmación de correo para ocultar el problema. No usar cuentas reales de terceros.

## Alcance y límites

- Aplica a los tipos de confirmación `signup`, `invite` y `email` que usen el template descrito.
- Los códigos PKCE continúan intercambiándose en el callback; la recuperación de contraseña mantiene su destino `/restablecer`.
- La configuración real de Site URL, Redirect URLs y el template privado debe confirmarse en el panel de Supabase; no es legible desde las herramientas conectadas.
- Este cambio no actualiza el sitio publicado hasta que se integre y despliegue.
- No requiere contratar SMTP, almacenamiento ni un plan pagado.

## Documentación oficial

- https://supabase.com/docs/guides/auth/auth-email-templates
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs
