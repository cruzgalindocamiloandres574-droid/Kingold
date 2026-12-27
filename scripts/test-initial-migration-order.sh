#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL must point to a disposable PostgreSQL server}"
command -v createdb >/dev/null 2>&1 || { echo "createdb is required" >&2; exit 1; }
command -v dropdb >/dev/null 2>&1 || { echo "dropdb is required" >&2; exit 1; }
command -v psql >/dev/null 2>&1 || { echo "psql is required" >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "node is required" >&2; exit 1; }
command -v find >/dev/null 2>&1 || { echo "find is required" >&2; exit 1; }

test_database="noir_vault_migration_order_test"
test_database_url="$(node -e '
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = "/" + process.argv[1];
  process.stdout.write(url.toString());
' "$test_database")"

cleanup() {
  dropdb --if-exists --force --maintenance-db="$DATABASE_URL" "$test_database" >/dev/null 2>&1 || true
}
trap cleanup EXIT

cleanup
createdb --maintenance-db="$DATABASE_URL" "$test_database"

# Supabase provides these roles/schema objects. Recreate only the minimal
# contracts needed to execute the repository's complete SQL migration chain.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
END;
$roles$;

-- Model the hosted Supabase project's broad default service_role grants so the
-- forward security migration must remove them for current and future public tables.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, UPDATE, USAGE ON SEQUENCES TO service_role;

CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $function$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$function$;

-- Supabase Storage is provided by the hosted platform. The disposable CI
-- PostgreSQL instance models its minimal catalogue and helper contract so
-- Storage migrations can be executed and validated in the full SQL chain.
CREATE SCHEMA storage;
GRANT USAGE ON SCHEMA storage TO anon, authenticated, service_role;
CREATE TABLE storage.buckets (
  id text PRIMARY KEY,
  name text NOT NULL,
  public boolean NOT NULL DEFAULT false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
CREATE TABLE storage.objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL,
  name text NOT NULL
);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(object_name text)
RETURNS text[]
LANGUAGE sql
IMMUTABLE
AS $storage_folder$
  SELECT CASE
    WHEN array_length(parts, 1) <= 1 THEN ARRAY[]::text[]
    ELSE parts[1:array_length(parts, 1) - 1]
  END
  FROM (SELECT string_to_array(trim(both '/' from object_name), '/') AS parts) path_parts;
$storage_folder$;
SQL

# This matches the lexical order used by the Supabase migration runner,
# including the legacy 002_subscriptions.sql file.
while IFS= read -r migration; do
  echo "Applying disposable migration: $migration"
  psql "$test_database_url" -v ON_ERROR_STOP=1 -f "$migration"
done < <(find supabase/migrations -maxdepth 1 -type f -name '*.sql' -print | LC_ALL=C sort)

# Recreate the legacy duplicate index and verify the forward cleanup preserves
# the primary-key constraint while removing only the redundant index.
psql "$test_database_url" -v ON_ERROR_STOP=1 -c \
  'CREATE UNIQUE INDEX IF NOT EXISTS catalog_import_state_source_uidx ON public.catalog_import_state(source);'
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261204025301_remove_duplicate_catalog_import_state_source_index.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $index_cleanup$
BEGIN
  IF to_regclass('public.catalog_import_state_source_uidx') IS NOT NULL THEN
    RAISE EXCEPTION 'Redundant importer unique index was not removed';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.catalog_import_state'::regclass
      AND conname = 'catalog_import_state_pkey'
      AND contype = 'p'
  ) THEN
    RAISE EXCEPTION 'Importer checkpoint primary key must remain intact';
  END IF;
END;
$index_cleanup$;
SQL

# Simulate a deployment whose historical policy migration is already recorded
# but whose checkpoint table is absent. The forward-only repair must recreate it.
psql "$test_database_url" -v ON_ERROR_STOP=1 -c \
  'DROP TABLE public.catalog_import_state;'
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261203160000_reconcile_catalog_import_state.sql

