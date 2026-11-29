# Política de despliegues de NOIR VAULT

Para conservar la cuota de despliegues de Vercel Hobby, la integración Git solo debe construir las ramas necesarias para producción y para la previsualización de pagos en pruebas.

## Ramas permitidas

- `main`: despliegue de producción.
- `feat/mercadopago-test-subscriptions`: previsualización de la integración de Mercado Pago en modo de prueba.

`vercel.json` usa `git.deploymentEnabled` con una regla global `**: false` y excepciones explícitas para esas dos ramas. En Vercel Project Settings, el Ignored Build Step replica la misma lista:

```sh
case "$VERCEL_GIT_COMMIT_REF" in
  main|feat/mercadopago-test-subscriptions) exit 1;;
  *) exit 0;;
esac
```

Vercel interpreta el código de salida `1` como “continuar la compilación” y `0` como “omitir este despliegue”.

## Autorizar una nueva previsualización

Antes de crear o actualizar una rama que deba desplegarse:

1. Añadir el nombre exacto de la rama como `true` en `git.deploymentEnabled` de `vercel.json`.
2. Añadir el mismo nombre a la lista del Ignored Build Step en Vercel Project Settings.
3. Revisar que no haya reglas glob amplias que vuelvan a habilitar ramas experimentales.

No se deben habilitar todas las ramas de forma global. Las ramas de documentación, auditoría o experimentos no necesitan previsualizaciones de Vercel salvo que se solicite una prueba visual concreta.

## Alcance

Esta política solo controla qué pushes de Git generan despliegues. No modifica rutas, datos, secretos, pagos, ni el contenido publicado. Los cambios futuros de esta lista deben revisarse como cualquier cambio de infraestructura.
