# NOIR VAULT — Inventario técnico de datos personales

> AVISO DE VISIBILIDAD: el repositorio de GitHub está configurado como público; este archivo también es visible externamente. No incluir aquí datos personales, contactos privados, credenciales ni secretos.
> 
> Documento operativo de preparación; no es una política de privacidad para usuarios.  
> Verificación realizada sobre el esquema Supabase activo y el código del repositorio el 1 de diciembre de 2026.

## 1. Sistemas y ubicación observada

- **Aplicación web:** Next.js alojada en Vercel. El último despliegue consultado ejecuta funciones en la región `iad1` (noreste de Estados Unidos).
- **Base de datos y autenticación:** Supabase, región `us-west-2` (Estados Unidos).
- **Pagos:** integración Stripe y campos preparados para Mercado Pago. El checkout de NOIR VAULT permanece bloqueado y Stripe está configurado para pruebas; no se deben habilitar cobros reales hasta completar derechos y condiciones de venta.
- **Almacenamiento de archivos de usuarios:** no hay buckets de Supabase Storage creados.
- **Analítica/seguimiento publicitario:** no se hallaron paquetes ni referencias a Google Analytics, Google Tag Manager o Meta Pixel en la inspección del repositorio. Repetir esta comprobación antes de añadir scripts o integraciones.

## 2. Categorías de datos confirmadas en el esquema

| Tabla / sistema | Datos observados | Finalidad funcional actual |
| --- | --- | --- |
| Supabase Auth (`auth.users`) | Correo de acceso, UUID de usuario, confirmación/estado de cuenta y credenciales administradas por Auth | Registro, confirmación, inicio de sesión, recuperación y sesiones |
| `profiles` | UUID, nombre visible (`display_name`), rol, fecha de creación | Perfil y autorización de funciones de administración |
| `user_library` | UUID de usuario, UUID del título guardado, fecha de creación | Lista personal/favoritos |
| `watch_progress` | UUID de usuario, UUID del título, segundos vistos/escuchados, índice de pista y fecha de actualización | Retomar reproducción |
| `subscriptions` | UUID de usuario, proveedor de pago, IDs de cliente/suscripción/preaprobación/pagador/referencia, estado, vencimiento del periodo y marcas de cancelación | Conciliar estado de membresía y cancelaciones |
| `checkout_attempts` | UUID de usuario, identificador de intento, fecha de creación y caducidad | Evitar sesiones de pago duplicadas |
| Cookies de sesión | Tokens/cookies de autenticación de Supabase SSR | Mantener la sesión iniciada |
| Registros de infraestructura | Registros operativos de Vercel y Supabase; los campos y periodos exactos dependen de la configuración de cada proveedor | Diagnóstico, disponibilidad y seguridad |

### Datos que no se encontraron en las tablas públicas revisadas

No se observaron columnas destinadas a almacenar número de tarjeta, CVV, cuenta bancaria, teléfono, dirección física, fecha de nacimiento, documento de identidad, datos biométricos ni categorías especiales de datos personales. Esto no sustituye una revisión de los datos que puedan conservar Supabase Auth, Vercel o los proveedores de pago.

Los datos de catálogo (`movies`) describen títulos y fuentes audiovisuales, no perfiles de usuarios; no se usan como una base de datos de clientes.

## 3. Operaciones y destinatarios observados en el código

- Supabase Auth recibe solicitudes de registro, confirmación, inicio de sesión y recuperación.
- La aplicación guarda el correo del usuario en Supabase Auth. Las páginas de cuenta y biblioteca muestran ese correo al propio usuario.
- El código de Checkout, cuando se habilite tras verificar los derechos, enviaría a Stripe el correo del cliente cuando no exista un ID de cliente previo y asociaría el UUID interno en los metadatos de la sesión/suscripción. Los identificadores de pago se guardarían en `subscriptions`.
- Las rutas de catálogo consultan la base de datos con la sesión del visitante y aplican RLS; las respuestas del catálogo se marcan como privadas y sin caché compartida.
- Los importadores de catálogo consultan Wikidata, Wikimedia Commons y LibriVox desde el servidor. Las fichas importadas son registros de catálogo; no está previsto enviar a esos proveedores el perfil, favoritos o progreso del usuario.
- Los visitantes pueden abrir enlaces oficiales externos de proveedores de contenido. Antes de habilitar reproducción de terceros, revisar qué información reciben esos proveedores al abrirse sus enlaces o reproductores.