# Simulate an older/partial table with real checkpoint data but missing safety
# constraints, RLS and policies. The repair must preserve the cursor values.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DROP TABLE public.catalog_import_state;
CREATE TABLE public.catalog_import_state (
  source text PRIMARY KEY,
  next_offset integer NOT NULL DEFAULT 0 CHECK (next_offset >= 0),
  completed boolean NOT NULL DEFAULT false,
  total_imported integer NOT NULL DEFAULT 0 CHECK (total_imported >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.catalog_import_state (
  source, next_offset, completed, total_imported, updated_at
) VALUES (
  'legacy-provider', 42, false, 7, '2026-12-03T15:00:00Z'
);
-- Simulate a previous schema that granted every table privilege to service_role.
GRANT ALL ON TABLE public.catalog_import_state TO service_role;
SQL

# Run twice to ensure the forward migration is safely repeatable.
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261203160000_reconcile_catalog_import_state.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261203160000_reconcile_catalog_import_state.sql

# The simulated legacy repair above restores broad service_role grants.
# Re-run the forward hardening migration and verify it removes that drift.
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205162500_restrict_service_role_table_grants.sql

# Simulate the remote project: audio columns exist but the earlier migration's
# PostgREST computed function was never applied. Recreate it through the
# forward-only migration, without replaying the backdated migration.
psql "$test_database_url" -v ON_ERROR_STOP=1 -c \
  'DROP FUNCTION public.has_playable_audio_track(public.movies);'
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261203161000_reconcile_audio_playable_computed_field.sql
# Apply the follow-up hardening migration after recreating the historical function.
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261204025111_pin_audio_function_search_path.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO public.movies (title, published, status, audio_tracks)
VALUES
  ('CI FORWARD AUDIO VALID', true, 'available', '[{"url":"https://example.org/audio.mp3"}]'::jsonb),
  ('CI FORWARD AUDIO INVALID', true, 'available', '[{"url":"https://example.org/player"}]'::jsonb);
SQL

psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $assertions$
DECLARE
  column_count integer;
  policy_count integer;
  has_rls boolean;
  has_updated_at boolean;
  has_old_index boolean;
  has_watch_progress_index boolean;
  has_anon_select boolean;
  has_authenticated_select boolean;
  has_authenticated_update boolean;
  has_service_catalog_sync_access boolean;
  has_service_movie_sync_access boolean;
  has_service_checkout_release_access boolean;
  has_service_profile_id_read boolean;
  has_service_subscription_sync_access boolean;
  has_service_member_data_access boolean;
  has_service_default_public_table_grants boolean;
  has_subscription_provider boolean;
  has_subscription_cancel_fields boolean;
  has_subscription_service_select boolean;
  has_profile_service_table_select boolean;
  has_profile_service_id_select boolean;
  has_profile_rls boolean;
  has_anon_profile_select boolean;
  has_member_profile_select boolean;
  has_member_profile_display_name_update boolean;
  has_member_profile_role_update boolean;
  has_member_profile_id_update boolean;
  has_anon_movies_truncate boolean;
  has_member_movies_truncate boolean;
  has_member_watch_progress_truncate boolean;
  has_member_profile_insert boolean;
  has_checkout_attempts boolean;
  has_checkout_attempt_id boolean;
  has_checkout_rls boolean;
  has_user_library boolean;
  has_user_library_rls boolean;
  has_audio_tracks boolean;
  has_computed_audio_field boolean;
  has_fixed_audio_search_path boolean;
  has_premium_rights_policy boolean;
  has_premium_entitlement_anon_policy boolean;
  has_premium_entitlement_member_policy boolean;
  media_rights_policy_definition text;
  premium_entitlement_policy_definition text;
  has_import_state boolean;
  has_import_state_rls boolean;
  has_import_state_user_trigger boolean;
BEGIN
  -- Subscription schema survives all three overlapping table migrations.
  SELECT count(*)
    INTO column_count
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'subscriptions'
    AND column_name IN (
      'id', 'user_id', 'stripe_customer_id', 'stripe_subscription_id',
      'status', 'current_period_end', 'created_at', 'updated_at',
      'payment_provider', 'mercadopago_preapproval_id', 'mercadopago_payer_id',
      'mercadopago_external_reference', 'cancel_at_period_end', 'cancel_at', 'canceled_at'
    );

  IF column_count <> 15 THEN
    RAISE EXCEPTION 'Expected 15 subscription columns, received %', column_count;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'subscriptions'
      AND column_name = 'updated_at'
      AND is_nullable = 'NO'
      AND column_default IS NOT NULL
  )
  INTO has_updated_at;

  IF has_updated_at IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'subscriptions.updated_at must be NOT NULL with a default';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'subscriptions'
      AND column_name = 'payment_provider'
  )
  INTO has_subscription_provider;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'subscriptions'
      AND column_name IN ('cancel_at_period_end', 'cancel_at', 'canceled_at')
    GROUP BY table_schema, table_name
    HAVING count(*) = 3
  )
  INTO has_subscription_cancel_fields;

  IF has_subscription_provider IS DISTINCT FROM true
    OR has_subscription_cancel_fields IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Subscription provider/cancellation columns are missing';
  END IF;

  SELECT c.relrowsecurity
    INTO has_rls
  FROM pg_class AS c
  JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'subscriptions';

  IF has_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Subscriptions RLS must remain enabled after migrations';
  END IF;

  SELECT count(*)
    INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'subscriptions'
    AND policyname = 'Subscriptions select own';

  IF policy_count <> 1 THEN
    RAISE EXCEPTION 'Expected the canonical own-subscription policy, received %', policy_count;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'subscriptions_user_id_created_at_idx'
  )
  INTO has_old_index;

  IF has_old_index IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'The superseded subscription index should be removed';
  END IF;

  SELECT has_table_privilege('service_role', 'public.subscriptions', 'SELECT,INSERT,UPDATE')
    INTO has_subscription_service_select;
  SELECT has_table_privilege('service_role', 'public.subscriptions', 'SELECT,INSERT,UPDATE')
    AND NOT has_table_privilege('service_role', 'public.subscriptions', 'DELETE')
    AND NOT has_table_privilege('service_role', 'public.subscriptions', 'TRUNCATE')
    INTO has_service_subscription_sync_access;

  IF has_subscription_service_select IS DISTINCT FROM true
    OR has_service_subscription_sync_access IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role subscription access must be limited to SELECT/INSERT/UPDATE';
  END IF;

  -- Catalog synchronization and Premium-readiness need SELECT/INSERT/UPDATE only.
  SELECT has_table_privilege('service_role', 'public.movies', 'SELECT,INSERT,UPDATE')
    AND NOT has_table_privilege('service_role', 'public.movies', 'DELETE')
    AND NOT has_table_privilege('service_role', 'public.movies', 'TRUNCATE')
    INTO has_service_movie_sync_access;

  IF has_service_movie_sync_access IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role movie access must be limited to SELECT/INSERT/UPDATE';
  END IF;

  SELECT has_table_privilege('service_role', 'public.catalog_import_state', 'SELECT,INSERT,UPDATE')
    AND NOT has_table_privilege('service_role', 'public.catalog_import_state', 'DELETE')
    AND NOT has_table_privilege('service_role', 'public.catalog_import_state', 'TRUNCATE')
    INTO has_service_catalog_sync_access;

  IF has_service_catalog_sync_access IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role importer checkpoint access must be limited to SELECT/INSERT/UPDATE';
  END IF;

  -- The signed webhook deletes one exact attempt. Filters expose only two columns.
  SELECT NOT has_table_privilege('service_role', 'public.checkout_attempts', 'SELECT')
    AND has_column_privilege('service_role', 'public.checkout_attempts', 'user_id', 'SELECT')
    AND has_column_privilege('service_role', 'public.checkout_attempts', 'attempt_id', 'SELECT')
    AND has_table_privilege('service_role', 'public.checkout_attempts', 'DELETE')
    AND NOT has_table_privilege('service_role', 'public.checkout_attempts', 'INSERT,UPDATE,TRUNCATE')
    INTO has_service_checkout_release_access;

  IF has_service_checkout_release_access IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role checkout access must be limited to filter columns and DELETE';
  END IF;

  -- Keep the legacy server-side account-existence check limited to profiles.id.
  SELECT has_table_privilege('service_role', 'public.profiles', 'SELECT')
    INTO has_profile_service_table_select;
  SELECT has_column_privilege('service_role', 'public.profiles', 'id', 'SELECT')
    INTO has_profile_service_id_select;
  SELECT NOT has_table_privilege('service_role', 'public.profiles', 'SELECT')
    AND has_column_privilege('service_role', 'public.profiles', 'id', 'SELECT')
    AND NOT has_column_privilege('service_role', 'public.profiles', 'role', 'SELECT')
    AND NOT has_column_privilege('service_role', 'public.profiles', 'display_name', 'SELECT')
    AND NOT has_table_privilege('service_role', 'public.profiles', 'INSERT,UPDATE,DELETE,TRUNCATE')
    INTO has_service_profile_id_read;

  IF has_profile_service_table_select IS DISTINCT FROM false
    OR has_profile_service_id_select IS DISTINCT FROM true
    OR has_service_profile_id_read IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'service_role profile access must be limited to profiles.id';
  END IF;

  -- No server-side route reads or writes personal favorites or playback progress.
  SELECT has_table_privilege('service_role', 'public.user_library', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      OR has_table_privilege('service_role', 'public.watch_progress', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
    INTO has_service_member_data_access;

  IF has_service_member_data_access IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'service_role must not access user_library or watch_progress';
  END IF;

  -- New public tables must not inherit the broad service_role default grant.
  SELECT EXISTS (
    SELECT 1
    FROM pg_default_acl d
    CROSS JOIN LATERAL aclexplode(d.defaclacl) acl
    WHERE d.defaclrole = (SELECT oid FROM pg_roles WHERE rolname = 'postgres')
      AND d.defaclnamespace = 'public'::regnamespace
      AND d.defaclobjtype = 'r'
      AND acl.grantee = (SELECT oid FROM pg_roles WHERE rolname = 'service_role')
  )
    INTO has_service_default_public_table_grants;

  IF has_service_default_public_table_grants IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'New public tables must not inherit broad service_role privileges';
  END IF;

  -- RLS is row-based, so profile writes must additionally be column-scoped.
  -- Members may edit only display_name; they must never promote themselves,
  -- alter their profile id, or insert/delete profile rows.
  SELECT c.relrowsecurity
    INTO has_profile_rls
  FROM pg_class AS c
  JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'profiles';
  SELECT has_table_privilege('anon', 'public.profiles', 'SELECT')
    INTO has_anon_profile_select;
  SELECT has_table_privilege('authenticated', 'public.profiles', 'SELECT')
    INTO has_member_profile_select;
  SELECT has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE')
    INTO has_member_profile_display_name_update;
  SELECT has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE')
    INTO has_member_profile_role_update;
  SELECT has_column_privilege('authenticated', 'public.profiles', 'id', 'UPDATE')
    INTO has_member_profile_id_update;
  SELECT has_table_privilege('authenticated', 'public.profiles', 'INSERT')
    INTO has_member_profile_insert;
  SELECT has_table_privilege('anon', 'public.movies', 'TRUNCATE')
    INTO has_anon_movies_truncate;
  SELECT has_table_privilege('authenticated', 'public.movies', 'TRUNCATE')
    INTO has_member_movies_truncate;
  SELECT has_table_privilege('authenticated', 'public.watch_progress', 'TRUNCATE')
    INTO has_member_watch_progress_truncate;

  IF has_profile_rls IS DISTINCT FROM true
    OR has_anon_profile_select IS DISTINCT FROM false
    OR has_member_profile_select IS DISTINCT FROM true
    OR has_member_profile_display_name_update IS DISTINCT FROM true
    OR has_member_profile_role_update IS DISTINCT FROM false
    OR has_member_profile_id_update IS DISTINCT FROM false
    OR has_member_profile_insert IS DISTINCT FROM false
    OR has_anon_movies_truncate IS DISTINCT FROM false
    OR has_member_movies_truncate IS DISTINCT FROM false
    OR has_member_watch_progress_truncate IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Profile column grants or least-privilege public table grants are unsafe';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'watch_progress_movie_id_idx'
  )
  INTO has_watch_progress_index;

  IF has_watch_progress_index IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'The watch-progress movie index should exist';
  END IF;

  -- The importer checkpoint table must exist before its grants/policies run.
  SELECT c.relrowsecurity
    INTO has_import_state_rls
  FROM pg_class AS c
  JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'catalog_import_state';

  IF has_import_state_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'catalog_import_state is missing or RLS is disabled';
  END IF;

  -- The application uses updated_at as a future lease deadline. A row trigger
  -- that rewrites updated_at on UPDATE would erase the lease and permit overlap.
  SELECT EXISTS (
    SELECT 1
    FROM pg_trigger AS t
    WHERE t.tgrelid = 'public.catalog_import_state'::regclass
      AND NOT t.tgisinternal
  )
  INTO has_import_state_user_trigger;

  IF has_import_state_user_trigger IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'catalog_import_state must not have row triggers that can rewrite the importer lease';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.catalog_import_state
    WHERE source = 'legacy-provider'
      AND next_offset = 42
      AND completed = false
      AND total_imported = 7
      AND updated_at = '2026-12-03T15:00:00Z'::timestamptz
  ) THEN
    RAISE EXCEPTION 'Forward reconciliation must preserve existing importer checkpoint data';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'catalog_import_state'
      AND column_name = 'next_offset'
      AND is_nullable = 'NO'
      AND column_default IS NOT NULL
      AND udt_name = 'int8'
  ) OR NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'catalog_import_state'
      AND column_name = 'total_imported'
      AND is_nullable = 'NO'
      AND column_default IS NOT NULL
      AND udt_name = 'int8'
  ) THEN
    RAISE EXCEPTION 'catalog_import_state offsets and counters must be bigint NOT NULL with defaults';
  END IF;

  IF (SELECT count(*) FROM pg_constraint
      WHERE conrelid = 'public.catalog_import_state'::regclass
        AND conname IN ('catalog_import_state_next_offset_check','catalog_import_state_total_imported_check')) <> 2 THEN
    RAISE EXCEPTION 'Importer checkpoint range constraints are missing or duplicated';
  END IF;

  IF NOT (SELECT public.has_playable_audio_track(m)
          FROM public.movies AS m
          WHERE m.title = 'CI FORWARD AUDIO VALID') THEN
    RAISE EXCEPTION 'Forward audio repair did not recognize a valid playable track';
  END IF;

  IF (SELECT public.has_playable_audio_track(m)
      FROM public.movies AS m
      WHERE m.title = 'CI FORWARD AUDIO INVALID') THEN
    RAISE EXCEPTION 'Forward audio repair accepted a non-media page URL';
  END IF;

  IF NOT has_function_privilege('anon', 'public.has_playable_audio_track(public.movies)', 'EXECUTE')
    OR NOT has_function_privilege('authenticated', 'public.has_playable_audio_track(public.movies)', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.has_playable_audio_track(public.movies)', 'EXECUTE') THEN
    RAISE EXCEPTION 'API roles are missing execute permission on the computed audio function';
  END IF;

  SELECT count(*)
    INTO column_count
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'catalog_import_state'
    AND column_name IN ('source', 'next_offset', 'completed', 'total_imported', 'updated_at');

  IF column_count <> 5 THEN
    RAISE EXCEPTION 'Expected 5 catalog_import_state columns, received %', column_count;
  END IF;

  SELECT count(*)
    INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'catalog_import_state'
    AND policyname IN ('Admins read catalog import state', 'Admins update catalog import state');

  IF policy_count <> 2 THEN
    RAISE EXCEPTION 'Expected both administrator policies, received %', policy_count;
  END IF;

  SELECT has_table_privilege('anon', 'public.catalog_import_state', 'SELECT')
    INTO has_anon_select;
  SELECT has_table_privilege('authenticated', 'public.catalog_import_state', 'SELECT')
    INTO has_authenticated_select;
  SELECT has_table_privilege('authenticated', 'public.catalog_import_state', 'UPDATE')
    INTO has_authenticated_update;
  SELECT
    has_table_privilege('service_role', 'public.catalog_import_state', 'SELECT')
    AND has_table_privilege('service_role', 'public.catalog_import_state', 'INSERT')
    AND has_table_privilege('service_role', 'public.catalog_import_state', 'UPDATE')
    AND NOT has_table_privilege('service_role', 'public.catalog_import_state', 'DELETE')
    INTO has_service_catalog_sync_access;

  IF has_anon_select IS DISTINCT FROM false
    OR has_table_privilege('anon', 'public.catalog_import_state', 'INSERT,UPDATE,DELETE') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'anon must not have direct catalog_import_state privileges';
  END IF;
  IF has_authenticated_select IS DISTINCT FROM true
    OR has_authenticated_update IS DISTINCT FROM true
    OR has_table_privilege('authenticated', 'public.catalog_import_state', 'INSERT,DELETE') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'authenticated must have only SELECT/UPDATE grants for admin RLS';
  END IF;
  IF has_service_catalog_sync_access IS DISTINCT FROM true
    OR has_table_privilege('service_role', 'public.catalog_import_state', 'TRUNCATE') IS DISTINCT FROM false
    OR has_table_privilege('service_role', 'public.catalog_import_state', 'REFERENCES') IS DISTINCT FROM false
    OR has_table_privilege('service_role', 'public.catalog_import_state', 'TRIGGER') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'service_role must have only SELECT/INSERT/UPDATE on importer checkpoints';
  END IF;

  -- User library and per-user checkout-lock data are protected by RLS.
  SELECT c.relrowsecurity
    INTO has_checkout_rls
  FROM pg_class AS c
  JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'checkout_attempts';

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'checkout_attempts'
      AND column_name = 'attempt_id'
  )
  INTO has_checkout_attempt_id;

  IF has_checkout_rls IS DISTINCT FROM true OR has_checkout_attempt_id IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Checkout attempt table, attempt_id or RLS is missing';
  END IF;

  SELECT c.relrowsecurity
    INTO has_user_library_rls
  FROM pg_class AS c
  JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'user_library';

  IF has_user_library_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'user_library is missing or RLS is disabled';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'movies'
      AND column_name = 'audio_tracks'
  )
  INTO has_audio_tracks;

  SELECT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'has_playable_audio_track'
  )
  INTO has_computed_audio_field;

  IF has_audio_tracks IS DISTINCT FROM true OR has_computed_audio_field IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Audio-track columns or PostgREST computed field are missing';
  END IF;

  SELECT COALESCE('search_path=""' = ANY(p.proconfig), false)
    INTO has_fixed_audio_search_path
  FROM pg_proc AS p
  JOIN pg_namespace AS n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.proname = 'has_playable_audio_track';

  IF has_fixed_audio_search_path IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Computed audio function must pin an empty search_path';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'movies'
      AND policyname = 'Catalog rights gate for anon'
      AND permissive = 'RESTRICTIVE'
  )
  INTO has_premium_rights_policy;

  IF has_premium_rights_policy IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Final anonymous commercial-rights policy is missing';
  END IF;

  SELECT qual
    INTO media_rights_policy_definition
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'movies'
    AND policyname = 'Catalog rights gate for anon';

  IF position('rights_review_note' IN media_rights_policy_definition) = 0
    OR position('commercial_reuse_review_note' IN media_rights_policy_definition) = 0
    OR position('license_basis' IN media_rights_policy_definition) = 0
    OR position('source_page_url' IN media_rights_policy_definition) = 0 THEN
    RAISE EXCEPTION 'Anonymous media policy must block unresolved review notes and require copy-specific license evidence';
  END IF;

  SELECT qual
    INTO media_rights_policy_definition
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'movies'
    AND policyname = 'Catalog rights gate for authenticated';

  IF position('rights_review_note' IN media_rights_policy_definition) = 0
    OR position('commercial_reuse_review_note' IN media_rights_policy_definition) = 0 THEN
    RAISE EXCEPTION 'Authenticated media policy must block unresolved review notes';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'movies'
      AND policyname = 'Premium media requires active membership for anon'
      AND permissive = 'RESTRICTIVE'
  )
  INTO has_premium_entitlement_anon_policy;

  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'movies'
      AND policyname = 'Premium media requires active membership for members'
      AND permissive = 'RESTRICTIVE'
  )
  INTO has_premium_entitlement_member_policy;

  IF has_premium_entitlement_anon_policy IS DISTINCT FROM true
    OR has_premium_entitlement_member_policy IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Both restrictive Premium entitlement policies must exist';
  END IF;

  SELECT qual
    INTO premium_entitlement_policy_definition
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'movies'
    AND policyname = 'Premium media requires active membership for anon';

  IF position('requires_premium' IN premium_entitlement_policy_definition) = 0 THEN
    RAISE EXCEPTION 'Anonymous Premium policy must hide Premium inventory';
  END IF;

  SELECT qual
    INTO premium_entitlement_policy_definition
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'movies'
    AND policyname = 'Premium media requires active membership for members';

  IF position('requires_premium' IN premium_entitlement_policy_definition) = 0
    OR position('subscriptions' IN premium_entitlement_policy_definition) = 0
    OR position('current_period_end' IN premium_entitlement_policy_definition) = 0
    OR position('trialing' IN premium_entitlement_policy_definition) = 0
    OR position('active' IN premium_entitlement_policy_definition) = 0 THEN
    RAISE EXCEPTION 'Authenticated Premium policy must require a current active/trialing subscription';
  END IF;
