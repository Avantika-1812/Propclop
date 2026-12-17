
create or replace function public.owner_listing_cap()
returns integer
language sql
immutable
as $$ select 5 $$;

create or replace function public.enforce_public_listing_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  lister_role text;
  user_plan text;
  listing_limit integer;
  current_count integer;
  becoming_live boolean;
begin

  becoming_live := new.is_public = true and new.status = 'available'
    and (tg_op = 'INSERT' or not (old.is_public = true and old.status = 'available'));

  if not becoming_live then
    return new;
  end if;

  select count(*) into current_count
  from properties
  where user_id = new.user_id
    and is_public = true
    and status = 'available'
    and id <> new.id;

  select role into lister_role from profiles where id = new.user_id;

  if lister_role is distinct from 'broker' then
    if current_count >= public.owner_listing_cap() then
      raise exception 'You can have up to % live listings at a time. Mark one as sold or rented, or contact propclop to list more.', public.owner_listing_cap()
        using errcode = 'P0001';
    end if;
    return new;
  end if;

  user_plan := public.get_user_plan(new.user_id);
  listing_limit := case user_plan when 'free' then 1 when 'growth' then 10 else null end;
  if listing_limit is not null and current_count >= listing_limit then
    raise exception 'Your % plan allows up to % live public listing(s). Upgrade for more, mark a listing sold, or boost one instead.', user_plan, listing_limit
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists properties_plan_limit on properties;
create trigger properties_plan_limit before insert or update on properties
  for each row execute function public.enforce_public_listing_limit();

-- ---------- Deals: Free = 5 active, now enforced on stage changes too ----------
create or replace function public.enforce_deal_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  becoming_active boolean;
begin
  becoming_active := new.stage not in ('closed', 'lost')
    and (tg_op = 'INSERT' or old.stage in ('closed', 'lost'));

  if becoming_active
     and public.get_user_plan(new.user_id) = 'free'
     and (select count(*) from deals
          where user_id = new.user_id
            and stage not in ('closed', 'lost')
            and id <> new.id) >= 5 then
    raise exception 'Free plan limit reached: up to 5 active deals. Upgrade to Growth for unlimited deals.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists deals_plan_limit on deals;
create trigger deals_plan_limit before insert or update on deals
  for each row execute function public.enforce_deal_limit();
