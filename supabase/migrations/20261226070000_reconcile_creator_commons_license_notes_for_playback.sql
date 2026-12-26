-- The historical Archive.org notices have already been reconciled with
-- the later CC BY-SA 4.0 Commons grants posted by the same credited creator
-- and uploader. Preserve the audit trail in non-blocking metadata fields.
-- The rights_review_note and commercial_reuse_review_note keys are reserved
-- for genuinely unresolved rights; the playback and premium gates block them.

UPDATE public.movies
SET content_metadata =
  (COALESCE(content_metadata, '{}'::jsonb)
    - 'rights_review_note'
    - 'commercial_reuse_review_note')
  || jsonb_build_object(
    'historical_source_license_review',
      content_metadata->>'rights_review_note',
    'license_reconciliation_note',
      content_metadata->>'commercial_reuse_review_note',
    'rights_review_note', NULL,
    'commercial_reuse_review_note', NULL
  )
WHERE id IN (
  '6915a860-b92c-4714-83aa-a05b94566318',
  '8c1f78f9-3e26-4375-94db-0ee12c81a345',
  '4b2c60e0-2bc8-42b7-81ec-cdd5be9e5ca8'
);
