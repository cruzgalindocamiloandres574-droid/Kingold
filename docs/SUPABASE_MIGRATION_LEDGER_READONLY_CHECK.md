# Estado y verificación de migraciones Supabase — NOIR VAULT

Este documento describe el estado **verificado el 4 de diciembre de 2026** y ofrece consultas de solo lectura. No uses `db push --include-all`, `migration repair` ni SQL manual sobre el ledger remoto para intentar alinear versiones históricas.

## Proyecto correcto

- Supabase project ref: `ptnmewclkvgbzfrlvdow`
- Estado observado: `ACTIVE_HEALTHY`
- PostgreSQL: 17.12
- Plan: Free
- Presupuesto autorizado actualmente: $0; no crear proyectos, ramas de base de datos, proveedores de correo ni recursos con coste.

## Estado remoto de migraciones

Las siguientes migraciones forward-only están **aplicadas y registradas en el ledger remoto**:

| Versión remota | Nombre |
|---|---|
| `20261204022814` | `reconcile_catalog_import_state` |
| `20261204023509` | `reconcile_audio_playable_computed_field` |
| `20261204025111` | `pin_audio_function_search_path` |
| `20261204025301` | `remove_duplicate_catalog_import_state_source_index` |

Las demás migraciones remotas previas también aparecen registradas; consulta la lista real antes de planificar cualquier cambio. Algunas migraciones históricas que existen en el repositorio **no están registradas con su versión original**, entre ellas `20261125021939`, `20261128161224`, `20261203160000` y `20261203161000`. Sus resultados necesarios fueron reconciliados mediante migraciones posteriores ya aplicadas. Esta diferencia histórica no debe “arreglarse” volviendo a ejecutar migraciones viejas a ciegas ni reescribiendo `supabase_migrations.schema_migrations`.

La tabla `catalog_import_state` conserva sus checkpoints. Sus columnas `next_offset` y `total_imported` son bigint y `updated_at` admite NULL para representar ausencia de lease. RLS y las políticas administrativas permanecen habilitadas.

La función calculada `public.has_playable_audio_track(public.movies)` existe y fue verificada con:
- `SECURITY INVOKER` (no `SECURITY DEFINER`).
- `search_path = ''` fijado en su configuración.
- Permiso EXECUTE para `anon`, `authenticated` y `service_role`.

El índice duplicado `catalog_import_state_source_uidx` fue eliminado. El índice primario `catalog_import_state_pkey` sigue imponiendo unicidad sobre `source`. No se cambiaron filas de catálogo ni los dos checkpoints de importación.

## Comprobación de solo lectura desde el SQL Editor

En Supabase Dashboard abre **SQL Editor**, crea una consulta nueva y ejecuta cada bloque por separado. No pegues contraseñas, claves ni cadenas de conexión en el chat.

### 1. Historial remoto

```sql
SELECT version, name
FROM supabase_migrations.schema_migrations
ORDER BY version;
```

### 2. Tablas críticas

```sql
SELECT
  to_regclass('public.movies') AS movies,
  to_regclass('public.subscriptions') AS subscriptions,
  to_regclass('public.catalog_import_state') AS catalog_import_state,
  to_regclass('public.checkout_attempts') AS checkout_attempts,
  to_regclass('public.user_library') AS user_library;
```

### 3. Columnas de checkpoints y audio

```sql
SELECT table_name, column_name, udt_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('movies', 'catalog_import_state')
ORDER BY table_name, ordinal_position;
```

### 4. RLS y políticas

```sql
SELECT c.relname AS table_name,
       c.relrowsecurity AS row_level_security,
       c.relforcerowsecurity AS force_row_level_security
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN (
    'movies', 'subscriptions', 'catalog_import_state',
    'checkout_attempts', 'user_library'
  )
ORDER BY c.relname;

SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'movies', 'subscriptions', 'catalog_import_state',
    'checkout_attempts', 'user_library'
  )
ORDER BY tablename, policyname;
```

### 5. Función de audio e índices de checkpoints

