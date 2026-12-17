

alter table public.profiles add column if not exists rera_number text;

-- Registration formats differ by state (e.g. A51900012345, PRM/KA/RERA/1251/310/AG/..),
-- so only enforce a sane length and character set, not a single pattern.
alter table public.profiles drop constraint if exists profiles_rera_number_format;
alter table public.profiles add constraint profiles_rera_number_format
  check (rera_number is null or (char_length(rera_number) between 5 and 60 and rera_number ~ '^[A-Za-z0-9/._ -]+$'));

-- Phase 12 limited profile edits to name, business_name and phone. Add rera_number.
grant update (rera_number) on public.profiles to authenticated;

notify pgrst, 'reload schema';
