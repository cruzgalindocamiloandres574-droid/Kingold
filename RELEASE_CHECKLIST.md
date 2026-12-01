# NOIR VAULT — Lista de liberación

**Estado al 1 de diciembre de 2026:** candidato técnico en rama; no autorizado para lanzamiento comercial ni para cobrar.

## Estado comprobado

| Área | Estado |
|---|---|
| Rama de trabajo | `feat/mercadopago-test-subscriptions` |
| Commit revisado | `9b007408b4f71867c1ed4166aa4076db5683393c` |
| CI #582 | Correcta: build, TypeScript, ESLint, pruebas de proveedores, redirecciones y PostgreSQL 17/RLS |
| PR #35 | Abierto, mergeable, sin fusionar |
| Producción Vercel | READY en `main`, commit `53e469ff8cf6cd3cd5e5adc4f01b13b44d25bbd1` |
| Errores runtime Production | Ninguno en las últimas 24 horas en la última revisión |
| Suscripciones Production | Ninguna fila registrada |
| Catálogo | 385 fichas; 254 publicadas como disponibles con algún campo de medio |
| Premium comercialmente elegible | 0 fichas publicadas |
| Supabase | Un único proyecto, plan Free; no hay proyecto aislado de pruebas |
| Dominio | Solo está conectado `noir-vault-psi.vercel.app`; no hay dominio personalizado adjunto |
| Netlify | No se ha creado ni probado un sitio |
| Pagos Live | Desactivados |

Los 176 registros que contienen bandera y campos de evidencia de derechos completos son metadatos declarados en la base; **no equivalen a una auditoría jurídica independiente**. Cada obra y sus componentes deben comprobarse antes de ofrecerla como licenciada o comercialmente reproducible.

## Bloqueadores antes de publicar comercialmente

- [ ] **Dominio:** conectar el dominio propio y verificar HTTPS, redirecciones canónicas y DNS.
- [ ] **Supabase Auth:** en Authentication → Email Templates → Confirm signup, guardar este enlace para el template personalizado:

  ```html
  <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirmar correo</a>
  ```

  El registro redirige a `/auth/confirm?next=...`; el GET muestra `/confirmar-correo` y no consume el token. La verificación ocurre solo cuando la persona pulsa el botón. Después debe iniciar sesión con correo y contraseña. Mantener el Site URL y las Redirect URLs del dominio final al día.

- [ ] **Base aislada:** crear/obtener un proyecto Supabase de pruebas separado de Production, solo si el costo confirmado es $0 o el usuario autoriza expresamente un costo. No reutilizar Production en Preview.
- [ ] **Variables Preview:** configurar URL y publishable key de la base aislada, clave server-only/service role de esa misma base, y credenciales de prueba de Stripe y Mercado Pago. No colocar estos secretos en variables públicas, repositorio o Production. Hoy Vercel Preview hereda URL/clave pública de Supabase Production y no tiene overrides branch-scoped; por eso los previews de ramas siguen bloqueados.
- [ ] **E2E:** ejecutar altas/confirmación/login, reproducción por cada tipo de medio, checkout de prueba, webhook, acceso Premium, renovación, cancelación, reintento y reconciliación con la base aislada. Debe comprobarse tanto el caso exitoso como fallos y entregas duplicadas.
- [ ] **Intención durable de Mercado Pago:** completar antes de abrir pagos la persistencia/reconciliación de la intención de creación a través de respuestas ambiguas. La clave de idempotencia actual usa la reserva y esta puede caducar; el riesgo está limitado por las guardas de prueba, pero no se considera cerrado para producción.
- [ ] **Cancelación y reconciliación:** comprobar que si la cancelación remota tiene éxito y la escritura local falla, un reintento/webhook sincroniza estado y libera la reserva sin perder periodos ya pagados.
- [ ] **Derechos:** verificar individualmente el titular, licencia/permiso comercial, territorio, duración y componentes de terceros (música, audio, subtítulos, doblaje, restauración y clips). No basta con marcar una casilla administrativa.
- [ ] **Inventario Premium:** añadir títulos reproducibles y con derechos comerciales verificados. La membresía permanece cerrada mientras el readiness count sea cero.
- [ ] **Alojamiento:** no usar Vercel Hobby para una operación comercial. Netlify Free declara que admite proyectos comerciales, pero su límite es 300 créditos/mes con tope duro y el sitio puede pausarse al agotarlos; no ofrece SLA. Free no incluye Secrets Controller; Personal (US$9/mes) añade protección de claves/secretos en el panel. No colocar secretos de Stripe/Mercado Pago en Netlify Free hasta validar una alternativa segura y sin costo. Su adapter Next.js y las funciones deben probarse en un sitio aislado antes de cambiar DNS.
- [ ] **Migraciones:** aplicar primero todas las migraciones pendientes en staging aislado y ejecutar pruebas de RLS/readiness. La producción aún no contiene las nuevas migraciones de elegibilidad Premium/readiness de esta rama; no aplicar ninguna a producción hasta tener backup, validación, ventana y aprobación.

