create or replace function private.can_read_noir_media(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (
      (select auth.uid()) is not null
      and (select private.is_admin())
      and (storage.foldername(object_name))[1] = 'catalog'
      and (storage.foldername(object_name))[2] = (select auth.uid())::text
    )
    or exists (
      select 1
      from public.movies m
      where m.content_metadata->>'storage_bucket' = 'noir-media'
        and m.content_metadata->>'storage_path' = object_name
        and m.published = true
        and m.status = 'available'
        and m.content_metadata->>'commercial_reuse_permitted' = 'true'
        and nullif(btrim(m.content_metadata->>'commercial_reuse_basis'), '') is not null
        and nullif(btrim(m.content_metadata->>'license_basis'), '') is not null
        and nullif(btrim(m.content_metadata->>'rights_review_note'), '') is null
        and nullif(btrim(m.content_metadata->>'commercial_reuse_review_note'), '') is null
        and (
          nullif(btrim(m.content_metadata->>'license_url'), '') like 'https://%'
          or nullif(btrim(m.content_metadata->>'rights_evidence_url'), '') like 'https://%'
          or nullif(btrim(m.content_metadata->>'source_page_url'), '') like 'https://%'
        )
        and (
          m.requires_premium = false
          or (
            (select auth.uid()) is not null
            and exists (
              select 1
              from public.subscriptions s
              where s.user_id = (select auth.uid())
                and s.status in ('active', 'trialing')
                and s.current_period_end > now()
            )
          )
        )
    );
$$;

revoke all on function private.can_read_noir_media(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.can_read_noir_media(text) to anon, authenticated;

drop policy if exists "NOIR admin read private media" on storage.objects;
drop policy if exists "NOIR private media playback access" on storage.objects;
create policy "NOIR private media playback access"
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'noir-media'
  and (select private.can_read_noir_media(name))
);