END;
$assertions$;
SQL

# Verify actual RLS behavior, not only policy definitions and grants.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO auth.users (id)
VALUES
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002'),
  ('00000000-0000-0000-0000-000000000003'),
  ('00000000-0000-0000-0000-000000000004'),
  ('00000000-0000-0000-0000-000000000005'),
  ('00000000-0000-0000-0000-000000000006')
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles
SET role = 'admin'
WHERE id = '00000000-0000-0000-0000-000000000002';

-- Seed media rows to exercise the actual restrictive policy as anon,
-- authenticated non-admin, and administrator (not just inspect policy SQL).
INSERT INTO public.movies (
  title, published, status, video_url, reader_url, content_metadata
) VALUES
  (
    'CI RIGHTS MEDIA VALID',
    true, 'available',
    'https://media.example.org/valid.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "source_page_url": "https://media.example.org/valid-license",
      "rights_evidence_url": "https://media.example.org/valid-license"
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA OPEN RIGHTS NOTE',
    true, 'available',
    'https://media.example.org/unresolved-rights.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "source_page_url": "https://media.example.org/unresolved-rights-license",
      "rights_review_note": "Confirm the restoration rights before commercial exploitation."
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA COMMERCIAL REVIEW NOTE',
    true, 'available',
    'https://media.example.org/unresolved-commercial.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "source_page_url": "https://media.example.org/unresolved-commercial-license",
      "commercial_reuse_review_note": "Confirm the music rights before commercial exploitation."
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA MISSING EVIDENCE',
    true, 'available',
    'https://media.example.org/missing-evidence.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator."
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA LOCALHOST EVIDENCE',
    true, 'available',
    'https://media.example.org/localhost-evidence.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "license_url": "https://localhost/license"
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA IP EVIDENCE',
    true, 'available',
    'https://media.example.org/ip-evidence.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "source_page_url": "https://127.0.0.1/license"
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA MIXED EVIDENCE',
    true, 'available',
    'https://media.example.org/mixed-evidence.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "license_url": "https://localhost/license",
      "source_page_url": "https://media.example.org/valid-license"
    }'::jsonb
  ),
  (
    'CI RIGHTS MEDIA INTERNAL HOST EVIDENCE',
    true, 'available',
    'https://media.example.org/internal-evidence.mp4',
    null,
    '{
      "commercial_reuse_permitted": true,
      "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact file.",
      "license_basis": "The exact media file is declared CC BY 4.0 by its creator.",
      "source_page_url": "https://metadata.internal/license"
    }'::jsonb
  ),
  (
    'CI RIGHTS READER ONLY',
    true, 'available',
    null,
    'https://provider.example.org/title/reader-only',
    '{}'::jsonb
  );

