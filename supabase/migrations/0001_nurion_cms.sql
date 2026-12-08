begin;

create table if not exists public.cms_admins (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.cms_documents (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9-]{0,63}$'),
  draft jsonb not null check (jsonb_typeof(draft) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.cms_published (
  id uuid primary key default gen_random_uuid(),
  key text not null unique references public.cms_documents(key),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  published_at timestamptz not null default now()
);
create table if not exists public.cms_media (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 250),
  path text unique check (path is null or path ~ '^(images|videos)/[0-9a-f-]+\.(webp|jpg|png|avif|gif|mp4|webm)$'),
  url text not null unique check (length(url) <= 4096),
  mime_type text not null check (mime_type in ('image/webp','image/jpeg','image/png','image/avif','image/gif','video/mp4','video/webm','video/external')),
  byte_size bigint check (byte_size between 0 and 52428800),
  deleting boolean not null default false,
  created_at timestamptz not null default now(),
  check ((path is null and mime_type = 'video/external' and url ~ '^https://') or
    (path is not null and url = 'cms-media:' || path and mime_type <> 'video/external'))
);
create table if not exists public.cms_activity (
  id uuid primary key default gen_random_uuid(),
  actor uuid references auth.users(id) on delete set null,
  action text not null,
  subject text not null,
  created_at timestamptz not null default now()
);
create index if not exists cms_activity_recent on public.cms_activity (created_at desc);

alter table public.cms_admins enable row level security;
alter table public.cms_documents enable row level security;
alter table public.cms_published enable row level security;
alter table public.cms_media enable row level security;
alter table public.cms_activity enable row level security;
revoke all on public.cms_admins, public.cms_documents, public.cms_published, public.cms_media, public.cms_activity from public, anon, authenticated;
grant select on public.cms_published to anon, authenticated;
grant select on public.cms_documents, public.cms_activity, public.cms_media to authenticated;
grant insert (name, path, url, mime_type, byte_size) on public.cms_media to authenticated;

create or replace function public.cms_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cms_admins where id = (select auth.uid()));
$$;
revoke all on function public.cms_is_admin() from public, anon, authenticated;
grant execute on function public.cms_is_admin() to authenticated;

create policy cms_live_read on public.cms_published for select to anon, authenticated using (true);
create policy cms_draft_read on public.cms_documents for select to authenticated using ((select public.cms_is_admin()));
create policy cms_activity_read on public.cms_activity for select to authenticated using ((select public.cms_is_admin()));
create policy cms_media_read on public.cms_media for select to authenticated using ((select public.cms_is_admin()));
create policy cms_media_create on public.cms_media for insert to authenticated with check ((select public.cms_is_admin()) and not deleting);

create or replace function public.cms_references(payload jsonb, target text) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_path_exists(payload, '$.** ? (@ == $target)', jsonb_build_object('target', target));
$$;
revoke all on function public.cms_references(jsonb,text) from public, anon, authenticated;

create or replace function public.cms_save(p_key text, p_content jsonb, p_publish boolean, p_expected timestamptz)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare previous timestamptz; changed timestamptz; link text;
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if p_key is null or p_key !~ '^[a-z][a-z0-9-]{0,63}$' or p_content is null or jsonb_typeof(p_content) <> 'object'
     or pg_column_size(p_content) > 250000 then raise exception 'Invalid content'; end if;
  perform pg_advisory_xact_lock(19502, 1);
  select updated_at into previous from public.cms_documents where key = p_key;
  if previous is distinct from p_expected then raise exception 'This content changed in another session. Reload before saving.' using errcode = '40001'; end if;
  for link in select distinct value #>> '{}' from jsonb_path_query(p_content, '$.** ? (@.type() == "string")') as value
    where value #>> '{}' like 'cms-media:%' loop
    if not exists (select 1 from public.cms_media where url = link and not deleting) then
      raise exception 'A selected media file is missing or being deleted. Replace it before saving.';
    end if;
  end loop;
  if exists (select 1 from public.cms_media m where m.deleting and public.cms_references(p_content, m.url)) then
    raise exception 'A selected media item is being deleted. Replace it before saving.';
  end if;
  changed := clock_timestamp();
  insert into public.cms_documents(key,draft,updated_at) values (p_key,p_content,changed)
    on conflict (key) do update set draft = excluded.draft, updated_at = excluded.updated_at;
  if p_publish then
    insert into public.cms_published(key,content,published_at) values (p_key,p_content,changed)
      on conflict (key) do update set content = excluded.content, published_at = excluded.published_at;
  end if;
  insert into public.cms_activity(actor,action,subject) values (auth.uid(), case when p_publish then 'Published' else 'Saved draft' end, p_key);
  return changed;
