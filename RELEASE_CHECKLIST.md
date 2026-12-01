# NOIR VAULT — Lista de liberación

**Estado al 1 de diciembre de 2026:** candidato técnico en rama; no autorizado para lanzamiento comercial ni para cobrar.

## Estado comprobado

| Área | Estado |
|---|---|
| Rama de trabajo | `feat/mercadopago-test-subscriptions` |
| Commit revisado | `831adc1ed7f307fb47e16d14f038c3543cb1083e` |
| CI #663 | **SUCCESS** en el head `831adc1`: build, TypeScript, ESLint, pruebas de facturación/configuración/auth/reproductor y PostgreSQL 17/RLS; incluye trigger de períodos vencidos, expiración del lock, política IPv6 y ledger privado de intentos. Se añadieron seis pruebas para selección de fuente primaria/respaldo, pistas alternativas y audio independiente |
| PR #35 | Abierto, mergeable y sin fusionar; todas las conversaciones de revisión inline aparecen resueltas. No autorizar merge hasta completar E2E aislado y aprobación explícita |
| Producción Vercel | READY en `main`, commit `53e469ff8cf6cd3cd5e5adc4f01b13b44d25bbd1` |
| Errores runtime Production | Ninguno en las últimas 24 horas; última consulta del 1 de diciembre de 2026 |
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
- [ ] **Clave Stripe:** el código espera `STRIPE_SECRET_KEY`, pero la lista de variables de Vercel solo muestra una variable sensible llamada `stripe_secret_client` y no permite verificar su contenido sin revelar el secreto. No se renombró ni reutilizó a ciegas. Confirmar en Vercel que el valor sea una clave `sk_test_` y crear/renombrar de forma segura la variable con el nombre esperado; mantener Live desactivado.
- [ ] **E2E:** ejecutar altas/confirmación/login, reproducción por cada tipo de medio (incluidos títulos con vídeo de respaldo y varias pistas de audio), checkout de prueba, webhook, acceso Premium, renovación, cancelación, reintento y reconciliación con la base aislada.
- [ ] **Creación ambigua de preaprobación:** si Mercado Pago acepta el POST pero la respuesta se pierde antes de guardar el ID y antes de llegar el webhook, NOIR bloquea un segundo cobro y devuelve reconciliación pendiente. La búsqueda oficial `/preapproval/search` documenta `q`, `payer_id`, `payer_email` y `preapproval_plan_id`, pero no un filtro exacto dedicado para `external_reference`; no usar búsqueda libre ni el historial compartido del pagador como prueba de identidad. Resolver este escenario en E2E con webhook real y procedimiento manual seguro si el ID sigue ausente. Debe comprobarse tanto el caso exitoso como fallos y entregas duplicadas. Incluir un pago de validación de tarjeta `operation_type=card_validation` con monto cero (debe reconocerse sin conceder Premium) y una cuota rechazada que se cobra tras reintentos; comparar el débito reprogramado con la siguiente factura no pagada recuperada por `authorized_payments/search?preapproval_id=...`.
- [x] **Intención durable de Mercado Pago (rama, no Production):** se añadió `mercadopago_checkout_attempts`, con `user_id + attempt_id`, referencia canónica y `preapproval_id`; se reserva antes de crear la preaprobación y se enlaza el ID inmediatamente después. En los reintentos se consulta solo el ledger de la cuenta autenticada y el GET exacto del proveedor; las cancelaciones confirmadas liberan únicamente el lock de ese intento. CI #655–#659 prueba migración, permisos privados y compilación. La interrupción antes de que proveedor responda y antes de recibir webhook sigue siendo un caso que debe probarse E2E aislado.
- [ ] **Cancelación y reconciliación:** comprobar que si la cancelación remota tiene éxito y la escritura local falla, un reintento/webhook sincroniza estado y libera la reserva sin perder periodos ya pagados.
- [ ] **Derechos:** verificar individualmente el titular, licencia/permiso comercial, territorio, duración y componentes de terceros (música, audio, subtítulos, doblaje, restauración y clips). No basta con marcar una casilla administrativa.
- [ ] **Inventario Premium:** añadir títulos reproducibles y con derechos comerciales verificados. La membresía permanece cerrada mientras el readiness count sea cero.
- [ ] **Alojamiento:** no usar Vercel Hobby para una operación comercial. Netlify Free declara que admite proyectos comerciales, pero su límite es 300 créditos/mes con tope duro y el sitio puede pausarse al agotarlos; no ofrece SLA. Free no incluye Secrets Controller; Personal (US$9/mes) añade protección de claves/secretos en el panel. No colocar secretos de Stripe/Mercado Pago en Netlify Free hasta validar una alternativa segura y sin costo. Su adapter Next.js y las funciones deben probarse en un sitio aislado antes de cambiar DNS.
- [ ] **Migraciones:** aplicar primero todas las migraciones pendientes en staging aislado y ejecutar pruebas de RLS/readiness. La producción aún no contiene las nuevas migraciones de elegibilidad Premium/readiness de esta rama; no aplicar ninguna a producción hasta tener backup, validación, ventana y aprobación.