INSERT INTO public.movies (
  title, published, status, video_url, requires_premium, content_metadata
) VALUES (
  'CI RIGHTS PREMIUM MEDIA',
  true,
  'available',
  'https://media.example.org/premium.mp4',
  true,
  '{
    "commercial_reuse_permitted": true,
    "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact Premium file.",
    "license_basis": "The exact Premium media file is declared CC BY 4.0 by its creator.",
    "source_page_url": "https://media.example.org/premium-license"
  }'::jsonb
);

-- These rows exist to exercise commercial-rights RLS. Mark their test
-- audio as explicitly Latin-American Spanish so the separate language gate
-- does not mask the rights-policy assertions below.
UPDATE public.movies
SET has_latin_spanish = true,
    audio_languages = ARRAY['es-419']::text[],
    content_metadata = COALESCE(content_metadata, '{}'::jsonb)
      || '{"language_verification_status":"verified_original_audio"}'::jsonb
WHERE title LIKE 'CI RIGHTS %';

INSERT INTO public.subscriptions (
  user_id, stripe_subscription_id, status, current_period_end
) VALUES
  ('00000000-0000-0000-0000-000000000003', 'ci-active-subscription', 'active', now() + interval '30 days'),
  ('00000000-0000-0000-0000-000000000004', 'ci-trialing-subscription', 'trialing', now() + interval '7 days'),
  ('00000000-0000-0000-0000-000000000005', 'ci-expired-subscription', 'active', now() - interval '1 day'),
  ('00000000-0000-0000-0000-000000000006', 'ci-past-due-subscription', 'past_due', now() + interval '30 days');

