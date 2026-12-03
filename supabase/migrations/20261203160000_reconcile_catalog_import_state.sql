-- Forward-only reconciliation for projects where the historical admin-policy
-- migration (20261125021940) may already be recorded in the remote ledger.
-- Do not backdate this repair: it must run after the current migration set.
--
-- The table is preserved when present. Missing checkpoint columns are added
-- with safe defaults; invalid existing values or incompatible types fail closed.

CREATE TABLE IF NOT EXISTS public.catalog_import_state (
  source text PRIMARY KEY,
  next_offset bigint NOT NULL DEFAULT 0 CHECK (next_offset >= 0),
  completed boolean NOT NULL DEFAULT false,
  total_imported bigint NOT NULL DEFAULT 0 CHECK (total_imported >= 0),
  updated_at timestamptz
);

ALTER TABLE public.catalog_import_state
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS next_offset bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS total_imported bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz;

DO $reconcile$
DECLARE
  column_contract record;
  actual_type text;
  has_unique_source boolean;
BEGIN
  FOR column_contract IN
    SELECT *
    FROM (VALUES
      ('source', 'text'),
      ('next_offset', 'int8'),
      ('completed', 'bool'),
      ('total_imported', 'int8'),
      ('updated_at', 'timestamptz')
    ) AS expected(column_name, udt_name)
  LOOP
    SELECT c.udt_name
      INTO actual_type
    FROM information_schema.columns AS c
    WHERE c.table_schema = 'public'
      AND c.table_name = 'catalog_import_state'
      AND c.column_name = column_contract.column_name;

    IF column_contract.column_name IN ('next_offset', 'total_imported') THEN
      IF actual_type IS NULL OR actual_type NOT IN ('int4', 'int8') THEN
        RAISE EXCEPTION
          'public.catalog_import_state.% must have type integer or bigint, found %',
          column_contract.column_name,
          COALESCE(actual_type, '<missing>');
      END IF;
    ELSIF actual_type IS DISTINCT FROM column_contract.udt_name THEN
      RAISE EXCEPTION
        'public.catalog_import_state.% must have type %, found %',
        column_contract.column_name,
        column_contract.udt_name,
        COALESCE(actual_type, '<missing>');
    END IF;
  END LOOP;

  IF EXISTS (
    SELECT 1
    FROM public.catalog_import_state
    WHERE source IS NULL OR BTRIM(source) = ''
  ) THEN
    RAISE EXCEPTION
      'catalog_import_state contains a NULL/empty source; reconcile provider keys before applying this migration';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.catalog_import_state
    WHERE next_offset IS NULL OR next_offset < 0
       OR total_imported IS NULL OR total_imported < 0
       OR completed IS NULL
  ) THEN
    RAISE EXCEPTION
      'catalog_import_state contains invalid checkpoints; inspect rows before applying this migration';
  END IF;

  IF (SELECT udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'catalog_import_state'
        AND column_name = 'next_offset') = 'int4' THEN
    ALTER TABLE public.catalog_import_state
      ALTER COLUMN next_offset TYPE bigint
      USING next_offset::bigint;
  END IF;

  IF (SELECT udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'catalog_import_state'
        AND column_name = 'total_imported') = 'int4' THEN
    ALTER TABLE public.catalog_import_state
      ALTER COLUMN total_imported TYPE bigint
      USING total_imported::bigint;
  END IF;

  IF (SELECT udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'catalog_import_state'
        AND column_name = 'next_offset') = 'int4' THEN
    ALTER TABLE public.catalog_import_state
      ALTER COLUMN next_offset TYPE bigint
      USING next_offset::bigint;
  END IF;

  IF (SELECT udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'catalog_import_state'
        AND column_name = 'total_imported') = 'int4' THEN
    ALTER TABLE public.catalog_import_state
      ALTER COLUMN total_imported TYPE bigint
      USING total_imported::bigint;
  END IF;

  ALTER TABLE public.catalog_import_state
    ALTER COLUMN source SET NOT NULL,
    ALTER COLUMN next_offset SET DEFAULT 0,
    ALTER COLUMN next_offset SET NOT NULL,
    ALTER COLUMN completed SET DEFAULT false,
    ALTER COLUMN completed SET NOT NULL,
    ALTER COLUMN total_imported SET DEFAULT 0,
    ALTER COLUMN total_imported SET NOT NULL,
    ALTER COLUMN updated_at DROP NOT NULL;

  SELECT EXISTS (
    SELECT 1
    FROM pg_index AS i
    JOIN pg_attribute AS a
      ON a.attrelid = i.indrelid
     AND a.attname = 'source'
     AND a.attnum = ANY(i.indkey::smallint[])
    WHERE i.indrelid = 'public.catalog_import_state'::regclass
      AND i.indisunique
      AND i.indpred IS NULL
      AND i.indexprs IS NULL
      AND i.indnkeyatts = 1
      AND i.indkey::smallint[] = ARRAY[a.attnum]::smallint[]
  )
  INTO has_unique_source;

  IF has_unique_source IS DISTINCT FROM true THEN
    CREATE UNIQUE INDEX IF NOT EXISTS catalog_import_state_source_uidx
      ON public.catalog_import_state(source);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.catalog_import_state'::regclass
      AND conname = 'catalog_import_state_next_offset_check'
  ) THEN
    ALTER TABLE public.catalog_import_state
      ADD CONSTRAINT catalog_import_state_next_offset_check
      CHECK (next_offset >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.catalog_import_state'::regclass
      AND conname = 'catalog_import_state_total_imported_check'
  ) THEN
    ALTER TABLE public.catalog_import_state
      ADD CONSTRAINT catalog_import_state_total_imported_check
      CHECK (total_imported >= 0);
  END IF;
END;
$reconcile$;

COMMENT ON TABLE public.catalog_import_state IS
  'Durable, per-provider pagination checkpoints and short-lived import leases for the NOIR VAULT catalogue.';
COMMENT ON COLUMN public.catalog_import_state.updated_at IS
  'Temporary importer lease timestamp; NULL means no lease is currently held.';

ALTER TABLE public.catalog_import_state ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.catalog_import_state FROM PUBLIC, anon, authenticated;
-- Remove excess privileges that an earlier deployment may have granted via GRANT ALL.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.catalog_import_state FROM service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_import_state TO service_role;
GRANT SELECT, UPDATE ON TABLE public.catalog_import_state TO authenticated;

DROP POLICY IF EXISTS "Admins read catalog import state"
ON public.catalog_import_state;
CREATE POLICY "Admins read catalog import state"
ON public.catalog_import_state
FOR SELECT
TO authenticated
USING ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "Admins update catalog import state"
ON public.catalog_import_state;
CREATE POLICY "Admins update catalog import state"
ON public.catalog_import_state
FOR UPDATE
TO authenticated
USING ((SELECT private.is_admin()))
WITH CHECK ((SELECT private.is_admin()));

NOTIFY pgrst, 'reload schema';
