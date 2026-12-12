drop policy if exists "Catalog rights gate for anon" on public.movies;
drop policy if exists "Catalog rights gate for authenticated" on public.movies;
drop policy if exists "Playable media requires explicit commercial rights for anon" on public.movies;
drop policy if exists "Playable media requires explicit commercial rights for members" on public.movies;

create policy "Catalog rights gate for anon"
on public.movies
as restrictive
for select
to anon
using (
  (
    video_url is null
    and fallback_video_url is null
    and audio_url is null
    and (audio_tracks is null or audio_tracks = '[]'::jsonb)
    and nullif(btrim(content_metadata->>'external_embed_url'), '') is null
    and nullif(btrim(content_metadata->>'storage_path'), '') is null
  )
  or (
    content_metadata->>'commercial_reuse_permitted' = 'true'
    and nullif(btrim(content_metadata->>'commercial_reuse_basis'), '') is not null
    and nullif(btrim(content_metadata->>'license_basis'), '') is not null
    and (
      is_safe_public_https_evidence_url(content_metadata->>'license_url')
      or is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
      or is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
    )
    and (
      nullif(btrim(content_metadata->>'license_url'), '') is null
      or is_safe_public_https_evidence_url(content_metadata->>'license_url')
    )
    and (
      nullif(btrim(content_metadata->>'rights_evidence_url'), '') is null
      or is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
    )
    and (
      nullif(btrim(content_metadata->>'source_page_url'), '') is null
      or is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
    )
    and nullif(btrim(content_metadata->>'rights_review_note'), '') is null
    and nullif(btrim(content_metadata->>'commercial_reuse_review_note'), '') is null
  )
);

create policy "Catalog rights gate for authenticated"
on public.movies
as restrictive
for select
to authenticated
using (
  (select private.is_admin())
  or (
    (
      video_url is null
      and fallback_video_url is null
      and audio_url is null
      and (audio_tracks is null or audio_tracks = '[]'::jsonb)
      and nullif(btrim(content_metadata->>'external_embed_url'), '') is null
      and nullif(btrim(content_metadata->>'storage_path'), '') is null
    )
    or (
      content_metadata->>'commercial_reuse_permitted' = 'true'
      and nullif(btrim(content_metadata->>'commercial_reuse_basis'), '') is not null
      and nullif(btrim(content_metadata->>'license_basis'), '') is not null
      and (
        is_safe_public_https_evidence_url(content_metadata->>'license_url')
        or is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
        or is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
      )
      and (
        nullif(btrim(content_metadata->>'license_url'), '') is null
        or is_safe_public_https_evidence_url(content_metadata->>'license_url')
      )
      and (
        nullif(btrim(content_metadata->>'rights_evidence_url'), '') is null
        or is_safe_public_https_evidence_url(content_metadata->>'rights_evidence_url')
      )
      and (
        nullif(btrim(content_metadata->>'source_page_url'), '') is null
        or is_safe_public_https_evidence_url(content_metadata->>'source_page_url')
      )
      and nullif(btrim(content_metadata->>'rights_review_note'), '') is null
      and nullif(btrim(content_metadata->>'commercial_reuse_review_note'), '') is null
    )
  )
);
