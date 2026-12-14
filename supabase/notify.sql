-- =========================================================================
-- Scarlet FX Studio — email the studio when a new custom request arrives.
-- Run once in Supabase → SQL Editor (after deploying the Edge Function
-- "notify-new-request"). Safe to run again.
--
-- The shared secret is NOT in this file. Store it once in the vault:
--   select vault.create_secret('<the secret>', 'notify_secret');
-- =========================================================================

create extension if not exists pg_net;

create or replace function public.notify_new_request()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret
  from vault.decrypted_secrets where name = 'notify_secret' limit 1;
  if secret is null then
    return new;
  end if;

  perform net.http_post(
    url := 'https://iykgswphcrbnthbmbvwr.supabase.co/functions/v1/notify-new-request',
    body := jsonb_build_object('record', to_jsonb(new)),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      -- public key (same as js/config.js); Supabase asks for it on every call
      'apikey', 'sb_publishable_xyJ2SNnv9czh8lf504SMuw_MU0lbGb8',
      'x-notify-secret', secret),
    timeout_milliseconds := 15000
  );
  return new;
exception when others then
  -- Never lose a client's request because the email could not be sent.
  return new;
end;
$$;

revoke all on function public.notify_new_request() from public, anon, authenticated;

drop trigger if exists custom_requests_notify on public.custom_requests;
create trigger custom_requests_notify
  after insert on public.custom_requests
  for each row execute function public.notify_new_request();
