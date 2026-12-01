grant select, update on table public.catalog_import_state to authenticated;

create policy "Admins read catalog import state"
on public.catalog_import_state
for select
to authenticated
using ((select private.is_admin()));

create policy "Admins update catalog import state"
on public.catalog_import_state
for update
to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));