# Política de despliegues de NOIR VAULT

Para conservar la cuota de despliegues de Vercel Hobby y evitar que los entornos de prueba accedan a servicios de producción, por ahora la integración Git solo debe construir `main`.

## Rama permitida actualmente

- `main`: despliegue de producción.

`vercel.json` usa `git.deploymentEnabled` con una regla global `**: false` y una excepción explícita para `main`. En Vercel Project Settings, el Ignored Build Step aplica la misma lista:

```sh
case "$VERCEL_GIT_COMMIT_REF" in
  main) exit 1;;
  *) exit 0;;
esac
```

Vercel interpreta el código de salida `1` como “continuar la compilación” y `0` como “omitir este despliegue”.

## Por qué están deshabilitadas las previsualizaciones

La rama `feat/mercadopago-test-subscriptions` no debe generar Preview hasta que exista una base Supabase aislada, distinta de producción, y se configuren las variables privadas de prueba exclusivamente para ese entorno. La configuración actual de Preview comparte URL y clave pública con Supabase de producción; el backend de Mercado Pago rechaza esa combinación, pero no conviene construir nuevas previsualizaciones que puedan consultar o modificar datos reales por otras rutas de la aplicación.

No se deben copiar las claves administrativas de producción a Preview. La base aislada debe tener sus propias URL, clave pública y clave secreta de servidor.

## Autorizar una futura previsualización

Después de verificar el aislamiento de base de datos, secretos y webhook:

1. Añadir el nombre exacto de la rama como `true` en `git.deploymentEnabled` de `vercel.json`.
2. Añadir el mismo nombre al Ignored Build Step en Vercel Project Settings.
3. Configurar solo variables de prueba para esa rama.
4. Confirmar que el despliegue no contiene URL ni claves de producción y que el flujo de pruebas no modifica registros reales.

No se deben habilitar todas las ramas de forma global. Las ramas de documentación, auditoría o experimentos no necesitan previsualizaciones salvo que exista una prueba concreta autorizada.

## Alcance

Esta política controla qué pushes de Git generan despliegues. No modifica rutas, datos, secretos, pagos ni el contenido publicado. La producción sigue desplegándose desde `main`.
