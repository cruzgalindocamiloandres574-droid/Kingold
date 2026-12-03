# Diagnóstico de migraciones Supabase — solo lectura

Este procedimiento sirve para comparar el estado real del proyecto Supabase con los archivos locales de `supabase/migrations`. **No cambia tablas, políticas, datos ni el historial.** Es el paso necesario antes de decidir cómo reconciliar las versiones antiguas que aparecen en el PR #56.

## Desde Android

1. Abre el proyecto Supabase NOIR VAULT.
2. Entra a **SQL Editor** y crea una consulta nueva.
3. Ejecuta cada bloque por separado.
4. Comparte el resultado o una captura legible. No compartas claves, tokens, contraseñas ni cadenas de conexión.

Proyecto esperado: `ptnmewclkvgbzfrlvdow`.

## 1. Versiones registradas en el historial remoto

```sql
SELECT version
FROM supabase_migrations.schema_migrations
ORDER BY version;
```

Este resultado es la referencia principal. Supabase registra las migraciones aplicadas en `supabase_migrations.schema_migrations`; el CLI compara las marcas de tiempo de ese historial con los archivos locales.

## 2. Existencia de las tablas críticas

```sql
SELECT
  to_regclass('public.movies') AS movies,
  to_regclass('public.subscriptions') AS subscriptions,
  to_regclass('public.catalog_import_state') AS catalog_import_state,
  to_regclass('public.checkout_attempts') AS checkout_attempts,
  to_regclass('public.user_library') AS user_library;
```

## 3. Columnas y tipos actuales

```sql
SELECT table_name, column_name, udt_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
    'movies',
    'subscriptions',
    'catalog_import_state',
    'checkout_attempts',
    'user_library'
  )
ORDER BY table_name, ordinal_position;
```

## 4. RLS activado

```sql
SELECT c.relname AS table_name,
       c.relrowsecurity AS row_level_security,
       c.relforcerowsecurity AS force_row_level_security
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN (
    'movies',
    'subscriptions',
    'catalog_import_state',
    'checkout_attempts',
    'user_library'
  )
ORDER BY c.relname;
```

## 5. Políticas de seguridad relevantes

```sql
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'movies',
    'subscriptions',
    'catalog_import_state',
    'checkout_attempts',
    'user_library'
  )
ORDER BY tablename, policyname;
```

## 6. Privilegios clave del importador y webhooks

```sql
SELECT
  has_table_privilege('anon', 'public.catalog_import_state', 'SELECT') AS anon_can_read_import_state,
  has_table_privilege('authenticated', 'public.catalog_import_state', 'SELECT') AS authenticated_can_read_import_state,
  has_table_privilege('authenticated', 'public.catalog_import_state', 'UPDATE') AS authenticated_can_update_import_state,
  has_table_privilege('service_role', 'public.catalog_import_state', 'SELECT,INSERT,UPDATE,DELETE') AS service_role_import_state_access,
  has_column_privilege('service_role', 'public.profiles', 'id', 'SELECT') AS service_role_can_read_profile_id,
  has_table_privilege('service_role', 'public.profiles', 'SELECT') AS service_role_can_read_all_profile_columns;
```

## Cómo se decidirá la reconciliación

- La versión `20261125021939` se conserva como archivo local de compatibilidad, pero ahora es un marcador sin cambios (`SELECT 1`). La creación inicial vive en `20261125021940`; la corrección de avance es `20261203160000_reconcile_catalog_import_state.sql`, ordenada después de las demás migraciones. Si el historial remoto ya contiene `20261125021940` o una versión posterior, esa corrección futura es la que repara una tabla ausente/incompleta, una vez revisadas las columnas y los datos.
- Si la tabla existe, se comparan sus cinco columnas, RLS, políticas y permisos. La mera existencia de la tabla no prueba que coincida con el contrato de la aplicación.
- Para `20261128161224`, se verifican por separado las cuatro columnas de audio y la función calculada `public.has_playable_audio_track(public.movies)`; que las columnas existan no prueba que la función esté creada ni que PostgREST la haya recargado.
- No se debe usar `supabase migration repair`, `supabase db push`, `ALTER TABLE`, `CREATE POLICY` ni otras operaciones de escritura hasta revisar los resultados y aprobar un plan específico.

Referencia oficial: [Supabase CLI — migration list](https://supabase.com/docs/reference/cli/supabase-migration-list) y [Deploy database migrations](https://supabase.com/docs/guides/deployment/database-migrations). En CLI v3, indica el proyecto de forma explícita: `supabase migration list --remote=ptnmewlckvgbzfrlvdow`. No omitas `--remote`: en CLI v3 las órdenes de base de datos apuntan a la instancia local por defecto. Este comando solo compara archivos locales con el ledger remoto; no aplica migraciones.

## Reparación controlada cuando haya autorización explícita

La referencia correcta del proyecto es `ptnmewclkvgbzfrlvdow`. Supabase CLI v3 ejecuta las operaciones sobre la pila local por defecto; para un proyecto alojado hay que pasar `--remote=<project-ref>` explícitamente.

Primero lista el historial remoto y presenta el plan sin aplicar nada:

```bash
supabase migration list --remote=ptnmewclkvgbzfrlvdow
supabase db push --dry-run --include-all --remote=ptnmewclkvgbzfrlvdow
```

El dry-run esperado debe incluir exactamente estas cuatro migraciones que faltan:
1. `20261125021939_create_catalog_import_state.sql` — marcador sin cambios (`SELECT 1`).
2. `20261128161224_add_audio_track_columns_and_playable_filter.sql` — las columnas existen; añade la función calculada ausente.
3. `20261203160000_reconcile_catalog_import_state.sql` — amplía los contadores y corrige los privilegios, conservando las filas existentes.
4. `20261203161000_reconcile_audio_playable_computed_field.sql` — vuelve a validar/crear la función calculada.

**Detente** si el dry-run muestra cualquier otra migración, una operación destructiva inesperada o un target distinto del project ref esperado. No uses `db reset`, `db reset --linked`, ni SQL manual sobre `supabase_migrations.schema_migrations`.

Solo después de aprobación expresa y de confirmar que el dry-run contiene exactamente esas cuatro versiones:

```bash
supabase db push --include-all --remote=ptnmewclkvgbzfrlvdow
supabase migration list --remote=ptnmewclkvgbzfrlvdow
```

El CLI v3 solicita confirmación para cambios alojados y el valor predeterminado es No. Este procedimiento ejecuta el SQL versionado y actualiza el ledger al aplicar cada archivo; no hace falta un `migration repair` manual si el push incluye las cuatro versiones esperadas.

Después, repetir las consultas de las secciones 2–6 y comprobar que:
- `catalog_import_state.next_offset` y `total_imported` sean bigint y se conserven las dos filas/valores anteriores.
- `service_role` no tenga TRUNCATE/REFERENCES/TRIGGER en esa tabla.
- `public.has_playable_audio_track(public.movies)` exista y esté expuesta como campo calculado de PostgREST.
- las dos versiones históricas ausentes y las dos nuevas aparezcan aplicadas en el ledger remoto.
