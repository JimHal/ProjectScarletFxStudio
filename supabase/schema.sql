-- =========================================================================
-- Scarlet FX Studio — database setup (Supabase)
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- It is safe to run again (it drops and recreates the policies).
-- =========================================================================

grant usage on schema public to anon, authenticated;

-- ---------- Profiles: one row per account ----------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text not null default '' check (char_length(full_name) <= 200),
  phone       text not null default '' check (char_length(phone) <= 50),
  role        text not null default 'client' check (role in ('client', 'admin')),
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- True when the signed-in user is the studio admin.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 200))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep the email in profiles in step if a user changes it.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- Clients may read and edit only their own name and phone. Nobody can change
-- their own role from the website.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------- Custom order requests ---------------------------------------

create table if not exists public.custom_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid default auth.uid() references auth.users (id) on delete set null,
  client_type  text not null check (client_type in ('production', 'cosplay', 'hobby')),
  name         text not null check (char_length(name) between 1 and 200),
  email        text not null check (char_length(email) between 3 and 320),
  piece_type   text not null check (piece_type in ('prosthetic', 'hair', 'fx', 'full', 'other')),
  needed_by    date,
  message      text not null check (char_length(message) between 1 and 5000),
  product_id   text check (char_length(product_id) <= 200),
  photos       text[] not null default '{}' check (cardinality(photos) <= 10),
  status       text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  admin_note   text not null default '' check (char_length(admin_note) <= 5000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists custom_requests_user_idx on public.custom_requests (user_id);
create index if not exists custom_requests_status_idx on public.custom_requests (status, created_at desc);

alter table public.custom_requests enable row level security;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;

drop trigger if exists custom_requests_touch on public.custom_requests;
create trigger custom_requests_touch
  before update on public.custom_requests
  for each row execute function public.touch_updated_at();

-- Anyone (guest or signed in) can send a request. user_id, status and
-- admin_note always take their defaults: they cannot be set from the website.
revoke all on public.custom_requests from anon, authenticated;
grant insert (id, client_type, name, email, piece_type, needed_by, message, product_id, photos)
  on public.custom_requests to anon, authenticated;
grant select, delete on public.custom_requests to authenticated;
grant update (status, admin_note) on public.custom_requests to authenticated;

drop policy if exists "requests: anyone can send" on public.custom_requests;
create policy "requests: anyone can send" on public.custom_requests
  for insert to anon, authenticated
  with check (user_id is not distinct from auth.uid());

drop policy if exists "requests: read own or admin" on public.custom_requests;
create policy "requests: read own or admin" on public.custom_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "requests: admin updates" on public.custom_requests;
create policy "requests: admin updates" on public.custom_requests
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "requests: admin deletes" on public.custom_requests;
create policy "requests: admin deletes" on public.custom_requests
  for delete to authenticated
  using (public.is_admin());

-- ---------- Reference photos (private storage) --------------------------
-- Files are stored as  <user id or "guest">/<request id>/<file name>.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-photos', 'request-photos', false, 10485760, array['image/*'])
on conflict (id) do update
  set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/*'];

drop policy if exists "request photos: upload" on storage.objects;
create policy "request photos: upload" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'request-photos'
    and (storage.foldername(name))[1] = coalesce(auth.uid()::text, 'guest')
  );

drop policy if exists "request photos: read own or admin" on storage.objects;
create policy "request photos: read own or admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'request-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

drop policy if exists "request photos: admin deletes" on storage.objects;
create policy "request photos: admin deletes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'request-photos' and public.is_admin());

-- =========================================================================
-- MAKE YOURSELF ADMIN
-- 1) Create your account on the website (My Profile → Create account) and
--    confirm your email.
-- 2) Then run this line (with your email) in the SQL Editor:
--
--    update public.profiles set role = 'admin' where email = 'scarletfxstudio@gmail.com';
-- =========================================================================
