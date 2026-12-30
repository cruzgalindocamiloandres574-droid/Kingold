# NOIR VAULT — Lista operativa de requisitos legales para Colombia

> AVISO DE VISIBILIDAD: el repositorio de GitHub está configurado como público; este archivo también es visible externamente. No incluir aquí datos personales, contactos privados, credenciales ni secretos.
> 
> Estado: **pendiente de completar antes de habilitar ventas o suscripciones reales**.  
> Este documento es una lista operativa de preparación, no una política pública ni asesoría jurídica. No publicar versiones con campos pendientes.

## Lo que se verificó en el producto

- NOIR VAULT permite registro e inicio de sesión con correo y contraseña mediante Supabase Auth.
- El proyecto guarda perfiles, biblioteca del usuario, progreso de reproducción y registros de suscripción.
- La instancia Supabase de **Staging** (`noir-vault-staging`) está alojada en `sa-east-1` (São Paulo, Brasil), verificado el 30 de diciembre de 2026. Este dato no confirma la región de una base productiva: antes del lanzamiento habrá que verificar por separado el proyecto y la región que realmente atenderán a los usuarios.
- El sitio muestra una cifra de COP 20.000/mes como precio proyectado; no debe presentarse como oferta vinculante hasta aprobar condiciones, impuestos, renovación, cancelación y prestación.
- Stripe permanece en modo de prueba y el checkout está cerrado mientras no haya contenido Premium con derechos comerciales verificados.
- El árbol de rutas actual sí incluye páginas provisionales de privacidad, términos, aviso legal y contacto. Están marcadas `noindex, nofollow` y explican expresamente que no son políticas ni condiciones definitivas. No existe una página independiente de retracto y las condiciones legales/comerciales completas siguen pendientes; no deben considerarse listas para contratar.

## Datos reales que debe aportar el responsable antes de publicar

No completar por inferencia ni usar datos personales ficticios.

- [ ] Nombre legal completo o razón social del responsable que ofrece NOIR VAULT.
- [ ] NIT, cuando corresponda.
- [ ] Tipo de responsable: persona natural comerciante o persona jurídica; país de establecimiento.
- [ ] Domicilio y dirección para notificaciones judiciales.
- [ ] Teléfono de contacto y correo electrónico de servicio al cliente.
- [ ] Correo/canal para consultas, reclamos y solicitudes de protección de datos.
- [ ] Persona o área responsable de atender consultas y reclamos de datos personales.
- [ ] Fecha efectiva y versión de cada política.
- [ ] Confirmación de si se tratarán datos de menores; definir una política de edad y controles adecuados antes de permitirlo.

## Política de tratamiento de datos personales

Preparar y publicar una política en lenguaje claro, junto con un mecanismo para obtener y conservar prueba de autorización cuando corresponda. Debe cubrir como mínimo:

- Identidad, domicilio, dirección, correo y teléfono del responsable.
- Categorías de datos: cuenta/correo, perfil, biblioteca, progreso de reproducción, datos técnicos y registros de facturación que efectivamente se almacenen.
- Finalidades específicas y base/autorización para cada tratamiento; separar mensajes comerciales opcionales de los necesarios para prestar la cuenta.
- Derechos de los titulares y canales/procedimiento para conocer, actualizar, rectificar, suprimir y revocar la autorización cuando proceda.
- Persona/área que tramita consultas y reclamos, plazos y procedimiento de atención.
- Encargados y proveedores: Supabase, Vercel, proveedor de pagos elegido y cualquier servicio efectivamente utilizado; describir qué datos reciben y para qué.
- Ubicación/transferencias o transmisiones internacionales, contratos con encargados y salvaguardas aplicables. Verificar la región de cada entorno que trate datos reales; la instancia de Staging está en Brasil (`sa-east-1`), pero la ubicación de cualquier instancia productiva debe comprobarse por separado.
- Plazos de conservación, supresión, anonimización, seguridad y tratamiento de incidentes.
- Fecha de entrada en vigor y vigencia de las bases de datos.

No incluir en la política datos que el producto no recopile. Revisar cualquier analítica, cookies, píxeles o servicios adicionales antes de incorporarlos.

## Información al consumidor y comercio electrónico

Antes de vender en línea, publicar de forma visible y accesible:

