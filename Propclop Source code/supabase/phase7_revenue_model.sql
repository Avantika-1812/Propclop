alter table subscriptions drop constraint if exists subscriptions_plan_check;
alter table subscriptions add constraint subscriptions_plan_check
  check (plan in ('growth', 'scale'));

alter table properties add column if not exists boosted_until timestamptz;

create index if not exists properties_boosted_idx on properties (boosted_until) where boosted_until is not null;
