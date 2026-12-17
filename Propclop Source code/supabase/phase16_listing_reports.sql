
create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  reason text not null check (reason in ('sold_or_unavailable', 'wrong_details', 'suspected_fraud', 'duplicate', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  reporter_id uuid,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists listing_reports_open_idx on public.listing_reports (status, created_at);
create index if not exists listing_reports_property_idx on public.listing_reports (property_id, created_at desc);

alter table public.listing_reports enable row level security;

drop policy if exists "Anyone can report a listing" on public.listing_reports;
create policy "Anyone can report a listing" on public.listing_reports
  for insert with check (true);

drop policy if exists "Admins manage listing reports" on public.listing_reports;
create policy "Admins manage listing reports" on public.listing_reports
  for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- Reporters may only supply these three fields; status and reporter are set by the trigger.
revoke insert, update on public.listing_reports from anon, authenticated;
grant insert (property_id, reason, details) on public.listing_reports to anon, authenticated;
grant update (status) on public.listing_reports to authenticated; -- RLS limits this to admins

create or replace function public.listing_reports_prepare()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.reporter_id := auth.uid();
  new.status := 'open';
  if not exists (
    select 1 from properties
    where id = new.property_id and is_public = true and status = 'available' and verification_status = 'verified'
  ) then
    raise exception 'This listing is no longer live, so it can''t be reported.' using errcode = 'P0001';
  end if;
  -- Flood guard: a single listing can't be spammed with reports.
  if (select count(*) from listing_reports where property_id = new.property_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Thanks — this listing has already been reported several times and is being reviewed.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists listing_reports_prepare on public.listing_reports;
create trigger listing_reports_prepare before insert on public.listing_reports
  for each row execute function public.listing_reports_prepare();

notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- Admin: fix a user's account type.
--
-- Phase 12 stops users changing their own role (that was how
-- self-promotion to admin worked). Someone who picks the wrong
-- type at signup — a broker who chose "buyer" — had no way out.
-- Admins can now switch between broker / owner / buyer. Granting
-- admin is deliberately not possible here; do that in SQL.
-- ------------------------------------------------------------
create or replace function public.admin_set_role(target_user uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if new_role not in ('broker', 'owner', 'buyer') then
    raise exception 'Role must be broker, owner or buyer' using errcode = '22023';
  end if;
  if target_user = auth.uid() then
    raise exception 'You can''t change your own role' using errcode = '22023';
  end if;
  if exists (select 1 from profiles where id = target_user and role = 'admin') then
    raise exception 'Admin accounts can''t be changed here' using errcode = '22023';
  end if;
  update profiles set role = new_role where id = target_user;
end;
$$;

revoke all on function public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

notify pgrst, 'reload schema';