- Identidad completa del proveedor visible en el medio de comercio electrónico: nombre o razón social, NIT cuando corresponda, dirección de notificación judicial, teléfono, correo electrónico y demás datos de contacto.
- Descripción real del servicio: secciones incluidas, disponibilidad, dispositivos compatibles, idiomas, restricciones geográficas y limitaciones de reproducción.
- Precio total en COP, impuestos/cargos incluidos, periodicidad de cobro, renovación automática si existe, duración mínima si aplica y condiciones de cambio de precio.
- Medios de pago efectivamente disponibles.
- Momento en que comienza el acceso y qué ocurre ante una interrupción o indisponibilidad del contenido.
- Términos generales del contrato, accesibles antes y después de la contratación.
- Derecho de retracto: explicar el régimen aplicable y su procedimiento conforme a la Ley 1480 y sus excepciones. No presumir que toda suscripción o contenido digital queda excluido. Cuando el retracto proceda en comercio electrónico, aplicar el plazo legal de devolución previsto por la Ley 2439 de 2024: máximo quince (15) días calendario desde el ejercicio del derecho, una vez el consumidor haya cumplido las obligaciones que le correspondan.
- Cancelación de la renovación, efectos de la cancelación, reembolsos y reclamaciones, redactados de forma coherente con la ley y con la operación real.
- Resumen verificable de la compra antes de confirmar el pago; aceptación expresa de las condiciones y constancia/acuse posterior al consumidor.
- Canal para peticiones, quejas y reclamos.
- Incorporar un enlace visible y fácilmente identificable que dirija al consumidor a la autoridad colombiana de protección al consumidor (SIC), conforme al parágrafo del artículo 50 de la Ley 1480 de 2011, modificado por la Ley 2439 de 2024. No basta con esconderlo en una política de privacidad: debe ser visible en el medio de comercio electrónico.

## Contratación de contenido audiovisual

- [ ] Mantener un expediente verificable por cada título que se pretenda monetizar: titular/licenciante, territorio, plazo, modalidades (streaming, VOD, publicidad/suscripción), sublicencias, restricciones y fecha de vencimiento.
- [ ] Revisar derechos separados de obra audiovisual, música, grabaciones, intérpretes, doblaje, subtítulos, traducciones, carteles y materiales promocionales.
- [ ] Verificar expresamente que la licencia permite uso comercial en Colombia y el modelo de suscripción previsto.
- [ ] No activar Premium solo porque una URL funcione, un contenido sea gratuito, esté en YouTube/Archive.org/LibriVox o tenga una licencia abierta para otro componente.
- [ ] Retirar o bloquear contenido cuando expire o se cuestione la autorización.

## Bloqueos de salida a producción comercial

0. **Alojamiento compatible con uso comercial:** el proyecto está alojado actualmente en Vercel Hobby. Las condiciones oficiales de Hobby lo destinan a proyectos personales/no comerciales. No iniciar suscripciones, publicidad ni explotación comercial en ese plan. Antes de cobrar, migrar a un proveedor/plan cuyas condiciones permitan expresamente el uso comercial. Fuente: https://vercel.com/docs/plans/hobby
1. No activar Stripe Live ni Mercado Pago real hasta que haya al menos una biblioteca Premium con derechos comerciales demostrados y aprobados, términos claros y precio final aprobado.
2. No anunciar un precio proyectado como tarifa vigente.
3. No habilitar registro/marketing público a menores sin definir y revisar el régimen correspondiente.
4. No considerar cumplida la privacidad mientras falten los datos reales del responsable, la política y las pruebas de autorización.
5. No declarar la plataforma lista para ventas hasta completar la información de proveedor, contrato, retracto/cancelación y flujo de compra.

## Fuentes oficiales de referencia (consultadas el 1 de diciembre de 2026)

- Ley 1581 de 2012, protección de datos personales, Gestor Normativo de Función Pública: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981
- Decreto 1074 de 2015, artículo 2.2.2.25.3.1 sobre el contenido mínimo de las políticas de tratamiento (compilación del Decreto 1377 de 2013): https://www.suin-juriscol.gov.co/viewDocument.asp?id=30019935
- Ley 1480 de 2011, Estatuto del Consumidor, texto vigente en Gestor Normativo: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=44306
- Ley 2439 de 2024, modificación de obligaciones de comercio electrónico del artículo 50 de la Ley 1480: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=257116
- Circular Externa SIC No. 02 del 10 de octubre de 2023, instrucciones sobre cumplimiento de la Ley 1480 y el Decreto 1074: https://sedeelectronica.sic.gov.co/transparencia/normativa/circular-externa-no-02-del-10-de-octubre-de-2023
- Concepto SIC 25-310342 (publicado el 27 de agosto de 2025), aclara la obligación del enlace visible a la autoridad de protección al consumidor en plataformas de comercio electrónico: https://sedeelectronica.sic.gov.co/publicaciones/boletin-juridico/concepto/titulo-obligacion-de-incluir-enlace-la-superindustria-en-plataformas-de-comercio-electronico

**Siguiente paso jurídico:** un abogado en Colombia debe revisar las políticas y los contratos terminados, especialmente la aplicación del retracto/excepciones a una suscripción audiovisual digital y las transferencias internacionales. Este checklist no sustituye esa revisión.
