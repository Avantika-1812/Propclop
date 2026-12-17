

alter table profiles add column if not exists role text not null default 'broker'
  check (role in ('broker', 'owner', 'buyer', 'admin'));


create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, business_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'business_name',
    new.raw_user_meta_data->>'phone',
    coalesce(new.raw_user_meta_data->>'role', 'broker')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profiles where id = uid and role = 'admin');
$$;


drop policy if exists "Admins can view all profiles" on profiles;
create policy "Admins can view all profiles" on profiles
  for select using (public.is_admin(auth.uid()));

-- ---------- Verified-listing gate ----------

alter table properties add column if not exists listing_source text not null default 'broker'
  check (listing_source in ('broker', 'owner'));
alter table properties add column if not exists verification_status text not null default 'pending'
  check (verification_status in ('pending', 'verified', 'rejected'));
alter table properties add column if not exists verification_notes text;



update properties set verification_status = 'verified' where is_public = true and verification_status = 'pending';


drop policy if exists "Public can view public available properties" on properties;
create policy "Public can view public available properties" on properties
  for select using (is_public = true and status = 'available' and verification_status = 'verified');

-- Admins can see and moderate every property regardless of status.
drop policy if exists "Admins can manage all properties" on properties;
create policy "Admins can manage all properties" on properties
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));


drop policy if exists "Public can view broker contact for public listings" on profiles;
create policy "Public can view broker contact for public listings" on profiles
  for select using (
    role = 'broker' and exists (
      select 1 from properties p
      where p.user_id = profiles.id
        and p.is_public = true
        and p.status = 'available'
        and p.verification_status = 'verified'
    )
  );



create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  buyer_id uuid references auth.users(id) on delete set null,
  name text not null,
  phone text not null,
  email text,
  message text,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'closed')),
  assigned_admin_id uuid references auth.users(id) on delete set null,
  admin_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table leads enable row level security;

drop policy if exists "Anyone can submit a lead" on leads;
create policy "Anyone can submit a lead" on leads
  for insert with check (true);

drop policy if exists "Buyers view own submitted leads" on leads;
create policy "Buyers view own submitted leads" on leads
  for select using (buyer_id is not null and buyer_id = auth.uid());

drop policy if exists "Admins manage all leads" on leads;
create policy "Admins manage all leads" on leads
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

create trigger leads_updated_at before update on leads
  for each row execute function set_updated_at();

create or replace function public.get_owner_lead_count(prop_id uuid)
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  owner_id uuid;
  result integer;
begin
  select user_id into owner_id from properties where id = prop_id;
  if owner_id is null or owner_id != auth.uid() then
    return 0;
  end if;
  select count(*) into result from leads where property_id = prop_id;
  return result;
end;
$$;

-- ---------- Saved listings (buyer accounts) ----------
create table if not exists saved_properties (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null references properties(id) on delete cascade,
  created_at timestamptz default now(),
  unique (buyer_id, property_id)
);

alter table saved_properties enable row level security;

drop policy if exists "Buyers manage own saved properties" on saved_properties;
create policy "Buyers manage own saved properties" on saved_properties
  for all using (auth.uid() = buyer_id) with check (auth.uid() = buyer_id);

create index if not exists leads_property_idx on leads (property_id);
create index if not exists leads_status_idx on leads (status) where status = 'new';
create index if not exists properties_verification_idx on properties (verification_status) where verification_status = 'pending';
