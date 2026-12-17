

revoke insert, update on public.profiles from anon, authenticated;
grant update (name, business_name, phone) on public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested text := new.raw_user_meta_data->>'role';
begin
  insert into public.profiles (id, name, business_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'business_name',
    new.raw_user_meta_data->>'phone',
    
    case when requested in ('broker', 'owner', 'buyer') then requested else 'broker' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;


-- ---------- 2. Listings: trust and money columns are server-only ----------

revoke insert, update on public.properties from anon, authenticated;

grant insert (
  user_id, title, description, property_type, listing_type, price, area_sqft,
  bedrooms, bathrooms, location, amenities, photo_urls, status, is_public, is_new_development
) on public.properties to authenticated;

grant update (
  title, description, property_type, listing_type, price, area_sqft,
  bedrooms, bathrooms, location, amenities, photo_urls, status, is_public, is_new_development
) on public.properties to authenticated;
-- Not granted, so never client-writable: verification_status,
-- verification_notes, boosted_until (set by the payment webhook with the
-- service role), listing_source (derived below), user_id on update.

create or replace function public.derive_listing_source()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.listing_source := case
    when (select role from profiles where id = new.user_id) = 'broker' then 'broker'
    else 'owner'
  end;
  return new;
end;
$$;

drop trigger if exists properties_derive_listing_source on properties;
create trigger properties_derive_listing_source before insert on properties
  for each row execute function public.derive_listing_source();

-- Bait-and-switch guard: once a listing has been reviewed (verified OR
-- rejected), changing what buyers actually see sends it back to the
-- queue. This also gives rejected listings a natural resubmission path:
-- fix the problem, save, and it's pending review again.
create or replace function public.requeue_on_material_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.is_admin(auth.uid())
     and old.verification_status <> 'pending'
     and (
       new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.price is distinct from old.price
       or new.photo_urls is distinct from old.photo_urls
       or new.location is distinct from old.location
       or new.property_type is distinct from old.property_type
       or new.listing_type is distinct from old.listing_type
       or new.area_sqft is distinct from old.area_sqft
       or new.bedrooms is distinct from old.bedrooms
       or new.bathrooms is distinct from old.bathrooms
     ) then
    new.verification_status := 'pending';
    new.verification_notes := null;
  end if;
  return new;
end;
$$;

drop trigger if exists properties_requeue_on_edit on properties;
create trigger properties_requeue_on_edit before update on properties
  for each row execute function public.requeue_on_material_edit();


create or replace function public.admin_set_verification(prop_id uuid, new_status text, notes text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if new_status not in ('pending', 'verified', 'rejected') then
    raise exception 'Invalid verification status: %', new_status;
  end if;
  update properties
     set verification_status = new_status,
         verification_notes = nullif(notes, '')
   where id = prop_id;
end;
$$;

revoke all on function public.admin_set_verification(uuid, text, text) from public, anon;
grant execute on function public.admin_set_verification(uuid, text, text) to authenticated;


-- ---------- 3. Leads: visitors supply contact details, nothing else ----------

revoke insert, update on public.leads from anon, authenticated;
grant insert (property_id, name, phone, email, message) on public.leads to anon, authenticated;
grant update (status, admin_notes, assigned_admin_id) on public.leads to authenticated;
-- (the existing RLS policy still limits UPDATE to admins)

create or replace function public.prepare_new_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin

  new.buyer_id := auth.uid();
  new.status := 'new';
  new.admin_notes := null;
  new.assigned_admin_id := null;

  if not exists (
    select 1 from properties
     where id = new.property_id
       and is_public = true
       and status = 'available'
       and verification_status = 'verified'
  ) then
    raise exception 'This listing is not accepting inquiries.' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from leads
     where property_id = new.property_id
       and phone = new.phone
       and created_at > now() - interval '24 hours'
  ) then
    raise exception 'You''ve already sent an inquiry about this home today — propclop will be in touch shortly.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists leads_prepare_new on leads;
create trigger leads_prepare_new before insert on leads
  for each row execute function public.prepare_new_lead();


-- ---------- 4. Storage: users can only touch their own folder ----------

drop policy if exists "Authenticated users can upload property photos" on storage.objects;
drop policy if exists "Anyone can view property photos" on storage.objects;
drop policy if exists "Authenticated users can delete own property photos" on storage.objects;

create policy "Owners upload own property photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'property-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Owners list own property photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'property-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Owners delete own property photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'property-photos' and (storage.foldername(name))[1] = auth.uid()::text);


update storage.buckets set public = false where id = 'deal-documents';

drop policy if exists "Authenticated users can upload deal documents" on storage.objects;
drop policy if exists "Anyone can view deal documents" on storage.objects;
drop policy if exists "Authenticated users can delete own deal documents" on storage.objects;

create policy "Owners upload own deal documents" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'deal-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Owners read own deal documents" on storage.objects
  for select to authenticated
  using (bucket_id = 'deal-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Owners replace own deal documents" on storage.objects
  for update to authenticated
  using (bucket_id = 'deal-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Owners delete own deal documents" on storage.objects
  for delete to authenticated
  using (bucket_id = 'deal-documents' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';
