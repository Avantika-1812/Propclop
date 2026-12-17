alter table properties add column if not exists listing_type text not null default 'sale'
  check (listing_type in ('sale', 'rent'));

create index if not exists properties_listing_type_idx on properties (listing_type);