```sql
SELECT
  p.oid::regprocedure::text AS signature,
  p.prosecdef AS security_definer,
  p.proconfig,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_execute
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'has_playable_audio_track';

SELECT
  i.indexrelid::regclass::text AS index_name,
  pg_get_indexdef(i.indexrelid) AS index_definition,
  i.indisprimary AS is_primary,
  c.conname AS backing_constraint
FROM pg_index AS i
LEFT JOIN pg_constraint AS c ON c.conindid = i.indexrelid
WHERE i.indrelid = 'public.catalog_import_state'::regclass
ORDER BY i.indexrelid::regclass::text;
```

### 6. Estado de datos de importación y medios

```sql
SELECT source, next_offset, completed, total_imported, updated_at
FROM public.catalog_import_state
ORDER BY source;

SELECT
  count(*) AS total_rows,
  count(*) FILTER (WHERE audio_url IS NOT NULL AND btrim(audio_url) <> '') AS audio_url_rows,
  count(*) FILTER (
    WHERE jsonb_typeof(audio_tracks) = 'array'
      AND jsonb_array_length(audio_tracks) > 0
  ) AS rows_with_audio_tracks
FROM public.movies;
```

## Cómo manejar el historial local/remote drift

1. Para cualquier sesión nueva, comprueba primero el proyecto ref y el ledger remoto.
2. Ejecuta las consultas de solo lectura anteriores y compara el esquema real con el contrato esperado.
3. No apliques versiones históricas ausentes solo para que el listado de migraciones coincida. Las migraciones `20261204022814`, `20261204023509`, `20261204025111` y `20261204025301` ya cubren los estados corregidos y tienen entradas remotas registradas.
4. Antes de una migración nueva, inspecciona el archivo SQL, crea prueba de regresión en la cadena PostgreSQL 17 del CI y aplica únicamente una migración forward-only pequeña y pertinente.
5. Después de aplicar, comprueba la nueva entrada del ledger, la estructura afectada, permisos/RLS y que los datos existentes se conservaron.

No uses `supabase db push --include-all` para incluir las versiones locales históricas faltantes: puede presentar migraciones viejas fuera de orden que no son necesarias para el estado remoto actual. No uses `supabase migration repair` ni escribas directamente en `supabase_migrations.schema_migrations` para ocultar el drift. Si alguna vez resulta indispensable reconciliar el historial completo, primero habrá que diseñar un plan específico basado en el ledger completo y una copia de seguridad verificable.

## Avisos que permanecen en Supabase

- **Leaked Password Protection desactivada:** el linter la reporta. La función de comprobación de contraseñas filtradas está disponible en planes Pro y superiores según la documentación de Supabase. No se actualiza el plan con el presupuesto actual de $0.
- **Cuatro índices no usados:** son avisos informativos. Se mantienen hasta que exista carga real suficiente para decidir su utilidad; no se eliminan solo porque el contador de uso esté en cero en una instancia con poca actividad.
- La advertencia de `search_path` mutable de `has_playable_audio_track` y el aviso del índice duplicado de checkpoints ya fueron corregidos y verificados.

## Límites de seguridad y publicación

- Una migración aplicada no demuestra que el sitio esté desplegado.
- La función calculada no crea ni garantiza pistas de audio. La auditoría del catálogo encontró 0 pistas de audio directas en 385 registros.
- No habilitar registro público con el SMTP predeterminado del proyecto Free; solo sirve para pruebas controladas limitadas a miembros del equipo.
- No activar Stripe Live, no modificar DNS y no publicar la rama sin completar las pruebas de autenticación, reproducción real, derechos comerciales y territoriales para Colombia.
- No mostrar ni compartir claves, tokens, contraseñas o service-role secrets.

Referencias oficiales:
- [Supabase migration list](https://supabase.com/docs/reference/cli/supabase-migration-list)
- [Supabase database migrations](https://supabase.com/docs/guides/deployment/database-migrations)
- [Supabase function search_path lint 0011](https://supabase.com/docs/guides/observability/advisors?queryGroups=lint&lint=0011_function_search_path_mutable)
- [Leaked password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