INSERT INTO public.catalog_import_state (source, next_offset, completed, total_imported)
VALUES
  ('wikidata-rls-test', 10, false, 2),
  ('librivox-rls-test', 20, false, 3)
ON CONFLICT (source) DO NOTHING;

BEGIN;
SET LOCAL ROLE anon;
DO $anon_media$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 2 THEN
    RAISE EXCEPTION 'anon should see only the verified media and reader-only row, saw %', visible_rows;
  END IF;

  IF NOT public.is_safe_public_https_evidence_url('https://media.example.org/license')
    OR public.is_safe_public_https_evidence_url('https://localhost/license')
    OR public.is_safe_public_https_evidence_url('https://127.0.0.1/license')
    OR public.is_safe_public_https_evidence_url('https://metadata.internal/license')
    OR public.is_safe_public_https_evidence_url('https://media.example.org:8443/license')
    OR public.is_safe_public_https_evidence_url('https://intranet/license') THEN
    RAISE EXCEPTION 'Public HTTPS evidence URL validator accepted an unsafe host';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE title IN (
      'CI RIGHTS MEDIA OPEN RIGHTS NOTE',
      'CI RIGHTS MEDIA COMMERCIAL REVIEW NOTE',
      'CI RIGHTS MEDIA MISSING EVIDENCE',
      'CI RIGHTS MEDIA LOCALHOST EVIDENCE',
      'CI RIGHTS MEDIA IP EVIDENCE',
      'CI RIGHTS MEDIA MIXED EVIDENCE',
      'CI RIGHTS MEDIA INTERNAL HOST EVIDENCE'
    )
  ) THEN
    RAISE EXCEPTION 'anon can read media with unresolved rights or missing evidence';
  END IF;
END;
$anon_media$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
DO $non_admin$
DECLARE
  visible_rows integer;
  changed_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows FROM public.catalog_import_state;
  IF visible_rows <> 0 THEN
    RAISE EXCEPTION 'A non-admin authenticated user can see % importer checkpoints', visible_rows;
  END IF;

  UPDATE public.catalog_import_state
  SET total_imported = 999
  WHERE source = 'wikidata-rls-test';
  GET DIAGNOSTICS changed_rows = ROW_COUNT;
  IF changed_rows <> 0 THEN
    RAISE EXCEPTION 'A non-admin authenticated user changed % importer checkpoints', changed_rows;
  END IF;

  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 2 THEN
    RAISE EXCEPTION 'Non-admin authenticated user should see only verified media and reader-only row, saw %', visible_rows;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE title IN (
      'CI RIGHTS MEDIA OPEN RIGHTS NOTE',
      'CI RIGHTS MEDIA COMMERCIAL REVIEW NOTE',
      'CI RIGHTS MEDIA MISSING EVIDENCE',
      'CI RIGHTS MEDIA LOCALHOST EVIDENCE',
      'CI RIGHTS MEDIA IP EVIDENCE',
      'CI RIGHTS MEDIA MIXED EVIDENCE',
      'CI RIGHTS MEDIA INTERNAL HOST EVIDENCE'
    )
  ) THEN
    RAISE EXCEPTION 'Non-admin authenticated user can read media with unresolved rights or missing evidence';
  END IF;
