begin;

-- Record whether a Resend email notification was sent for each consultation/contact request.
-- Column grants for anon/authenticated remain unchanged: visitors cannot set emailed_at or email_error,
-- and studio admins can only update status. Only service_role (Edge Function) writes email delivery fields.
alter table public.consultation_requests
  add column if not exists emailed_at timestamptz,
  add column if not exists email_error text;

-- Raise the CMS document JSONB payload cap to 1 MB so full-site page & service catalogue overrides
-- can be edited and published safely from the studio.
create or replace function public.cms_save(p_key text, p_content jsonb, p_publish boolean, p_expected timestamptz)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare previous timestamptz; changed timestamptz; link text;
begin
  if not public.cms_is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if p_key is null or p_key !~ '^[a-z][a-z0-9-]{0,63}$' or p_content is null or jsonb_typeof(p_content) <> 'object'
     or pg_column_size(p_content) > 1000000 then raise exception 'Invalid content'; end if;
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
revoke all on function public.cms_save(text,jsonb,boolean,timestamptz) from public, anon, authenticated;
grant execute on function public.cms_save(text,jsonb,boolean,timestamptz) to authenticated;

commit;