## Correcciones técnicas de revisión — CI #663

Las observaciones inline del PR #35 están resueltas a la última revisión consultada. Las correcciones siguientes están en esta rama y pasaron CI #663; no están aplicadas en Production:

- [x] **Tiempo de escritura de facturas:** migración `20261201153000_reject_elapsed_mercadopago_paid_periods.sql` añade un trigger `BEFORE INSERT/UPDATE` con `clock_timestamp()` para impedir que una suscripción Mercado Pago `active` guarde un período ya vencido. La prueba PostgreSQL valida inserción futura, rechazo de UPDATE e INSERT vencidos y que Stripe no queda afectado.
- [x] **Historial del payer de prueba:** se eliminó el barrido global de preaprobaciones por correo del pagador. El ledger duradero por cuenta evita que el historial ajeno bloquee a otros usuarios; la creación se reserva antes de llamar al proveedor y el ID se enlaza al recibir respuesta. La migración revoca lectura/escritura a anon y authenticated, y CI valida el acceso de service_role y la denegación a authenticated.
- [x] **Reintentos y período pagado:** el webhook consulta las facturas programadas por `preapproval_id`, usa la siguiente factura no pagada como límite y falla cerrado si el historial está incompleto o ambiguo. La función pura tiene pruebas para débito reprogramado, otras preaprobaciones, duplicados/ambigüedad y ausencia de próxima factura. **La comparación E2E con un reintento real sigue pendiente.**
- [x] **Evidencia IPv6 para títulos gratuitos:** migración aditiva `20261201190000_preserve_ipv6_free_rights_evidence.sql` restablece evidencia HTTPS IPv6 literal para títulos gratuitos, sin relajar la regla DNS-only de Premium. PostgreSQL aislado valida lectores anónimos y autenticados.
- [x] **Locks de checkout:** la renovación por intento ahora es UPDATE-only y solo renueva un lock aún vigente del mismo intento; CI valida expiración, liberación, sustitución y aislamiento entre usuarios.
- [x] **Reproductor y progreso:** `saveProgress` ya no interpreta pistas de audio como capítulos cuando existe vídeo de respaldo; la URL de vídeo alternativa basada en pista solo se selecciona si hay fuente de vídeo primaria o de respaldo. Se extrajeron helpers puros `lib/player-source.ts` y se añadieron seis pruebas unitarias ejecutadas por CI #663. La reproducción real por proveedor sigue siendo gate E2E.

## Matriz de pruebas E2E

| Flujo | Criterio de aprobación |
|---|---|
| Registro y confirmación | El GET no consume el token; el botón ejecuta POST same-origin; correo confirmado y login normal funcionan |
| Redirecciones | Solo destinos internos normalizados; nunca redirigir a otro host |
| Catálogo | Cada ficha publicada muestra fuente y tipo correctos; ningún campo vacío enmascara un embed válido |
| Reproducción | Validar inicio, continuidad y final de cada proveedor/formato; fallback solo cuando la fuente primaria falla |
| Derechos | Evidencia verificable y guardada para cada título que se publica |
| Stripe test | Solo credenciales test, base aislada, webhook firmado, importe/moneda correctos, no duplicación |
| Mercado Pago test | Cuenta seller con etiqueta `test_user`, payer de prueba, ledger privado por cuenta, referencia/preaprobación vinculadas, reintentos acotados por la siguiente factura no pagada |
| Acceso Premium | Se concede solo tras factura aprobada y período pagado persistido, acotado por la próxima factura no pagada |
| Cancelación | No renueva; conserva el periodo pagado; se recupera de interrupción y libera la reserva |
| Seguridad | Production bloquea checkout y webhooks de test; Preview sin base aislada falla cerrado |

## Secuencia de liberación

1. Mantener PR #35 separado; todas las conversaciones inline actuales están resueltas. Repetir revisión automática sobre el head actual si aparecen nuevos cambios.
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
