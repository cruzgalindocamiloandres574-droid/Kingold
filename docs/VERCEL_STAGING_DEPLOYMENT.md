# NOIR VAULT — despliegue y operación de Staging en Vercel

Estado verificado el 6 de diciembre de 2026.

## Proyecto

- Proyecto Vercel: noir-vault
- Project ID: prj_ZsvMmtCGL7xnSY8cBrhpNwMXkifc
- Equipo: team_uTuGWLRzqzN7FeN7MstG392L
- Plan actual: Hobby
- Framework: Next.js 15
- Repositorio: cruzgalindocamiloandres574-droid/Kingold
- Rama de pruebas: staging/noir-vault
- Dominio personalizado: no configurado

## Deployment vigente

- Estado: READY (Preview)
- Deployment ID: dpl_F6fa5xAeAJojjGKxBHP7YtfRLgyq
- Commit: 5b0d83c1f4d5138518724e91c881356d2b563ba8
- URL individual: https://noir-vault-dgkwoaspz-cruzgalindocamiloandres574-8998.vercel.app
- Alias estable de Staging: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app
- Build: Next.js 15.5.29; compilación, lint y TypeScript correctos; 29 páginas estáticas generadas.
- CI GitHub Actions: #1125, resultado SUCCESS. https://github.com/cruzgalindocamiloandres574-droid/Kingold/actions/runs/47696370669

El alias estable está asignado al deployment indicado. La portada, /robots.txt, /sitemap.xml y una ficha individual responden HTTP 200. En este Preview la portada y las fichas incluyen meta robots noindex,nofollow, el sitemap está vacío, y robots.txt permite a los buscadores leer el noindex mientras bloquea rutas privadas. La API del catálogo responde 200 con 10 fichas (6 disponibles y 4 pendientes). El runtime no mostró logs recientes de error, warning o fatal.

## Despliegues Git y publicación manual

El archivo vercel.json mantiene:

- git.deploymentEnabled = false
- ignoreCommand = "exit 1"

Esto impide que cada push publique automáticamente. Los despliegues se crean manualmente después de verificar el commit y el CI. No se cambió el ajuste global Ignored Build Step del proyecto.

Procedimiento:

1. Revisar el commit de staging/noir-vault y confirmar CI en verde.
2. Crear un deployment exclusivamente Preview para el SHA aprobado.
3. Verificar que el deployment corresponda a staging/noir-vault y que termine READY.
4. Comprobar el alias estable, portada y API de catálogo.
5. No promover Preview a Production ni asignar dominios de Producción desde este procedimiento.

## Supabase Staging y autenticación

- Proyecto Supabase Staging: noir-vault-staging
- Project ref: pyytoowwcmedwepwksqp
- Región: sa-east-1
- Estado de proyecto observado: ACTIVE_HEALTHY

La allowlist de URLs de Auth no se pudo leer desde la conexión actual. El propietario debe comprobar en Authentication → URL Configuration del proyecto Staging:

- Site URL: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app
- Redirect URL: https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/**

No sustituyas por estas direcciones la configuración de Supabase Production.

### Primer administrador pendiente

La consulta de solo lectura del 6 de diciembre de 2026 devolvió:

- Usuarios en auth.users: 0
- Perfiles con rol admin: 0
- Registros en catalog_import_state: 0

No hay un administrador de Staging ni se han iniciado importaciones. El propietario debe crear su propia cuenta desde el Dashboard de Supabase Staging y promover solo ese perfil, siguiendo el procedimiento de docs/STAGING_ADMIN_BOOTSTRAP.md. No se debe crear una cuenta ficticia ni conceder el rol a una identidad no verificada.

## Límites del plan y uso comercial

La cuenta Vercel conectada figura actualmente en el plan Hobby. Los términos oficiales de Vercel restringen el uso de Hobby a proyectos personales o no comerciales. NOIR VAULT está concebido como una plataforma de suscripción, por lo que no debe venderse, cobrar suscripciones ni explotarse comercialmente mientras siga desplegado bajo este plan.

Fuentes oficiales vigentes consultadas el 6 de diciembre de 2026:

- Términos de Vercel, sección Hobby Plan: https://vercel.com/legal/terms
- Vercel Hobby Plan: https://vercel.com/docs/plans/hobby
- Planes y precios de Vercel: https://vercel.com/pricing

Con el presupuesto actual de 0 USD, el Preview se mantiene exclusivamente para desarrollo y pruebas no comerciales. No se actualizó el plan ni se contrató ningún servicio. Una migración a un proveedor alternativo requiere una evaluación separada de compatibilidad, límites, términos de uso y pruebas; no se debe asumir que cualquier plan gratuito permite uso comercial.

## Guardas

- Los Preview y Branch Deploys tienen protección de indexación por aplicación: solo los contextos explícitos y coherentes de Producción pueden aparecer en buscadores.
- No se modificó Vercel Production, DNS ni dominio personalizado.
- No se copiaron secretos de Production a Preview.
- Stripe Live permanece deshabilitado; el código de checkout actual solo acepta Stripe Test en un entorno aislado y rechaza Production.
- /api/checkout permanece cerrado porque no existe biblioteca Premium con derechos y fuentes verificadas.
- Los endpoints manuales de importación responden 401 sin administrador.
- Una respuesta HTTP 200 no certifica confirmación de correo ni reproducción completa en un dispositivo Android.
- No habilitar Cron en Staging sin credenciales privadas propias de Staging y una prueba controlada. No reutilizar claves de Production.

**Resultado:** Staging tiene una compilación aprobada y un alias funcional para pruebas. No es una instalación comercial ni está lista para cobrar suscripciones.
