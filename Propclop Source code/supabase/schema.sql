
create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  business_name text,
  phone text,
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Users can view own profile" on profiles
  for select using (auth.uid() = id);
create policy "Users can insert own profile" on profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile" on profiles
  for update using (auth.uid() = id);

-- ---------- CONTACTS ----------
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  type text not null check (type in ('buyer', 'seller', 'investor')),
  budget_min integer,
  budget_max integer,
  preferred_areas text,
  requirements text,
  status text not null default 'active' check (status in ('active', 'stale', 'closed')),
  last_contacted timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table contacts enable row level security;

create policy "Users manage own contacts" on contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- NOTES (per contact) ----------
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

alter table notes enable row level security;

create policy "Users manage notes on own contacts" on notes
  for all using (
    exists (select 1 from contacts c where c.id = notes.contact_id and c.user_id = auth.uid())
  ) with check (
    exists (select 1 from contacts c where c.id = notes.contact_id and c.user_id = auth.uid())
  );

-- ---------- DEALS ----------
create table if not exists deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  property_name text not null,
  property_value integer not null,
  stage text not null default 'inquiry' check (stage in ('inquiry','site_visit','negotiation','closing','closed','lost')),
  commission_percent numeric not null default 2,
  expected_commission integer not null default 0,
  expected_close_date timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table deals enable row level security;

create policy "Users manage own deals" on deals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- ACTIVITY LOGS (per deal) ----------
create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  message text not null,
  created_at timestamptz default now()
);

alter table activity_logs enable row level security;

create policy "Users manage activity on own deals" on activity_logs
  for all using (
    exists (select 1 from deals d where d.id = activity_logs.deal_id and d.user_id = auth.uid())
  ) with check (
    exists (select 1 from deals d where d.id = activity_logs.deal_id and d.user_id = auth.uid())
  );

-- ---------- PAYMENTS ----------
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  amount integer not null,
  type text not null check (type in ('advance','partial','full')),
  status text not null default 'pending' check (status in ('pending','received')),
  due_date timestamptz,
  received_date timestamptz,
  paid_by text,
  notes text,
  created_at timestamptz default now()
);

alter table payments enable row level security;

create policy "Users manage own payments" on payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Keep updated_at fresh ----------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger contacts_updated_at before update on contacts
  for each row execute function set_updated_at();
create trigger deals_updated_at before update on deals
  for each row execute function set_updated_at();
