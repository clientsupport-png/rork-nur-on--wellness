begin;

-- Requests sent from the public website: a consultation booking or a general question.
-- A visitor can only add a row. Only studio administrators can read one or mark it handled.
create table if not exists public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'consultation' check (kind in ('consultation','question')),
  interest text check (interest is null or interest in ('move','pause','expert-care','longevity','unsure')),
  name text not null check (name = btrim(name) and length(name) between 2 and 120),
  phone text not null check (phone ~ '^\+?[0-9][0-9 ().-]{6,18}$'),
  email text check (email is null or (length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+$')),
  time_preference text check (time_preference is null or time_preference in ('morning','afternoon','evening','flexible')),
  message text check (message is null or length(message) between 1 and 1200),
  whatsapp_updates boolean not null default false,
  page text check (page is null or length(page) between 1 and 200),
  status text not null default 'new' check (status in ('new','handled')),
  created_at timestamptz not null default now()
);
create index if not exists consultation_requests_recent on public.consultation_requests (created_at desc);

alter table public.consultation_requests enable row level security;
revoke all on public.consultation_requests from public, anon, authenticated;
-- Column grants keep a visitor from choosing the id, the status or the timestamp.
grant insert (kind, interest, name, phone, email, time_preference, message, whatsapp_updates, page)
  on public.consultation_requests to anon, authenticated;
grant select on public.consultation_requests to authenticated;
grant update (status) on public.consultation_requests to authenticated;
grant select, insert, update, delete on public.consultation_requests to service_role;

-- The form is public, so the table limits how fast it can fill: 240 requests an hour in all,
-- and six an hour from one phone number. The lock makes simultaneous requests count each other.
create or replace function public.consultation_requests_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  recent integer;
  same_phone integer;
begin
  perform pg_advisory_xact_lock(19502, 2);
  select count(*),
         count(*) filter (where regexp_replace(phone, '[^0-9]', '', 'g') = regexp_replace(new.phone, '[^0-9]', '', 'g'))
    into recent, same_phone
    from public.consultation_requests
   where created_at > now() - interval '1 hour';
  if recent >= 240 or same_phone >= 6 then
    raise exception 'Too many requests. Please try again later.' using errcode = '54000';
  end if;
  return new;
end;
$$;
revoke all on function public.consultation_requests_guard() from public, anon, authenticated;

drop trigger if exists consultation_requests_guard on public.consultation_requests;
create trigger consultation_requests_guard before insert on public.consultation_requests
  for each row execute function public.consultation_requests_guard();

drop policy if exists consultation_requests_send on public.consultation_requests;
create policy consultation_requests_send on public.consultation_requests
  for insert to anon, authenticated with check (true);
drop policy if exists consultation_requests_read on public.consultation_requests;
create policy consultation_requests_read on public.consultation_requests
  for select to authenticated using ((select public.cms_is_admin()));
drop policy if exists consultation_requests_handle on public.consultation_requests;
create policy consultation_requests_handle on public.consultation_requests
  for update to authenticated using ((select public.cms_is_admin())) with check ((select public.cms_is_admin()));

commit;