END;
$non_admin$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
DO $active_premium_member$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 3 OR NOT EXISTS (
    SELECT 1 FROM public.movies WHERE title = 'CI RIGHTS PREMIUM MEDIA'
  ) THEN
    RAISE EXCEPTION 'Active subscriber should see the verified Premium fixture; saw % rows', visible_rows;
  END IF;
END;
$active_premium_member$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', true);
DO $trialing_premium_member$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 3 OR NOT EXISTS (
    SELECT 1 FROM public.movies WHERE title = 'CI RIGHTS PREMIUM MEDIA'
  ) THEN
    RAISE EXCEPTION 'Trialing subscriber should see the verified Premium fixture; saw % rows', visible_rows;
  END IF;
END;
$trialing_premium_member$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000005', true);
DO $expired_premium_member$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 2 OR EXISTS (
    SELECT 1 FROM public.movies WHERE title = 'CI RIGHTS PREMIUM MEDIA'
  ) THEN
    RAISE EXCEPTION 'Expired subscription must not grant Premium access; saw % rows', visible_rows;
  END IF;
END;
$expired_premium_member$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000006', true);
DO $past_due_premium_member$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 2 OR EXISTS (
    SELECT 1 FROM public.movies WHERE title = 'CI RIGHTS PREMIUM MEDIA'
  ) THEN
    RAISE EXCEPTION 'Past-due subscription must not grant Premium access; saw % rows', visible_rows;
  END IF;
END;
$past_due_premium_member$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
DO $admin$
DECLARE
  visible_rows integer;
  changed_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows FROM public.catalog_import_state;
  IF visible_rows <> 3 THEN
    RAISE EXCEPTION 'Admin expected to see 3 importer checkpoints, saw %', visible_rows;
  END IF;

  SELECT count(*) INTO visible_rows
  FROM public.movies
  WHERE title LIKE 'CI RIGHTS %';

  IF visible_rows <> 10 THEN
    RAISE EXCEPTION 'Administrator should retain access to all 10 rights and Premium fixtures, saw %', visible_rows;
  END IF;

  -- Premium writes must be rejected at the database boundary even for admins.
  BEGIN
    INSERT INTO public.movies (
      title, published, status, video_url, requires_premium, content_metadata
    ) VALUES (
      'CI ADMIN PREMIUM LOCALHOST REJECTED',
      true,
      'available',
      'https://media.example.org/admin-probe.mp4',
      true,
      '{
        "commercial_reuse_permitted": true,
        "commercial_reuse_basis": "The identified rights holder expressly permits commercial streaming of this exact Premium file.",
        "license_basis": "CC BY 4.0",
        "source_page_url": "https://localhost/license"
      }'::jsonb
    );
    RAISE EXCEPTION 'Admin Premium insert unexpectedly accepted localhost rights evidence';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.movies
    SET content_metadata = content_metadata || '{"license_url":"https://192.168.1.10/license"}'::jsonb
    WHERE title = 'CI RIGHTS PREMIUM MEDIA';
    RAISE EXCEPTION 'Admin Premium update unexpectedly accepted literal IP rights evidence';
  EXCEPTION
    WHEN insufficient_privilege THEN NULL;
  END;

  UPDATE public.catalog_import_state
  SET total_imported = 12
  WHERE source = 'wikidata-rls-test';
  GET DIAGNOSTICS changed_rows = ROW_COUNT;
  IF changed_rows <> 1 THEN
    RAISE EXCEPTION 'Admin expected to update one importer checkpoint, updated %', changed_rows;
  END IF;
END;
$admin$;
COMMIT;

-- Run the core server operations as service_role inside a rollback-only
-- transaction, including filtered checkout deletion with column-scoped SELECT.
BEGIN;
SET LOCAL ROLE service_role;
INSERT INTO public.movies (title, status, published)
VALUES ('CI SERVICE ROLE MOVIE PROBE', 'soon', false);
UPDATE public.movies
SET synopsis = 'transactional privilege probe'
WHERE title = 'CI SERVICE ROLE MOVIE PROBE';
INSERT INTO public.catalog_import_state (source)
VALUES ('ci-service-role-privilege-probe');
UPDATE public.catalog_import_state
SET total_imported = total_imported
WHERE source = 'ci-service-role-privilege-probe';
DELETE FROM public.checkout_attempts
WHERE user_id = '00000000-0000-0000-0000-000000000001'
  AND attempt_id = '00000000-0000-0000-0000-000000000001';
SELECT id FROM public.profiles LIMIT 1;
ROLLBACK;

BEGIN;
SET LOCAL ROLE service_role;
DO $service_role$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows FROM public.catalog_import_state;
  IF visible_rows <> 3 THEN
    RAISE EXCEPTION 'service_role expected to see 3 importer checkpoints, saw %', visible_rows;
  END IF;

  UPDATE public.catalog_import_state
  SET total_imported = 13
  WHERE source = 'librivox-rls-test';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'service_role could not update its importer checkpoint';
  END IF;
END;
$service_role$;
COMMIT;

DO $final_state$
BEGIN
  IF (SELECT total_imported FROM public.catalog_import_state WHERE source = 'wikidata-rls-test') <> 12 THEN
    RAISE EXCEPTION 'Admin checkpoint update was not persisted';
  END IF;
  IF (SELECT total_imported FROM public.catalog_import_state WHERE source = 'librivox-rls-test') <> 13 THEN
    RAISE EXCEPTION 'service_role checkpoint update was not persisted';
  END IF;
END;
$final_state$;
SQL

# Verify the catalogue evidence migration marks only the four Blender Open
# Movies with explicit official commercial-use permission and attribution.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO public.movies (title, published, status, license, video_url)
VALUES
  ('BIG BUCK BUNNY', true, 'available', 'Legacy CC BY 3.0', 'https://video.blender.org/big-buck-bunny.mp4'),
  ('SINTEL', true, 'available', 'Legacy CC BY 3.0', 'https://video.blender.org/sintel.mp4'),
  ('SPRING', true, 'available', 'Legacy CC BY 4.0', 'https://video.blender.org/spring.mp4'),
  ('SPRITE FRIGHT', true, 'available', 'Legacy CC BY 1.0', 'https://video.blender.org/sprite-fright.mp4'),
  ('TEARS OF STEEL', true, 'available', 'Legacy CC BY 3.0', 'https://video.blender.org/tears-of-steel.mp4')
ON CONFLICT (title) DO UPDATE
SET published = EXCLUDED.published,
    status = EXCLUDED.status,
    license = EXCLUDED.license,
    video_url = EXCLUDED.video_url;
