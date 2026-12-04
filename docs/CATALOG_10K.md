# Camino a un catálogo verificable de 10.000 películas

Este documento describe cómo escalar el catálogo de NOIR VAULT a 10.000 fichas de
películas con metadatos verificables, qué se verifica automáticamente y qué debe
revisarse manualmente antes de activar cualquier reproducción.

## Principios de verificación

Cada ficha importada cumple:

1. **Fuente trazable**: `catalog_source` apunta a la entidad de Wikidata (p. ej.
   `https://www.wikidata.org/wiki/Q372`) y `wikidata_id` es único (índice único
   parcial en la base de datos).
2. **Licencia declarada**: los datos estructurados de Wikidata son CC0. Si hay
   póster, la licencia de la imagen de Wikimedia Commons se comprueba contra una
   lista de licencias reutilizables (CC0, dominio público, CC BY / CC BY-SA 1–4)
   y se guarda en `license` junto con el crédito del autor en `credit`.
3. **Sin reproducción prematura**: las fichas se importan con `status='soon'`,
   `published=true` y `content_metadata.rights_review =
   "metadata_only_pending_playback_rights"`. Ninguna tiene `video_url` ni
   `audio_url`: los derechos de exhibición se verifican título por título
   aparte, igual que en el importador web existente.
4. **Filtro de contenido**: se excluyen entidades sin título real y fichas de
   cine pornográfico.

## Importación masiva por lotes

El script `scripts/catalog-import-wikidata.mjs` importa fichas en lotes grandes
(desde 50 hasta 2.000 por página, 500 por defecto) usando el endpoint público
QLever de Wikidata, con paginación keyset numérica que garantiza cobertura
completa y sin solapes. Es reanudable: el avance queda en
`catalog_import_state` (source `wikidata_script`) y puede ejecutarse tantas
veces como haga falta hasta llegar al objetivo.

```bash
# Vista previa sin escribir en la base de datos:
node scripts/catalog-import-wikidata.mjs --dry-run --batch 300 --target 300

# Importación completa hasta 10.000 fichas (puede repetirse para continuar):
npm run catalog:import

# Con pósters de Wikimedia Commons (licencia verificada por título):
npm run catalog:import -- --target 10000 --images
```

Nota: el script sólo inserta fichas nuevas; nunca modifica fichas existentes,
por lo que no puede sobrescribir evidencia de derechos ni decisiones de
publicación hechas desde el panel de administración.

Requisitos: `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SECRET_KEY` (o
`SUPABASE_SERVICE_ROLE_KEY`) en `.env.local`. El script respeta el objetivo
acumulado: si ya hay 4.000 fichas importadas, la siguiente ejecución importa
hasta llegar a `--target`.

Rendimiento medido: ~300 fichas en menos de 10 segundos; 10.000 fichas
completas (con enriquecimiento de fecha, descripción y géneros) en pocos
minutos, con retrasos cortos entre lotes por cortesía con el servicio público.

## Esquema y migración

La migración `20261125021700_add_wikidata_id_and_catalog_import_state.sql`
añade al repositorio dos piezas que antes solo existían en la base de datos en
vivo:

- `movies.wikidata_id` (texto, índice único completo), usado
  como clave de deduplicación por el importador web y por este script.
- La tabla `public.catalog_import_state` con RLS habilitado (solo los admins
  la leen o actualizan; el acceso de escritura del servidor usa la clave de
  servicio, que omite RLS).

Aplícala con `supabase db push` o desde el editor SQL de Supabase.

## Automatización en GitHub Actions

El workflow `.github/workflows/catalog-automation.yml` hace todo el proceso sin
intervención manual, una vez configurados estos secrets del repositorio
(Settings → Secrets and variables → Actions):

- `SUPABASE_DB_URL`: cadena de conexión Postgres (Project Settings → Database).
- `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SECRET_KEY`: credencial privada de servicio.

Con los secrets configurados, el workflow:

1. Aplica la migración del catálogo (idempotente) con `psql`.
2. Ejecuta el importador masivo hasta el objetivo (10.000 por defecto).

Se lanza solo cada día a las 07:00 UTC (el importador es reanudable, así que
avanza hasta completar aunque un día no llegue al objetivo) y admite
ejecuciones manuales desde Actions → NOIR VAULT catalog automation → Run
workflow, con campos para cambiar el objetivo u omitir la migración.

## Seguimiento del progreso

```sql
-- Fichas por estado del catálogo:
select content_type, status, count(*) from public.movies group by 1, 2;

-- Progreso de las importaciones:
select source, total_imported, next_offset, completed, updated_at
from public.catalog_import_state order by source;

-- Fichas pendientes de revisión de derechos de reproducción:
select count(*) from public.movies
where status = 'soon'
  and content_metadata->>'rights_review' = 'metadata_only_pending_playback_rights';
```

## Qué falta para reproducir (y no solo listar)

El catálogo de metadatos no concede derechos. Para que un título pase de
`soon` a `available` con reproducción, el proceso del repositorio exige:

1. Confirmar que la obra está en dominio público o que existe una licencia de
   exhibición documentada (por ejemplo, películas de dominio público con copia
   en Internet Archive u otras fuentes verificables).
2. Registrar la fuente reproducible en `video_url` o `fallback_video_url` con
   host permitido por `lib/safe-media-url.ts`.
3. Completar `license` con la evidencia de derechos y `credit` con la
   atribución; las migraciones recientes obligan a evidencia de licencia para
   reproducción premium.
4. Revisar la ficha desde el panel de administración y publicar.

La importación masiva no asigna `video_url`: ese paso queda siempre bajo
revisión humana.

## Importador web (`/api/catalog/sync`)

Durante la verificación se detectó que la consulta SPARQL del importador web
(actualmente sobre `query.wikidata.org`) devolvía 0 resultados: el filtro
`FILTER(LANG(?filmLabel) IN ("es","en"))` sobre la variable que alimenta el
`SERVICE wikibase:label` ya no produce enlaces tras la evolución del servicio.

El importador web fue reparado y ahora usa la misma estrategia verificada del
script: endpoint público QLever, paginación keyset numérica y enriquecimiento
por lote con `VALUES` (fecha, descripción, géneros y pósters de Commons con
licencia reutilizable). Su estado vive en `catalog_import_state` con la clave
`wikidata_qlever` (nueva clave para no chocar con el estado antiguo). Cada
invocación (POST de administrador o cron diario) importa un lote de 200 fichas;
basta repetirla hasta llegar al objetivo. El script masivo y el importador web
comparten la deduplicación por `wikidata_id`, por lo que pueden alternarse sin
crear duplicados.
