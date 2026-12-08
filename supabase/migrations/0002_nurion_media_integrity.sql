begin;

-- Operator provisioning is explicit; editor and anonymous roles never get this permission.
grant select, insert, delete on public.cms_admins to service_role;

-- The Storage API creates the object first. A metadata row may only describe an existing object with
-- the expected image/video family. This also keeps published snapshots from selecting fictitious uploads.
create or replace function public.cms_media_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(19502, 1);
  if new.path is not null and (
    (new.path like 'images/%' and new.mime_type not like 'image/%') or
    (new.path like 'videos/%' and new.mime_type not in ('video/mp4','video/webm')) or
    not exists (select 1 from storage.objects where bucket_id = 'cms-media' and name = new.path
      and metadata ->> 'mimetype' = new.mime_type and (metadata ->> 'size')::bigint = new.byte_size)
  ) then
    raise exception 'Media metadata does not match an uploaded file';
  end if;
  insert into public.cms_activity(actor,action,subject) values (auth.uid(),'Added media',new.name);
  return new;
end;
$$;

commit;
