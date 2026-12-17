
create table if not exists financing_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  contact_id uuid references contacts(id) on delete set null,
  monthly_income integer not null,
  existing_emi integer not null default 0,
  loan_amount_requested integer not null,
  tenure_years integer not null default 20,
  interest_rate numeric not null default 8.5,
  max_eligible_loan integer not null,
  verdict text not null check (verdict in ('likely', 'unlikely')),
  created_at timestamptz default now()
);

alter table financing_checks enable row level security;

create policy "Users manage own financing checks" on financing_checks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