SQL
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205155500_register_verified_blender_open_movie_rights.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $catalogue_rights$
DECLARE
  verified_count integer;
BEGIN
  SELECT count(*) INTO verified_count
  FROM public.movies
  WHERE upper(title) IN ('BIG BUCK BUNNY', 'SINTEL', 'SPRING', 'SPRITE FRIGHT')
    AND content_metadata->>'commercial_reuse_permitted' = 'true'
    AND NULLIF(BTRIM(content_metadata->>'commercial_reuse_basis'), '') IS NOT NULL
    AND NULLIF(BTRIM(content_metadata->>'license_basis'), '') IS NOT NULL
    AND content_metadata->>'license_url' LIKE 'https://creativecommons.org/licenses/%/legalcode'
    AND content_metadata->>'source_page_url' LIKE 'https://%';

  IF verified_count <> 4 THEN
    RAISE EXCEPTION 'Expected 4 officially documented Blender Open Movies, received %', verified_count;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.movies
    WHERE upper(title) = 'TEARS OF STEEL'
      AND content_metadata->>'commercial_reuse_permitted' = 'true'
  ) THEN
    RAISE EXCEPTION 'Tears of Steel must remain under rights review until soundtrack and image rights are resolved';
  END IF;
END;
$catalogue_rights$;
SQL

# The source page's open licence does not alone clear the soundtrack or
# performer/portrait rights of Tears of Steel. Hold its record unavailable.
# Apply twice to prove the forward data correction is idempotent and preserves
# the original source URL only as private review evidence.
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205172547_hold_tears_of_steel_for_rights_review.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205172547_hold_tears_of_steel_for_rights_review.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $tears_of_steel_hold$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.movies
    WHERE upper(title) = 'TEARS OF STEEL'
      AND (
        published IS TRUE
        OR status <> 'soon'
        OR requires_premium IS TRUE
        OR license <> 'Pendiente de verificación'
        OR video_url IS NOT NULL
        OR fallback_video_url IS NOT NULL
        OR audio_url IS NOT NULL
        OR audio_tracks <> '[]'::jsonb
        OR content_metadata->>'commercial_reuse_permitted' = 'true'
      )
  ) THEN
    RAISE EXCEPTION 'Tears of Steel must stay unpublished, non-Premium and non-playable pending all rights reviews';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.movies
    WHERE upper(title) = 'TEARS OF STEEL'
      AND (
        content_metadata->>'catalog_availability' <> 'source_pending'
        OR COALESCE(content_metadata->>'rights_review_video_source_url', '') NOT LIKE 'https://%'
        OR NULLIF(BTRIM(content_metadata->>'rights_review_note'), '') IS NULL
        OR NULLIF(BTRIM(content_metadata->>'commercial_reuse_review_note'), '') IS NULL
      )
  ) THEN
    RAISE EXCEPTION 'Tears of Steel must preserve private review evidence and explicit rights-review notes';
  END IF;
END;
$tears_of_steel_hold$;
SQL

psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $verified_open_movie_seed$
DECLARE
  seeded_count integer;
BEGIN
  SELECT count(*) INTO seeded_count
  FROM public.movies AS movies
  WHERE upper(title) IN ('COFFEE RUN', 'GLASS HALF')
    AND published IS TRUE
    AND status IN ('available', 'soon')
    AND video_url LIKE 'https://video.blender.org/object-storage/web_videos/%.mp4'
    AND content_metadata->>'commercial_reuse_permitted' = 'true'
    AND content_metadata->>'license_url' LIKE 'https://creativecommons.org/licenses/%/legalcode'
    AND content_metadata->>'source_page_url' LIKE 'https://commons.wikimedia.org/wiki/File:%';

  IF seeded_count <> 2 THEN
    RAISE EXCEPTION 'Expected two Blender Open Movie records with official streams and verified commercial rights, received %', seeded_count;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.movies AS movies
    WHERE upper(title) IN ('COFFEE RUN', 'GLASS HALF')
      AND published IS TRUE
      AND status = 'available'
      AND NOT public.has_catalog_language_coverage(movies.*)
  ) THEN
    RAISE EXCEPTION 'A Blender Open Movie without verified Latin audio or Spanish subtitles must not remain available';
  END IF;
END;
$verified_open_movie_seed$;
SQL

# Every commercially cleared Blender Open Movie record gets its
# Commons thumbnail from the same source record. The language gate independently
# controls whether the record may remain available to public catalogue readers.
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205161000_fill_verified_open_movie_posters.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205163000_use_sintel_commons_video_thumbnail.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $poster_artwork$
DECLARE
  poster_count integer;
BEGIN
  SELECT count(*) INTO poster_count
  FROM public.movies AS movies
  WHERE upper(title) IN (
    'BIG BUCK BUNNY', 'SINTEL', 'SPRING', 'SPRITE FRIGHT', 'COFFEE RUN', 'GLASS HALF'
  )
    AND published IS TRUE
    AND status IN ('available', 'soon')
    AND content_metadata->>'commercial_reuse_permitted' = 'true'
    AND NULLIF(BTRIM(poster_url), '') IS NOT NULL;

  IF poster_count <> 6 THEN
    RAISE EXCEPTION 'Expected poster artwork for all six verified open movies, received %', poster_count;
  END IF;

  IF (SELECT poster_url FROM public.movies WHERE upper(title) = 'SINTEL')
      <> 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Sintel_movie_4K.webm/1280px-Sintel_movie_4K.webm.jpg' THEN
    RAISE EXCEPTION 'Sintel poster must be a thumbnail generated from the licensed Commons video file';
  END IF;

  IF (SELECT license FROM public.movies WHERE upper(title) = 'COFFEE RUN') <> 'CC BY 4.0'
    OR (SELECT catalog_source FROM public.movies WHERE upper(title) = 'COFFEE RUN')
      <> 'https://commons.wikimedia.org/wiki/File:Coffee_Run_-_Blender_Open_Movie-full_movie.webm' THEN
    RAISE EXCEPTION 'Coffee Run must use the CC BY 4.0 evidence for the full Commons movie file';
  END IF;

  IF (SELECT license FROM public.movies WHERE upper(title) = 'GLASS HALF') <> 'CC BY 4.0'
    OR (SELECT catalog_source FROM public.movies WHERE upper(title) = 'GLASS HALF')
      <> 'https://commons.wikimedia.org/wiki/File:Glass_Half_-_Blender_Open_Movie-full_movie.webm' THEN
    RAISE EXCEPTION 'Glass Half must use the CC BY 4.0 evidence for the full Commons movie file';
  END IF;
END;
$poster_artwork$;
SQL

