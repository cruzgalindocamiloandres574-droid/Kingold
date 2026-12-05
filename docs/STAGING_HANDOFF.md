# NOIR VAULT — comprobación final de staging

Esta guía es para la rama de pruebas, no para Producción.

- Proyecto Supabase: `noir-vault-staging` (`pyytoowwcmedwepwksqp`)
- Alias Vercel de staging: `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app`
- Callback de registro: `/auth/callback`
- Base de datos productiva y alias público: no modificados.

## 1. Permitir la redirección de Auth

En Supabase Dashboard, abre el proyecto `noir-vault-staging` y entra en **Authentication → URL Configuration**.

Configura:

- **Site URL:** `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app`
- **Additional Redirect URLs:** añade exactamente `https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/**`

No sustituyas la URL de Producción por la URL de staging. Estas instrucciones son solo para el proyecto de pruebas. El dominio propio deberá agregarse al proyecto correcto cuando se prepare el lanzamiento definitivo.

## 2. Plantilla de confirmación de correo

En **Authentication → Email Templates → Confirm signup**, conserva un enlace de confirmación que utilice `{{ .ConfirmationURL }}`. No codifiques a mano la URL de Producción ni una ruta antigua.

La aplicación recibe el retorno en `/auth/callback` y presenta la confirmación de forma explícita en `/confirmar-correo`. El enlace debe conservar el destino de redirección que el formulario de registro envía desde el mismo origen.

## 3. Prueba manual desde Android

Después de guardar la configuración anterior:

1. Abre el alias de staging en el mismo navegador del teléfono.
2. Registra una cuenta real del operador con una dirección a la que tengas acceso.
3. Abre el correo de confirmación y sigue el enlace en el mismo navegador.
4. Verifica que vuelve al sitio, termina la confirmación y permite iniciar sesión.
5. Reproduce las seis películas disponibles y comprueba que la ficha muestre crédito, licencia y fuente.
6. Cierra sesión y confirma que `/admin` no permite entrar a un usuario normal.

No se ha creado una cuenta ficticia ni se ha enviado correo de prueba automáticamente.

## 4. Promover al primer administrador

El registro normal siempre crea perfiles con rol `user`. No hay auto-promoción desde el navegador. Solo después de que la cuenta del operador exista y tenga el correo confirmado, abre **SQL Editor** del proyecto `noir-vault-staging` y ejecuta este bloque sustituyendo el texto de ejemplo por el correo exacto de esa cuenta:

```sql
DO $$
DECLARE
  target_email text := lower(btrim('CAMBIAR_POR_EMAIL_DEL_OPERADOR'));
  updated_rows integer;
BEGIN
  IF target_email = '' OR target_email = 'cambiar_por_email_del_operador' THEN
    RAISE EXCEPTION 'Reemplaza el correo del operador antes de ejecutar';
  END IF;

  UPDATE public.profiles AS p
  SET role = 'admin'
  FROM auth.users AS u
  WHERE p.id = u.id
    AND lower(u.email) = target_email
    AND u.email_confirmed_at IS NOT NULL;

  GET DIAGNOSTICS updated_rows = ROW_COUNT;

  IF updated_rows <> 1 THEN
    RAISE EXCEPTION 'Se esperaba exactamente un perfil confirmado; filas actualizadas: %', updated_rows;
  END IF;
END $$;
```

Ejecuta este SQL únicamente en el proyecto de staging. Si genera una excepción, no intentes asignar el rol mediante la interfaz pública.

## 5. Bloqueos antes de un lanzamiento público

- **Catálogo:** actualmente seis cortos de Blender están disponibles bajo licencias CC BY y con sus atribuciones; no constituyen un catálogo Premium de películas comerciales. Hay que revisar los derechos de cada título adicional y contratar contenido Premium legítimo.
- **Términos y privacidad:** hay que completar la identidad legal real del operador, identificación fiscal, domicilio y canal de contacto. No se deben inventar esos datos.
- **Pagos:** Checkout continúa cerrado en staging; Stripe Live no se activa. No agregues claves secretas de Producción a Preview.
- **Reproducción:** el build y las pruebas automatizadas pasan, pero falta una comprobación real de reproducción en Android y del flujo de correo de extremo a extremo.

La publicación debe esperar hasta cerrar esos puntos, revisar el proyecto productivo y acordar una migración controlada.