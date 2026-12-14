-- =========================================================================
-- Scarlet FX Studio — products managed from the admin page.
-- Run once in Supabase → SQL Editor (after schema.sql). Safe to run again.
-- =========================================================================

create table if not exists public.products (
  id          text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 80),
  name        text not null check (char_length(name) between 1 and 200),
  category    text not null check (char_length(category) between 1 and 50),
  price       numeric(10, 2) check (price is null or price >= 0),   -- null = "Price on request"
  summary     text not null default '' check (char_length(summary) <= 1000),
  details     text[] not null default '{}' check (cardinality(details) <= 30),
  audience    text[] not null default '{}' check (cardinality(audience) <= 10),
  photos      text[] not null default '{}' check (cardinality(photos) <= 12),  -- first = main photo
  published   boolean not null default true,                          -- false = hidden from the shop
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_shop_idx on public.products (published, created_at desc);

alter table public.products enable row level security;

drop trigger if exists products_touch on public.products;
create trigger products_touch
  before update on public.products
  for each row execute function public.touch_updated_at();

-- Everyone can see published products; only the admin can see hidden ones
-- and add, change or delete products.
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

drop policy if exists "products: read published or admin" on public.products;
create policy "products: read published or admin" on public.products
  for select to anon, authenticated
  using (published or public.is_admin());

drop policy if exists "products: admin inserts" on public.products;
create policy "products: admin inserts" on public.products
  for insert to authenticated with check (public.is_admin());

drop policy if exists "products: admin updates" on public.products;
create policy "products: admin updates" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products: admin deletes" on public.products;
create policy "products: admin deletes" on public.products
  for delete to authenticated using (public.is_admin());

-- ---------- Product photos (public: anyone can view, only admin changes) ---
-- Files are stored as  <product id>/<file name>.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 10485760, array['image/*'])
on conflict (id) do update
  set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/*'];

drop policy if exists "product photos: admin reads" on storage.objects;
create policy "product photos: admin reads" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-photos' and public.is_admin());

drop policy if exists "product photos: admin uploads" on storage.objects;
create policy "product photos: admin uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-photos' and public.is_admin());

drop policy if exists "product photos: admin deletes" on storage.objects;
create policy "product photos: admin deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-photos' and public.is_admin());

-- ---------- Starting products (the same examples the site shows now) -----
-- Edit or delete them from the admin page. Running this file again never
-- changes your edits, but it would bring back example products you deleted.

insert into public.products (id, name, category, summary, details, audience, created_at) values
  ('aged-brow-appliance', 'Aged Brow Appliance', 'prosthetics',
   'Encapsulated silicone forehead piece with sculpted age lines.',
   array['Platinum silicone, encapsulated', 'Fine blending edges', 'Pre-painted or unpainted'],
   array['Production', 'Cosplay'], now() - interval '1 minute'),
  ('elf-ear-tips', 'Elven Ear Tips', 'prosthetics',
   'Lightweight ear tips, available in several lengths and skin tones.',
   array['Foam latex or silicone', 'Reusable with care', 'Several sizes'],
   array['Cosplay', 'Personal Project'], now() - interval '2 minutes'),
  ('scar-transfer-set', 'Scar & Wound Transfer Set', 'prosthetics',
   'Ready-to-apply transfers for scars, cuts and burns.',
   array['Bondo / silicone transfers', 'Quick application', 'Set of assorted pieces'],
   array['Production', 'Personal Project'], now() - interval '3 minutes'),
  ('character-nose', 'Character Nose', 'prosthetics',
   'Sculpted nose appliance for character and period looks.',
   array['Gelatine or silicone', 'Custom sculpt available'],
   array['Production', 'Cosplay'], now() - interval '4 minutes'),
  ('lace-front-wig', 'Hand-Tied Lace Front Wig', 'hair',
   'Hand-knotted lace front, styled to your character or period.',
   array['Human or synthetic hair', 'Swiss lace front', 'Cut & styled to order'],
   array['Production', 'Cosplay'], now() - interval '5 minutes'),
  ('full-beard', 'Full Beard on Lace', 'hair',
   'Ventilated beard piece for a natural, camera-ready finish.',
   array['Yak / human hair blend', 'Ventilated on lace', 'Colour matched'],
   array['Production'], now() - interval '6 minutes'),
  ('moustache-set', 'Moustache Set', 'hair',
   'A set of ventilated moustaches in a range of shapes.',
   array['Ventilated on lace', 'Reusable'],
   array['Production', 'Cosplay', 'Personal Project'], now() - interval '7 minutes'),
  ('eyebrow-pieces', 'Eyebrow Pieces', 'hair',
   'Fine ventilated brows for ageing or character work.',
   array['Fine lace', 'Colour matched'],
   array['Production', 'Cosplay'], now() - interval '8 minutes')
on conflict (id) do nothing;
