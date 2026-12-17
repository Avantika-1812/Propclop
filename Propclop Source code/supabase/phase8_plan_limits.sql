


create or replace function public.get_user_plan(uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select plan from subscriptions
     where user_id = uid and status = 'active' and current_period_end > now()
     limit 1),
    'free'
  );
$$;

-- ---------- Contacts: Free = 20 max, Growth/Scale = unlimited ----------
create or replace function public.enforce_contact_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.get_user_plan(new.user_id) = 'free' and
     (select count(*) from contacts where user_id = new.user_id) >= 20 then
    raise exception 'Free plan limit reached: up to 20 contacts. Upgrade to Growth for unlimited contacts.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists contacts_plan_limit on contacts;
create trigger contacts_plan_limit before insert on contacts
  for each row execute function public.enforce_contact_limit();

-- ---------- Deals: Free = 5 active (not closed/lost), Growth/Scale = unlimited ----------
create or replace function public.enforce_deal_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.get_user_plan(new.user_id) = 'free' and new.stage not in ('closed', 'lost') and
     (select count(*) from deals where user_id = new.user_id and stage not in ('closed', 'lost')) >= 5 then
    raise exception 'Free plan limit reached: up to 5 active deals. Upgrade to Growth for unlimited deals.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists deals_plan_limit on deals;
create trigger deals_plan_limit before insert on deals
  for each row execute function public.enforce_deal_limit();

-- ---------- Team seats: Free = 1, Growth = 3, Scale = unlimited ----------
create or replace function public.enforce_team_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_plan text;
  seat_limit integer;
  current_count integer;
begin
  user_plan := public.get_user_plan(new.user_id);
  seat_limit := case user_plan when 'free' then 1 when 'growth' then 3 else null end;
  if seat_limit is not null then
    select count(*) into current_count from team_members where user_id = new.user_id;
    if current_count >= seat_limit then
      raise exception 'Your % plan allows up to % team seat(s). Upgrade for more.', user_plan, seat_limit
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists team_members_plan_limit on team_members;
create trigger team_members_plan_limit before insert on team_members
  for each row execute function public.enforce_team_limit();

-- ---------- Public listings: Free = 1, Growth = 10, Scale = unlimited ----------
create or replace function public.enforce_public_listing_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_plan text;
  listing_limit integer;
  current_count integer;
begin
  if new.is_public = true and (tg_op = 'INSERT' or old.is_public is distinct from true) then
    user_plan := public.get_user_plan(new.user_id);
    listing_limit := case user_plan when 'free' then 1 when 'growth' then 10 else null end;
    if listing_limit is not null then
      select count(*) into current_count from properties where user_id = new.user_id and is_public = true;
      if current_count >= listing_limit then
        raise exception 'Your % plan allows up to % public listing(s). Upgrade for more, or boost a listing instead.', user_plan, listing_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists properties_plan_limit on properties;
create trigger properties_plan_limit before insert or update on properties
  for each row execute function public.enforce_public_listing_limit();
