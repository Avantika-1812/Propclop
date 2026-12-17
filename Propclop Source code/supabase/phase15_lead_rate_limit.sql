

create index if not exists leads_property_created_idx on public.leads (property_id, created_at desc);

create or replace function public.leads_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    select count(*) from leads
    where property_id = new.property_id
      and created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'This home is getting a lot of inquiries right now. Please try again in a little while.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists leads_rate_limit on public.leads;
create trigger leads_rate_limit before insert on public.leads
  for each row execute function public.leads_rate_limit();


update storage.buckets
set
  file_size_limit = 10 * 1024 * 1024,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/gif']
where id = 'property-photos';

-- Deal documents are private (phase 12); still cap size and keep to document/image types.
update storage.buckets
set
  file_size_limit = 20 * 1024 * 1024,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
where id = 'deal-documents';

create table if not exists public.processed_payments (
  payment_id text primary key,
  kind text not null,
  processed_at timestamptz not null default now()
);
alter table public.processed_payments enable row level security;
revoke all on public.processed_payments from anon, authenticated;
