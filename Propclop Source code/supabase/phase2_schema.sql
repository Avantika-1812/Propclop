create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  role text not null default 'agent',
  created_at timestamptz default now()
);

alter table team_members enable row level security;

create policy "Users manage own team" on team_members
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table deals add column if not exists assigned_agent_id uuid references team_members(id) on delete set null;

create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  property_type text not null default 'apartment' check (property_type in ('apartment','villa','plot','commercial','other')),
  price integer not null,
  area_sqft integer,
  bedrooms integer,
  bathrooms integer,
  location text,
  amenities text,
  photo_urls text[] default '{}',
  status text not null default 'available' check (status in ('available','sold','rented')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table properties enable row level security;

create policy "Users manage own properties" on properties
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create trigger properties_updated_at before update on properties
  for each row execute function set_updated_at();

alter table deals add column if not exists property_id uuid references properties(id) on delete set null;

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  name text not null,
  status text not null default 'pending' check (status in ('pending','done')),
  file_url text,
  created_at timestamptz default now()
);

alter table documents enable row level security;

create policy "Users manage documents on own deals" on documents
  for all using (
    exists (select 1 from deals d where d.id = documents.deal_id and d.user_id = auth.uid())
  ) with check (
    exists (select 1 from deals d where d.id = documents.deal_id and d.user_id = auth.uid())
  );

insert into storage.buckets (id, name, public)
values ('property-photos', 'property-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('deal-documents', 'deal-documents', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload property photos"
  on storage.objects for insert
  with check (bucket_id = 'property-photos' and auth.role() = 'authenticated');

create policy "Anyone can view property photos"
  on storage.objects for select
  using (bucket_id = 'property-photos');

create policy "Authenticated users can delete own property photos"
  on storage.objects for delete
  using (bucket_id = 'property-photos' and auth.role() = 'authenticated');

create policy "Authenticated users can upload deal documents"
  on storage.objects for insert
  with check (bucket_id = 'deal-documents' and auth.role() = 'authenticated');

create policy "Anyone can view deal documents"
  on storage.objects for select
  using (bucket_id = 'deal-documents');

create policy "Authenticated users can delete own deal documents"
  on storage.objects for delete
  using (bucket_id = 'deal-documents' and auth.role() = 'authenticated');
