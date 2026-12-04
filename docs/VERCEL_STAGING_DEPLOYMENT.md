# NOIR VAULT — despliegue manual de staging en Vercel

Estado verificado el 4 de diciembre de 2026.

## Proyecto

- Proyecto Vercel: `noir-vault`
- Project ID: `prj_ZsvMmtCGL7xnSY8cBrhpNwMXkifc`
- Equipo: `team_uTuGWLRzqzN7FeN7MstG392L`
- Plan: Hobby
- Framework: Next.js 15
- Dominio personalizado: todavía no configurado.

## Por qué los despliegues automáticos permanecen desactivados

El archivo `vercel.json` contiene:

```json
{
  "git": {
    "deploymentEnabled": false
  },
  "ignoreCommand": "exit 1"
}
```

`git.deploymentEnabled: false` evita que cada push cree una publicación Git automática. Se conserva deliberadamente porque NOIR VAULT requiere revisión antes de publicar.

El ajuste global de Vercel **Ignored Build Step** tenía un comando que terminaba con código 0; Vercel cancela una compilación cuando ese comando devuelve 0. La propiedad `ignoreCommand` del `vercel.json` sustituye esa condición para el despliegue que contiene la configuración. `exit 1` permite que una implementación manual explícita continúe. No se cambió el ajuste global del proyecto.

Documentación oficial:
- [Git configuration — deploymentEnabled](https://vercel.com/docs/project-configuration/git-configuration)
- [vercel.json — ignoreCommand](https://vercel.com/docs/project-configuration/vercel-json)
- [Ignored Build Step](https://vercel.com/kb/guide/how-do-i-use-the-ignored-build-step-field-on-vercel)

## Staging validado

- Estado: **READY**
- Deployment ID: `dpl_F2npig45zDktHPxnDAW4dMipB99Z`
- Commit: `8295327cd9adca49b8701037a5bc3e0564ef00c3`
- Rama: `test/harden-librivox-response`
- URL: https://noir-vault-d36ryz3o3-cruzgalindocamiloandres574-8998.vercel.app
- Alias de staging: `noir-vault-cruzgalindocamiloandres574-8998.vercel.app`
- Build: Next.js 15.5.29; compilación, lint y comprobación de tipos correctas; 29 de 29 páginas estáticas generadas.

La URL no pudo inspeccionarse desde el navegador externo de validación de esta sesión. El proyecto tiene protección SSO configurada para previews; el acceso puede requerir sesión autorizada de Vercel. No desactivar protección para facilitar pruebas.

## URL de autenticación para la rama de pruebas

- La variable global `NEXT_PUBLIC_SITE_URL` conserva el hostname de proyecto `https://noir-vault-psi.vercel.app`, que Vercel confirma como dominio del proyecto y verificado. No es un dominio personalizado ni la URL exclusiva de esta vista previa.
- Para no enviar los correos de pruebas a la URL canónica de producción, se creó una variable **Preview, limitada a la rama** `test/harden-librivox-response`: `NEXT_PUBLIC_SITE_URL=https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app`.
- Esta variable no modifica el valor de Production ni los otros previews. La nueva implementación Preview debe compilarse después de crearla para incorporar el valor público en el bundle.
- Antes de probar confirmaciones, el panel Supabase debe permitir el patrón de Redirect URL de esa rama `https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app/auth/confirm**`; si se prueba OAuth, añade también `https://noir-vault-git-test-hard-fc6ee9-cruzgalindocamiloandres574-8998.vercel.app/auth/callback**`. El callback de registro incluye parámetros de consulta como `?next=/cuenta`, por lo que una entrada exacta sin comodín puede no coincidir. En los patrones de Supabase no escribas `?`: funciona como comodín. La conexión de Supabase disponible no permite leer ni editar la lista de Redirect URLs, por lo que no se afirma que esté autorizada.
- La protección SSO de Preview permanece activa. El correo predeterminado de Supabase Free solo sirve para miembros del equipo y no habilita registro público.

## Límites de seguridad

- Este despliegue es **staging**, no producción. No se asignó dominio personalizado ni se hizo alias a producción.
- El proyecto continúa sin publicar automáticamente pushes de Git.
- El ajuste global de Ignored Build Step no se modificó.
- No se cambió ninguna variable de entorno, ajuste de Auth, DNS, webhook Live ni clave de Stripe.
- Stripe sigue en modo de prueba.
- Una compilación correcta no certifica funcionamiento de correo, pagos, streaming, derechos, reproducción en dispositivos ni que el registro público esté listo.

## Procedimiento para futuros despliegues manuales

1. Revisa el último commit y comprueba que GitHub Actions está en verde.
2. Usa el project ID anterior y el SHA exacto aprobado al crear un despliegue manual con target `staging`.
3. Verifica en los logs que aparezca `Running "exit 1"` seguido de `Running "vercel build"`.
4. Comprueba el estado `READY`, el SHA y el target del despliegue.
5. Mantén el PR abierto hasta terminar las pruebas funcionales y de derechos.
6. No uses target `production`, no asignes el dominio personalizado ni fusiones a `main` hasta que el lanzamiento sea aprobado.

Con el presupuesto actual de $0, utiliza únicamente recursos incluidos en el plan gratuito y detente si Vercel presenta un aviso de pago, límite que exija actualización o consumo facturable.
