insert into public.subscriptions (user_id, plan, status, current_period_end)
select id, 'scale', 'active', now() + interval '1 year'
from auth.users where email = 'ananya.rao.realty@gmail.com'
on conflict (user_id) do update
  set plan = 'scale', status = 'active', current_period_end = excluded.current_period_end;

-- 2. Featured listings (paid boosts), 14 days from now.
update public.properties set boosted_until = now() + interval '14 days'
where title in (
  'Sea Breeze Residency',
  'Skyline Residences 3BHK (new launch)',
  'Lake-view 2BHK in Hiranandani Gardens',
  'Furnished 3BHK in Koramangala 5th Block'
);

update public.properties p set created_at = now() - (v.days || ' days')::interval
from (values
  ('Sea Breeze Residency', 18), ('Palm Meadows Villa', 26), ('The Pune Greens', 21), ('Whispering Pines Bungalow', 34),
  ('Harmony Enclave Plot', 40), ('Lakeview Towers', 29), ('Shah Family Bungalow', 15),
  ('Lake-view 2BHK in Hiranandani Gardens', 2), ('Sea-facing 3BHK on Carter Road', 5), ('Compact 1BHK near Andheri Metro', 1),
  ('2BHK off 100 Feet Road, Indiranagar', 4), ('Furnished 3BHK in Koramangala 5th Block', 3), ('3BHK with clubhouse in Baner', 9),
  ('Grade-A office floor in BKC', 12), ('Hiranandani Estate 2BHK', 7), ('3BHK near the Financial District', 6),
  ('Skyline Residences 3BHK (new launch)', 1), ('Aranya Greens 2BHK (new launch)', 8), ('Residential plot near Navi Mumbai airport', 16),
  ('2BHK in Vastrapur, near the lake', 6), ('3BHK flat in Bodakdev', 10), ('Independent house in Gandhinagar Sector 21', 13),
  ('1BHK in Navrangpura', 1)
) as v(title, days)
where p.title = v.title;

update public.leads l set created_at = now() - v.age::interval
from (values
  ('Lakshmi Iyer', '40 minutes'), ('Deepak Rao', '3 hours'), ('Mohit Jain', '5 hours'), ('Priya Mehta', '30 hours'),
  ('Varun Nair', '2 days'), ('Ritu Agarwal', '1 day'), ('Ankit Shah', '3 days'), ('Kritika Joshi', '5 days'), ('Sana Sheikh', '9 days')
) as v(name, age)
where l.name = v.name and l.created_at > now() - interval '1 day';


do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'rera_number') then
    update public.profiles set rera_number = 'A51900012345'
    where id = (select id from auth.users where email = 'ananya.rao.realty@gmail.com');
  end if;
end $$;
