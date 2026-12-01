-- Tenant isolation for the tables and bucket used by GrantPilot.
-- The current app model assigns each organization to one auth.users row
-- through organizations.owner_id.

begin;

alter table public.organizations enable row level security;
alter table public.documents enable row level security;
alter table public.compliance_checks enable row level security;
alter table storage.objects enable row level security;

do $$
begin
  if not exists (
    select 1
    from storage.buckets
    where id = 'org-documents'
  ) then
    raise exception 'Create the org-documents Storage bucket before applying this migration.';
  end if;

  update storage.buckets
  set public = false
  where id = 'org-documents';
end;
$$;

drop policy if exists grantpilot_organizations_tenant_guard
  on public.organizations;
drop policy if exists grantpilot_organizations_owner_access
  on public.organizations;

create policy grantpilot_organizations_tenant_guard
  on public.organizations
  as restrictive
  for all
  to public
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy grantpilot_organizations_owner_access
  on public.organizations
  as permissive
  for all
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists grantpilot_documents_tenant_guard
  on public.documents;
drop policy if exists grantpilot_documents_owner_access
  on public.documents;

create policy grantpilot_documents_tenant_guard
  on public.documents
  as restrictive
  for all
  to public
  using (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and split_part(storage_path, '/', 2) = organization_id::text
    and split_part(storage_path, '/', 3) <> ''
  )
  with check (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and split_part(storage_path, '/', 2) = organization_id::text
    and split_part(storage_path, '/', 3) <> ''
  );

create policy grantpilot_documents_owner_access
  on public.documents
  as permissive
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and split_part(storage_path, '/', 2) = organization_id::text
    and split_part(storage_path, '/', 3) <> ''
  )
  with check (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and split_part(storage_path, '/', 2) = organization_id::text
    and split_part(storage_path, '/', 3) <> ''
  );

drop policy if exists grantpilot_compliance_checks_tenant_guard
  on public.compliance_checks;
drop policy if exists grantpilot_compliance_checks_owner_access
  on public.compliance_checks;

create policy grantpilot_compliance_checks_tenant_guard
  on public.compliance_checks
  as restrictive
  for all
  to public
  using (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
  );

create policy grantpilot_compliance_checks_owner_access
  on public.compliance_checks
  as permissive
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.organizations as org
      where org.id = organization_id
        and org.owner_id = (select auth.uid())
    )
  );

drop policy if exists grantpilot_org_documents_tenant_guard
  on storage.objects;
drop policy if exists grantpilot_org_documents_owner_access
  on storage.objects;

create policy grantpilot_org_documents_tenant_guard
  on storage.objects
  as restrictive
  for all
  to public
  using (
    bucket_id <> 'org-documents'
    or (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and exists (
        select 1
        from public.organizations as org
        where org.id::text = (storage.foldername(name))[2]
          and org.owner_id = (select auth.uid())
      )
    )
  )
  with check (
    bucket_id <> 'org-documents'
    or (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and exists (
        select 1
        from public.organizations as org
        where org.id::text = (storage.foldername(name))[2]
          and org.owner_id = (select auth.uid())
      )
    )
  );

create policy grantpilot_org_documents_owner_access
  on storage.objects
  as permissive
  for all
  to authenticated
  using (
    bucket_id = 'org-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.organizations as org
      where org.id::text = (storage.foldername(name))[2]
        and org.owner_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'org-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
      from public.organizations as org
      where org.id::text = (storage.foldername(name))[2]
        and org.owner_id = (select auth.uid())
    )
  );

commit;
