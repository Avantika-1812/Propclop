alter table properties add column if not exists is_new_development boolean not null default false;

create index if not exists properties_new_development_idx on properties (is_new_development) where is_new_development = true;