# Metadata-only records created by the admin editor must be counted as
# source-pending, while records explicitly marked upcoming must stay upcoming.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
INSERT INTO public.movies (title, published, status, content_metadata)
VALUES
  ('CI SOURCE PENDING FIXTURE', true, 'soon', '{}'::jsonb),
  ('CI UPCOMING FIXTURE', true, 'soon', '{"catalog_availability":"upcoming"}'::jsonb)
ON CONFLICT (title) DO UPDATE
SET published = EXCLUDED.published,
    status = EXCLUDED.status,
    content_metadata = EXCLUDED.content_metadata;
SQL
psql "$test_database_url" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/20261205160500_mark_unavailable_catalog_entries_source_pending.sql
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $availability_metadata$
BEGIN
  IF (SELECT content_metadata->>'catalog_availability'
      FROM public.movies WHERE title = 'CI SOURCE PENDING FIXTURE') <> 'source_pending' THEN
    RAISE EXCEPTION 'A soon record without source metadata must be classified source_pending';
  END IF;

  IF (SELECT content_metadata->>'catalog_availability'
      FROM public.movies WHERE title = 'CI UPCOMING FIXTURE') <> 'upcoming' THEN
    RAISE EXCEPTION 'The source-pending migration must not overwrite an explicitly upcoming record';
  END IF;
END;
$availability_metadata$;
SQL

# Verify the Wikidata importer has a stable, unique conflict target.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $wikidata_schema$
DECLARE
  wikidata_type text;
  has_unique_index boolean;
BEGIN
  SELECT data_type INTO wikidata_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'movies'
    AND column_name = 'wikidata_id';

  IF wikidata_type IS DISTINCT FROM 'text' THEN
    RAISE EXCEPTION 'movies.wikidata_id must exist as text, received %', wikidata_type;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'movies'
      AND indexname = 'movies_wikidata_id_key'
      AND indexdef LIKE 'CREATE UNIQUE INDEX%'
      AND indexdef LIKE '%(wikidata_id)%'
  ) INTO has_unique_index;

  IF has_unique_index IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'movies.wikidata_id must have a valid unique index for ON CONFLICT upserts';
  END IF;
END;
$wikidata_schema$;
SQL

# Confirm an authenticated administrator can import and update a Wikidata row
# through the exact ON CONFLICT target used by the catalog synchronization.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
INSERT INTO public.movies (wikidata_id, title, published, status, content_metadata)
VALUES (
  'Q999999991',
  'CI WIKIDATA UPSERT FIRST',
  true,
  'soon',
  '{"catalog_availability":"source_pending"}'::jsonb
)
ON CONFLICT (wikidata_id) DO UPDATE
SET title = EXCLUDED.title,
    content_metadata = EXCLUDED.content_metadata;

INSERT INTO public.movies (wikidata_id, title, published, status, content_metadata)
VALUES (
  'Q999999991',
  'CI WIKIDATA UPSERT SECOND',
  true,
  'soon',
  '{"catalog_availability":"source_pending"}'::jsonb
)
ON CONFLICT (wikidata_id) DO UPDATE
SET title = EXCLUDED.title,
    content_metadata = EXCLUDED.content_metadata;

DO $wikidata_upsert$
BEGIN
  IF (SELECT count(*) FROM public.movies WHERE wikidata_id = 'Q999999991') <> 1 THEN
    RAISE EXCEPTION 'Wikidata upsert must keep exactly one row for a repeated entity ID';
  END IF;
  IF (SELECT title FROM public.movies WHERE wikidata_id = 'Q999999991')
      <> 'CI WIKIDATA UPSERT SECOND' THEN
    RAISE EXCEPTION 'Wikidata upsert did not update the existing entity row';
  END IF;
END;
$wikidata_upsert$;
ROLLBACK;
SQL


# Private NOIR Storage migrations must create a non-public, bounded bucket and
# explicit upload/delete/read policies. The RLS read gate must be present, and
# movie-table rights policies must classify a storage_path as playable media.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $private_storage_contract$
DECLARE
  bucket_is_private boolean;
  bucket_file_limit bigint;
  bucket_mime_types text[];
  storage_rls_enabled boolean;
  has_admin_upload_policy boolean;
  has_admin_delete_policy boolean;
  has_rights_gated_read_policy boolean;
  anon_rights_gate_has_storage_path boolean;
  member_rights_gate_has_storage_path boolean;
BEGIN
  SELECT public = false, file_size_limit, allowed_mime_types
  INTO bucket_is_private, bucket_file_limit, bucket_mime_types
  FROM storage.buckets
  WHERE id = 'noir-media';

  IF bucket_is_private IS DISTINCT FROM true
    OR bucket_file_limit IS DISTINCT FROM 52428800
    OR NOT ('video/mp4' = ANY(bucket_mime_types))
    OR NOT ('audio/mpeg' = ANY(bucket_mime_types)) THEN
    RAISE EXCEPTION 'NOIR media bucket must be private, format-limited and capped at 50 MiB';
  END IF;

  SELECT c.relrowsecurity
  INTO storage_rls_enabled
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'storage' AND c.relname = 'objects';

  IF storage_rls_enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'storage.objects RLS must remain enabled';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'NOIR admin upload private media'
      AND cmd = 'INSERT'
      AND roles @> ARRAY['authenticated']::name[]
  ) INTO has_admin_upload_policy;

  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'NOIR admin delete private media'
      AND cmd = 'DELETE'
      AND roles @> ARRAY['authenticated']::name[]
  ) INTO has_admin_delete_policy;

  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'NOIR private media playback access'
      AND cmd = 'SELECT'
      AND roles @> ARRAY['anon']::name[]
      AND roles @> ARRAY['authenticated']::name[]
  ) INTO has_rights_gated_read_policy;

  IF has_admin_upload_policy IS DISTINCT FROM true
    OR has_admin_delete_policy IS DISTINCT FROM true
    OR has_rights_gated_read_policy IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'NOIR Storage upload, deletion and rights-gated read policies are incomplete';
  END IF;

  SELECT qual LIKE '%storage_path%'
  INTO anon_rights_gate_has_storage_path
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'movies'
    AND policyname = 'Catalog rights gate for anon';

  SELECT qual LIKE '%storage_path%'
  INTO member_rights_gate_has_storage_path
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'movies'
    AND policyname = 'Catalog rights gate for authenticated';

  IF anon_rights_gate_has_storage_path IS DISTINCT FROM true
    OR member_rights_gate_has_storage_path IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Movie table RLS must treat private Storage paths as playable media requiring verified rights';
  END IF;
END;
$private_storage_contract$;
SQL

echo "Complete migration chain, service-role least privilege, licence evidence, posters and RLS behavior tests passed."
