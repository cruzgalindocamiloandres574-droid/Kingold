# Primer administrador de NOIR VAULT — Staging

Este procedimiento es exclusivamente para el proyecto de pruebas de NOIR VAULT.

- Proyecto Supabase Staging: `pyytoowwcmedwepwksqp`
- URL estable de Preview: `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app`
- Nunca lo ejecutes contra Supabase Production.
- No compartas contraseñas, claves API ni tokens en GitHub, ChatGPT o mensajes.

## 1. Crear la primera cuenta desde el dashboard

1. Abre Supabase Dashboard y selecciona el proyecto Staging `noir-vault-staging` (ref. `pyytoowwcmedwepwksqp`).
2. Entra en **Authentication → Users → Add user**.
3. En **Add user**, elige **Create new user** (no **Send invitation**). Esta última opción envía un correo y depende del SMTP.
4. Usa el correo que controla el propietario del proyecto y establece una contraseña fuerte y única, cumpliendo la política de contraseñas que muestra Supabase.
5. Marca **Auto confirm user?** para esta cuenta inicial del propietario. Esto evita depender del SMTP integrado limitado; no desactives globalmente las confirmaciones de correo para el resto de usuarios.
6. Guarda el UUID del usuario que muestra Supabase. No copies la contraseña a ningún documento.

La base tiene el trigger `on_auth_user_created` que crea automáticamente `public.profiles`. El rol predeterminado es `user`; crear la cuenta no concede privilegios de administrador.

## 2. Promover solo esa cuenta a administradora

Abre **SQL Editor** del mismo proyecto Staging. Sustituye el correo del ejemplo por el correo exacto que acabas de crear y ejecuta:

```sql
update public.profiles as p
set role = 'admin'
from auth.users as u
where p.id = u.id
  and lower(u.email) = lower('TU_CORREO_DE_PROPIETARIO')
returning p.id, p.role;
```

El resultado esperado debe ser exactamente una fila con `role = admin`. Si devuelve cero o más de una fila, detente y revisa el usuario; no modifiques otras cuentas.

Verificación posterior:

```sql
select u.id, u.email, p.role
from auth.users as u
join public.profiles as p on p.id = u.id
where lower(u.email) = lower('TU_CORREO_DE_PROPIETARIO');
```

Debe devolver una sola fila para la cuenta del propietario con rol `admin`.

## 3. Configurar las URL de Auth de Staging

En **Authentication → URL Configuration** del proyecto Staging:

- **Site URL:** `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app`
- **Redirect URLs:** añade `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/**`

Estas direcciones son para la rama Preview. No sustituyas la configuración de Production por ellas.

## 4. Probar el panel

1. Abre la URL estable de Staging y entra con el correo y contraseña creados.
2. Abre `/admin`. El panel debe mostrar el catálogo y el control de sincronización.
3. Ejecuta primero una sola importación de Wikidata. Comprueba el número de fichas añadidas y que todas queden pendientes cuando no exista reproducción y revisión de derechos.
4. LibriVox solo añade fichas/enlaces externos; no habilita reproducción directa ni constituye aprobación de derechos para Colombia.
5. No ejecutes varios lotes simultáneamente. Revisa el resultado de cada lote antes de continuar.

## 5. Límites y protección

- La sincronización manual de Staging usa el JWT del administrador y queda sujeta a RLS.
- Las tareas programadas siguen requiriendo un `CRON_SECRET` y una clave privada propias de Staging. No reutilices secretos de Production.
- No conviertas títulos pendientes en disponibles ni Premium por el mero hecho de que se hayan importado como metadatos.
- Mantén Stripe Checkout bloqueado hasta una revisión separada de derechos y pagos.
- El propietario debe conservar el control exclusivo del correo y credenciales de esa primera cuenta.
