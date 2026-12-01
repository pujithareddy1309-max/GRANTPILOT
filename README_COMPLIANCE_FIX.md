# GrantPilot compliance checklist fix

## What changed

- **Reset Checklist** now clears all five checks to `Pending` (0%).
- **Verify All** marks all five checks `Verified` (100%).
- Both bulk actions save all five rows to Supabase `public.compliance_checks`.
- Individual checkbox changes are saved and reverted in the interface if Supabase reports a save failure.
- Compliance initialization and saves now wait for the authenticated user's organisation to load; saves are no longer silently skipped by a shared `saving` flag.
- Refreshing the page reloads saved statuses from Supabase.

## Files replaced

- `grantpilot-compliance.js`
- `grantpilot_integrated_workspace.html`

All other project files are retained from the uploaded ZIP.

## Apply the update

1. Make a backup of your current extracted project folder.
2. Extract this ZIP.
3. Replace your current project folder contents with the contents of the `social welfare` folder in this ZIP (or copy the two replaced files above into your existing folder).
4. Keep your existing `auth-config.js` configuration unchanged.
5. Restart Live Server and sign in again.

## Supabase prerequisite

The unique index is required for the upsert operation. It was part of the earlier GrantPilot setup; the repeatable SQL is also included at `supabase/grantpilot_compliance_persistence.sql`.

In Supabase SQL Editor, run that SQL if you are unsure whether the index exists. Do not paste the filename/path into SQL Editor; open the `.sql` file and paste its contents.

Before exposing the app, run `supabase/grantpilot_security_policies.sql` in the Supabase SQL Editor. It enables RLS and limits `organizations`, `documents`, and `compliance_checks` to the authenticated owner. It also makes the `org-documents` bucket private and restricts object operations to paths under that owner's user and organization IDs. The migration expects document paths in the format used by `grantpilot-documents.js` and fails if the bucket does not exist.

This migration covers the organisation-scoped tables referenced by this app. If the deployed project has additional organisation-data tables, add and verify equivalent policies for them before deployment. Applying this file to the repository does not apply it to the live Supabase project.

## Verify the fix

1. Open Compliance Checker.
2. Click **Reset Checklist**. Expected result: 0%, all five unchecked.
3. Refresh the page. Expected result: still 0%, all five unchecked.
4. Check one item. Expected result: 20%.
5. Refresh. Expected result: that one item remains checked (20%).
6. Click **Verify All**. Expected result: 100%, all five checked.
7. Refresh. Expected result: still 100%.
8. In Supabase Table Editor, inspect `public.compliance_checks` for the current `organization_id`; there should be one row per `check_key`, with `status` set to `pending` or `verified` as appropriate.

A checked box is a manually recorded readiness status. It is not automatic validation that a certificate or other evidence is legally valid.