## 4. Controles técnicos observados

- RLS está habilitado en las tablas expuestas del esquema `public`.
- Los usuarios autenticados solo tienen permiso SQL de actualización sobre `profiles.display_name`; no pueden modificar la columna `role`.
- Las políticas de `user_library` y `watch_progress` limitan las filas a su propietario.
- Los registros de suscripciones y los intentos de checkout están acotados por usuario; las escrituras privilegiadas de suscripción se realizan en el servidor/webhook.
- El cierre de sesión elimina la sesión del dispositivo mediante Supabase Auth; no equivale a borrar la cuenta ni a eliminar datos.
- Supabase Security Advisor mantiene una advertencia por protección de contraseñas filtradas desactivada. Su activación y disponibilidad deben revisarse en el plan actual antes de prometer esa protección.

## 5. Derechos, supresión y conservación: brechas que siguen abiertas

- No se localizó una ruta o acción de autoservicio para eliminar la cuenta Supabase Auth ni para solicitar la supresión coordinada de perfil, biblioteca, progreso y datos asociados a pagos.
- No se localizó un formulario o centro de privacidad que permita radicar consultas/reclamos, registrar su recepción y hacer seguimiento.
- La aplicación permite quitar favoritos, pero no presenta una herramienta de usuario para borrar todo el progreso ni todos los datos relacionados con su cuenta.
- No se encontró una política de retención documentada por categoría, ni reglas publicadas de anonimización/supresión al cerrar una cuenta.
- Se debe definir cómo preservar lo que legalmente deba conservarse (por ejemplo, registros contractuales/contables si empiezan las ventas) y suprimir o anonimizar lo demás.
- Se debe establecer con Supabase y Vercel quién actúa como responsable/encargado, las condiciones contractuales, transferencias/transmisiones internacionales, subencargados, seguridad, notificación de incidentes y periodos de retención.
- Antes de habilitar una herramienta de borrado de cuenta, diseñar la secuencia de baja de acceso, revocación de sesiones, cancelación/estado de suscripciones, conservación exigida y eliminación/anonimización segura; no borrar registros de facturación que deban conservarse.

## 6. Trabajo previo a publicar una política

1. Confirmar quién será el responsable legal (persona natural o sociedad), su NIT cuando aplique, domicilio, dirección de notificaciones y canales de privacidad/servicio al cliente.
2. Confirmar con proveedores sus funciones de responsable/encargado y sus ubicaciones/subencargados; revisar la transferencia o transmisión internacional desde Colombia.
3. Decidir finalidades, bases/autorizaciones, retención, procedimiento de consultas/reclamos, eliminación y revocatoria.
4. Añadir al producto un mecanismo real para atender los derechos de titulares y documentar su trámite; probarlo antes de describirlo como disponible.
5. Redactar y publicar una política y aviso de privacidad claros, consistentes con el código activo y revisados jurídicamente en Colombia.
6. Si se activa comercio electrónico, mostrar además identificación del proveedor, términos, precio total, renovación/cancelación, retracto y enlace visible a la SIC.

## 7. Fuentes legales y técnicas para revisión

- Ley 1581 de 2012: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981
- Decreto 1074 de 2015, artículo 2.2.2.25.3.1: https://www.suin-juriscol.gov.co/viewDocument.asp?id=30019935
- Ley 1480 de 2011: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=44306
- Ley 2439 de 2024: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=257116
- Supabase Auth / Next.js SSR: https://supabase.com/docs/guides/auth/server-side/nextjs
- Supabase verifyOtp / token_hash: https://supabase.com/docs/reference/javascript/auth-verifyotp

**Límite de esta revisión:** el esquema SQL y el código muestran lo que la aplicación está diseñada para almacenar/procesar. No verifican por sí solos los valores de configuración, contratos de tratamiento, datos de logs retenidos por los proveedores ni cada solicitud real. Esos puntos requieren revisión de los paneles y contratos de los proveedores y aprobación jurídica.
