alter table profiles add column if not exists trial_ends_at timestamptz default (now() + interval '14 days');

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan text not null check (plan in ('starter', 'pro')),
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  current_period_end timestamptz not null,
  razorpay_payment_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table subscriptions enable row level security;

-- Users can only READ their own subscription. Writes only happen via the
-- webhook, which uses the Supabase service_role key and bypasses RLS entirely —
-- so no insert/update policy is given to regular logged-in users on purpose.
create policy "Users view own subscription" on subscriptions
  for select using (auth.uid() = user_id);

create trigger subscriptions_updated_at before update on subscriptions
  for each row execute function set_updated_at();