end;
$$;
create or replace function public.cms_discard(p_key text, p_expected timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare previous timestamptz; live jsonb;
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(19502, 1);
  select updated_at into previous from public.cms_documents where key = p_key;
  if previous is distinct from p_expected then raise exception 'This content changed in another session. Reload before discarding.' using errcode = '40001'; end if;
  if previous is null then return; end if;
  select content into live from public.cms_published where key = p_key;
  if live is null then delete from public.cms_documents where key = p_key;
  else update public.cms_documents set draft = live, updated_at = clock_timestamp() where key = p_key;
  end if;
  insert into public.cms_activity(actor,action,subject) values (auth.uid(),'Discarded draft',p_key);
end;
$$;

create or replace function public.cms_delete_media(p_id uuid, p_finish boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare item public.cms_media;
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(19502, 1);
  select * into item from public.cms_media where id = p_id;
  if not found then return; end if;
  if exists (select 1 from public.cms_documents where public.cms_references(draft,item.url))
     or exists (select 1 from public.cms_published where public.cms_references(content,item.url)) then
    raise exception 'This media is in use by a saved draft or the live website. Replace the reference and publish the change first.';
  end if;
  if p_finish then
    if not item.deleting or exists (select 1 from storage.objects where bucket_id = 'cms-media' and name = item.path) then
      raise exception 'The file has not been removed from storage';
    end if;
    delete from public.cms_media where id = p_id;
    insert into public.cms_activity(actor,action,subject) values (auth.uid(),'Deleted media',item.name);
  else
    update public.cms_media set deleting = true where id = p_id;
  end if;
end;
$$;
revoke all on function public.cms_save(text,jsonb,boolean,timestamptz), public.cms_discard(text,timestamptz), public.cms_delete_media(uuid,boolean) from public, anon, authenticated;
grant execute on function public.cms_save(text,jsonb,boolean,timestamptz), public.cms_discard(text,timestamptz), public.cms_delete_media(uuid,boolean) to authenticated;

create or replace function public.cms_media_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.cms_activity(actor,action,subject) values (auth.uid(),'Added media',new.name);
  return new;
end;
$$;
revoke all on function public.cms_media_added() from public, anon, authenticated;
create trigger cms_media_added after insert on public.cms_media for each row execute function public.cms_media_added();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('cms-media','cms-media',false,52428800,array['image/webp','image/jpeg','image/png','image/avif','image/gif','video/mp4','video/webm'])
on conflict (id) do nothing;

create or replace function public.cms_live_asset(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cms_published where public.cms_references(content,'cms-media:' || p_path));
$$;
revoke all on function public.cms_live_asset(text) from public, anon, authenticated;
grant execute on function public.cms_live_asset(text) to anon, authenticated;
create policy cms_asset_live on storage.objects for select to anon, authenticated
  using (bucket_id = 'cms-media' and public.cms_live_asset(name));
create policy cms_asset_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'cms-media' and (select public.cms_is_admin()));
create policy cms_asset_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'cms-media' and (select public.cms_is_admin()) and
    name ~ '^(images|videos)/[0-9a-f-]+\.(webp|jpg|png|avif|gif|mp4|webm)$');
create policy cms_asset_delete on storage.objects for delete to authenticated
  using (bucket_id = 'cms-media' and (select public.cms_is_admin()) and
    not exists (select 1 from public.cms_media where path = storage.objects.name and not deleting));

commit;
