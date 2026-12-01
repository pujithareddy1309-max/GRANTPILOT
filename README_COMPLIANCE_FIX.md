# Compliance checklist: setup and limitations

GrantPilot saves the compliance checklist to Supabase so a user's selections
persist across refreshes. The checklist currently has five manually updated
items. **Reset Checklist** marks them pending; **Verify All** marks them
verified; individual changes are saved as well.

## Database prerequisites

The app expects an existing `public.compliance_checks` table with at least:

- `organization_id`
- `check_key`
- `label`
- `status`
- `verified_at`

The table must reference the existing organisation records. The app upserts one
row per organisation and check key, so apply
[`supabase/grantpilot_compliance_persistence.sql`](supabase/grantpilot_compliance_persistence.sql)
to create the unique index required for that upsert.

For tenant isolation, create the `organizations`, `documents`, and
`compliance_checks` tables first, create the private `org-documents` bucket,
then run
[`supabase/grantpilot_security_policies.sql`](supabase/grantpilot_security_policies.sql)
in the Supabase SQL Editor. The security script enforces the current
owner-only model (`organizations.owner_id = auth.uid()`) and expects document
object paths to begin with the authenticated user's ID and organisation ID.
It does not create tables or run automatically when the repository is pushed.

If the deployed project contains other organisation-data tables, they need
separately reviewed RLS policies. The current model does not support multiple
users sharing an organisation. Verify the deployed policies and bucket
settings in Supabase after applying the SQL; the source files alone cannot
confirm live configuration.

## Manual verification

1. Sign in and save an organisation profile.
2. Open the compliance checker and mark one item verified.
3. Refresh and confirm the status remains saved.
4. Use **Reset Checklist**, refresh, and confirm the items remain pending.
5. Use **Verify All**, refresh, and confirm the items remain verified.
6. Test with a second account and confirm it cannot read or change the first
   account's organisation or compliance rows.

These statuses are user attestations only. GrantPilot does not inspect
certificates, validate their legal status, or provide compliance advice.
