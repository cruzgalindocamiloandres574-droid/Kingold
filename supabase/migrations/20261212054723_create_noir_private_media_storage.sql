insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'noir-media',
  'noir-media',
  false,
  52428800,
  array[
    'video/mp4',
    'video/webm',
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
    'audio/opus',
    'audio/wav',
    'audio/x-wav'
  ]::text[]
)
on conflict (id) do update
set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "NOIR admin upload private media" on storage.objects;
create policy "NOIR admin upload private media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'noir-media'
  and (storage.foldername(name))[1] = 'catalog'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  )
);

drop policy if exists "NOIR admin read private media" on storage.objects;
create policy "NOIR admin read private media"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'noir-media'
  and (storage.foldername(name))[1] = 'catalog'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  )
);

drop policy if exists "NOIR admin delete private media" on storage.objects;
create policy "NOIR admin delete private media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'noir-media'
  and (storage.foldername(name))[1] = 'catalog'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  )
);
