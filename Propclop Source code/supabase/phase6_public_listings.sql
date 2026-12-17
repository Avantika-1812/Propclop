alter table properties add column if not exists is_public boolean not null default false;

drop policy if exists "Public can view public available properties" on properties;
create policy "Public can view public available properties" on properties
  for select using (is_public = true and status = 'available');

drop policy if exists "Public can view broker contact for public listings" on profiles;
create policy "Public can view broker contact for public listings" on profiles
  for select using (
    exists (
      select 1 from properties p
      where p.user_id = profiles.id and p.is_public = true and p.status = 'available'
    )
  );

create index if not exists properties_public_idx on properties (is_public, status) where is_public = true;

-- properties.user_id and profiles.id both reference auth.users(id), but
-- PostgREST's embedded-select syntax (e.g. `broker:profiles(name)`) needs
-- an actual foreign key between properties and profiles directly to
-- resolve the join — without it every public-portal query below fails
-- with PGRST200 ("Could not find a relationship between 'properties' and
-- 'profiles'"). Add it, guarded so re-running this file is safe.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'properties_user_id_profiles_fkey'
  ) then
    alter table properties
      add constraint properties_user_id_profiles_fkey
      foreign key (user_id) references profiles(id) on delete cascade;
  end if;
end $$;

notify pgrst, 'reload schema';
