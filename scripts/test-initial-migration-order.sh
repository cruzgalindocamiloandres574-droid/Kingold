#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL must point to a disposable PostgreSQL server}"
command -v createdb >/dev/null 2>&1 || { echo "createdb is required" >&2; exit 1; }
command -v dropdb >/dev/null 2>&1 || { echo "dropdb is required" >&2; exit 1; }
command -v psql >/dev/null 2>&1 || { echo "psql is required" >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "node is required" >&2; exit 1; }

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
# contracts needed to execute the initial repository migration sequence.
psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END;
$roles$;

CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $function$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$function$;
SQL

# Supabase applies migrations in lexical filename order. The legacy 002
# migration creates subscriptions before the timestamped initial schema.
for migration in \
  supabase/migrations/002_subscriptions.sql \
  supabase/migrations/20261124012624_noir_vault_initial_schema.sql \
  supabase/migrations/20261124012629_create_subscriptions_table.sql \
  supabase/migrations/20261124195316_noir_catalog_metadata_and_admin_policies.sql \
  supabase/migrations/20261124195503_grant_catalog_admin_writes.sql \
  supabase/migrations/20261124195545_optimize_subscription_policies_and_indexes.sql
do
  psql "$test_database_url" -v ON_ERROR_STOP=1 -f "$migration"
done

psql "$test_database_url" -v ON_ERROR_STOP=1 <<'SQL'
DO $assertions$
DECLARE
  column_count integer;
  policy_count integer;
  has_rls boolean;
  has_updated_at boolean;
  has_old_index boolean;
  has_watch_progress_index boolean;
BEGIN
  SELECT count(*)
    INTO column_count
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'subscriptions'
    AND column_name IN (
      'id',
      'user_id',
      'stripe_customer_id',
      'stripe_subscription_id',
      'status',
      'current_period_end',
      'created_at',
      'updated_at'
    );

  IF column_count <> 8 THEN
    RAISE EXCEPTION 'Expected all 8 subscription columns, received %', column_count;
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

  SELECT c.relrowsecurity
    INTO has_rls
  FROM pg_class AS c
  JOIN pg_namespace AS n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'subscriptions';

  IF has_rls IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Subscriptions RLS must remain enabled after initial migrations';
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

  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'watch_progress_movie_id_idx'
  )
  INTO has_watch_progress_index;

  IF has_watch_progress_index IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'The watch-progress movie index should exist';
  END IF;
END;
$assertions$;
SQL

echo "Initial migration ordering and schema reconciliation tests passed."
