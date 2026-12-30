# NOIR VAULT — Auditoría de Staging
**Fecha:** 30 de diciembre de 2026  
**Alcance:** rama `staging/noir-vault` y proyecto Supabase `noir-vault-staging`. Producción no fue modificada.

## Estado de despliegue y CI

- Último commit funcional desplegado y revisado en Staging: `4d18caeaf9a58ddd35e59d4f1046b77db141df0d` (`Expose language metadata on Spanish subtitle responses`).
- Después de esa versión se añadieron dos commits solo de documentación a la rama: `a3399b7e4b3a0e4968415dbe4d629fe6b44b6969` (corrige región Staging en el checklist legal) y `40ed3d2b324854f0d36a112d83c306756a74050d` (esta auditoría). No cambian código de la aplicación.
- Deployment Vercel de Staging: `dpl_4kAQjyqySuq2fm9s8c49R9cagvKY`, estado `READY`, target `staging`.
- GitHub Actions CI #1688, run `52843975058`: permanece `pending`; el job `validate` está `queued` y no tiene pasos ejecutados. No se declara CI aprobada.
- El proyecto Vercel pertenece a un equipo con plan `hobby`. La versión vigente de los términos limita Hobby a uso personal o no comercial. No iniciar ventas, suscripciones comerciales ni publicidad en ese plan.

## Supabase Staging

- Proyecto `noir-vault-staging`, ID `pyytoowwcmedwepwksqp`.
- Estado consultado: `ACTIVE_HEALTHY`.
- Región consultada el 30 de diciembre de 2026: `sa-east-1` (São Paulo, Brasil). No inferir que Producción use esa misma región.
- No se ejecutaron migraciones ni cambios en datos durante esta auditoría.

## Catálogo publicado y disponible

Consulta de solo lectura sobre `public.movies`:

- 73 fichas: 43 manga y 30 audiovisuales.
- Las 73 tienen `rights_review_status` marcado `verified_*` y `commercial_reuse_permitted=true` en sus metadatos. Esto documenta el estado interno de revisión; no sustituye la inspección de licencias concretas, territorios, derechos de música/interpretación/doblaje ni asesoría legal. Premium comercial habilitado: 0.
- 71 fichas tienen póster. Dos mangas continúan sin imagen de portada: `La Puerta Plegable (Un Susto)` y `La Rana — Trilogía Completa`. No se añadieron imágenes genéricas ni arte de terceros.
- Los 30 audiovisuales tienen una fuente primaria de vídeo registrada. 13 tienen una segunda fuente; 17 tienen una sola fuente registrada. La falta de una segunda URL no prueba que la fuente primaria esté rota.

### Audio y subtítulos

- 17 de 30 audiovisuales declaran audio en español latino mediante sus metadatos de idioma.
- 16 de 30 tienen al menos una pista de subtítulos en español.
- La unión de ambos criterios cubre los 30 títulos en la consulta de Staging. Tres títulos aparecen en ambos grupos; la cobertura de metadata no equivale a una escucha humana ni a reproducción completa en un dispositivo físico.
- No etiquetar español genérico como audio latino ni confundir subtítulos con doblaje.

### Cuatro cortometrajes con verificación de entrega pendiente

- `Cuando las recompensas fallan`
- `Pasión Oriental`
- `Qué es el fuera de lugar`
- `Qué es un algoritmo`

Los cuatro conservan audio latino original o colombiano/argentino según sus metadatos y derechos revisados como CC BY 3.0. Cada uno tiene fuente primaria WebM 1080p y respaldo WebM 720p. El sondeo anterior de Wikimedia recibió HTTP 429 para el primer título y detuvo las demás consultas; las tres restantes quedaron omitidas por el límite del proveedor. Un 429 u omisión no demuestra fallo del archivo. En esta auditoría no se pudo resolver el host Wikimedia desde el entorno de ejecución, por lo que no se confirmó HTTP 206 nuevo.

Las páginas oficiales muestran variantes QuickTime/MPEG-4 de menor resolución como candidatas, incluida una versión de 360p para cada título. No se añadieron al catálogo: falta verificar las URL exactas, tipo MIME, rango HTTP y decodificación real. No reemplazar los respaldos WebM 720p por una variante candidata sin evidencia.

En el reproductor de la rama se verificó por lectura de código que:
- acepta URL seguras `.mp4`, `.webm` y `.mov`;
- deja que el navegador detecte el MIME de `.mov` en vez de forzar `video/quicktime`;
- cambia automáticamente de la fuente principal al respaldo registrado si el vídeo falla;
- intenta un embed oficial después de fallar los archivos directos, cuando la ficha lo tiene configurado. Los cuatro cortos aquí señalados no tienen `external_embed_url`.

La inspección de código no equivale a reproducción física en Android.

## Confirmación de correo y acceso

- El código de la aplicación contempla el callback PKCE con `code` y un flujo diferido con `token_hash`; las rutas inspeccionadas no muestran un error lógico evidente.
- La instancia usa el SMTP integrado de Supabase Free. Según la documentación vigente, solo envía a direcciones del equipo de la organización, el límite actual es 2 mensajes por hora para todo el proyecto y no hay garantía de entrega/SLA. El SMTP integrado es solo para pruebas, no para registro público.
- Los proyectos Free nuevos creados desde el 3 de junio de 2026 no pueden personalizar plantillas Auth mientras usen el SMTP integrado. La plantilla predeterminada debe conservarse.
- La configuración efectiva de Site URL y Redirect URLs no puede leerse mediante las herramientas disponibles. No se envió ningún correo, no se consumieron límites ni se configuró SMTP de terceros. Para registros públicos se necesitará un SMTP propio o Send Email Hook, revisando antes costes y condiciones.

## Bloqueos antes de ventas o lanzamiento comercial

1. Vercel Hobby no permite uso comercial; migrar a un plan/proveedor permitido antes de cobrar o explotar comercialmente.
2. Completar identidad real del responsable, NIT cuando aplique, domicilio, contactos y política de tratamiento de datos; no inventar esos datos.
3. Verificar región del entorno productivo real y documentar transferencias/transmisiones internacionales aplicables.
4. Completar términos comerciales, precio final, impuestos, renovación, cancelación, reembolsos, retracto y canal de PQR; revisión jurídica en Colombia pendiente.
5. Configurar y probar un servicio de correo transaccional apto para usuarios públicos, sin activar gastos no aprobados.
6. Probar registro, confirmación, inicio de sesión y reproducción en un Android físico; las comprobaciones HTTP y simulaciones no sustituyen esta prueba.
7. Mantener Stripe Live, checkout comercial y cualquier cobro desactivados hasta cerrar derechos comerciales, alojamiento y requisitos legales.

## Cambios ejecutados en esta auditoría

- Solo lecturas de Supabase/GitHub/Vercel y revisión de código/documentación; no hubo escrituras en la base de datos.
- Se actualizó el checklist legal para distinguir la región verificada de Staging (`sa-east-1`) de la región productiva aún no confirmada.
- Los dos commits de documentación no alteran la versión funcional desplegada. El CI de GitHub ignora las rutas `docs/**`; por tanto, esos commits no se presentan como una validación de código.
- No se modificó catálogo, usuarios, roles, RLS, secretos, correo, pagos, dominio ni Producción.