## Matriz de pruebas E2E

| Flujo | Criterio de aprobación |
|---|---|
| Registro y confirmación | El GET no consume el token; el botón ejecuta POST same-origin; correo confirmado y login normal funcionan |
| Redirecciones | Solo destinos internos normalizados; nunca redirigir a otro host |
| Catálogo | Cada ficha publicada muestra fuente y tipo correctos; ningún campo vacío enmascara un embed válido |
| Reproducción | Validar inicio, continuidad y final de cada proveedor/formato; fallback solo cuando la fuente primaria falla |
| Derechos | Evidencia verificable y guardada para cada título que se publica |
| Stripe test | Solo credenciales test, base aislada, webhook firmado, importe/moneda correctos, no duplicación |
| Mercado Pago test | Cuenta seller con etiqueta `test_user`, payer de prueba, referencia y preaprobación vinculadas a la cuenta |
| Acceso Premium | Se concede solo tras factura aprobada y periodo pagado persistido |
| Cancelación | No renueva; conserva el periodo pagado; se recupera de interrupción y libera la reserva |
| Seguridad | Production bloquea checkout y webhooks de test; Preview sin base aislada falla cerrado |

## Secuencia de liberación

1. Mantener PR #35 separado y revisar CodeRabbit sobre el head actual.
2. Terminar la base aislada de pruebas y la matriz E2E. No apuntar Preview a Production.
3. Completar la auditoría de derechos y preparar inventario Premium elegible.
4. Elegir hosting comercialmente permitido y validar build, rutas API, funciones programadas, secretos y dominio.
5. Revisar y aprobar el plan de migraciones; hacer backup y aplicar en la ventana autorizada.
6. Fusionar cambios aprobados; hacer un despliegue controlado y verificar login, catálogo, reproductor, errores runtime y webhooks.
7. Habilitar checkout únicamente después de verificar contenido, precios, impuestos, términos, privacidad y soporte.
8. Mantener pagos Live desactivados hasta la autorización expresa del titular.

## Reversión

- Volver al último deployment Production READY de `main` si el build o las rutas críticas fallan.
- No revertir/editar migraciones ya aplicadas de forma improvisada; preparar migración correctiva y conservar backup.
- Desactivar flags de checkout y dejar Stripe/Mercado Pago en modo no disponible antes de corregir webhooks o datos.
- No borrar filas de suscripciones ni reservas manualmente; reconciliar por propietario, proveedor y referencia exacta.
- Registrar hora, deployment, commit, migraciones y resultado de cada intervención.

## Restricción de costo

No activar upgrades, recargas automáticas, servicios de pago, almacenamiento adicional ni proyectos/branches facturables sin confirmación expresa. El objetivo de este checklist es mantener el estado en $0 hasta que exista presupuesto.
