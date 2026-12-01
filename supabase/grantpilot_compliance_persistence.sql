-- GrantPilot compliance persistence prerequisite
-- The application upserts one compliance row per organisation and check.
-- This index is safe to run repeatedly. If it already exists, no change is made.

create unique index if not exists compliance_checks_org_check_key_unique
on public.compliance_checks (organization_id, check_key);
