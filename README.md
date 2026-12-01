# GrantPilot

GrantPilot is a browser-based workspace prototype for non-profits managing
grant opportunities, organisation profiles, statutory documents, compliance
checklists, and proposal drafts.

## What is implemented

- **Authentication:** sign-in and account creation through Supabase Auth.
- **Organisation profile:** loads and saves the signed-in user's organisation
  in `public.organizations`.
- **Documents:** uploads supported files to the `org-documents` Supabase
  Storage bucket and stores metadata in `public.documents`.
- **Compliance checklist:** saves manually selected statuses in
  `public.compliance_checks`.
- **Grant discovery:** reads active rows from `public.grants`.
- **Workspace and dashboard:** the integrated HTML workspace includes
  navigation, visualisations, and proposal-writing screens; `dashboard.html`
  is also available as a standalone visual demo.
- **Intro animation:** the welcome animation is integrated into the main
  workspace and can also be previewed on its own.

## Project status and limitations

This is a static front-end project, not a complete production service. The
application code runs in the browser and talks directly to Supabase; there is
no application server, build pipeline, dependency lockfile, or automated test
suite in this repository.

Some screens contain presentation metrics, sample records, and demo actions.
In particular, proposal generation uses client-side templates: despite the
“AI” and “RAG” labels in the interface, this repository does not connect to a
language model, document-indexing service, or retrieval pipeline. Grant fit
scores and dashboard metrics should not be treated as verified analysis.

The compliance checklist records a user's status selections. It does not
inspect certificates, verify legal eligibility, or replace professional
advice. Uploaded files are not automatically reviewed for accuracy or safety.

The app's current tenant model is one organisation owner per Supabase user.
It does not implement organisation membership, roles, or shared access. The
included security SQL covers the organisation-scoped tables referenced by the
app; any additional tables in a deployed database need their own reviewed
policies.

## Run locally

1. Clone or download this repository.
2. From the project root, start a static web server, for example:

   ```sh
   python3 -m http.server 8000
   ```

3. Open <http://localhost:8000/>. The root `index.html` redirects to
   `grantpilot_integrated_workspace.html`.

The app loads Tailwind CSS and Supabase JS from public CDNs, so an internet
connection is required. Opening the HTML directly as a `file://` URL is not
recommended; use a local web server so authentication redirects work.

## Supabase setup

1. Create a Supabase project and configure Auth for the local URL you use.
   Add the app's return URL to the Auth redirect allow list. Sign-up email
   confirmation also returns to the current page.
2. Update `auth-config.js` with the project URL and its **publishable** client
   key. That key is intended for browser use. Never put a `service_role` key,
   database password, or other privileged secret in this repository.
3. Create the database tables and columns expected by the app:
   - `organizations`, including `id`, unique `owner_id`, and the profile fields
     used by `grantpilot-org.js`.
   - `documents`, including `organization_id`, `storage_path`, file metadata,
     and `uploaded_by`.
   - `compliance_checks`, including `organization_id`, `check_key`, `label`,
     `status`, and `verified_at`.
   - `grants`, containing the grant fields read by `grantpilot-grants.js`.
4. Create the `org-documents` Storage bucket. It must be private. The app
   stores objects under
   `<user-id>/<organization-id>/<random-id>-<filename>`.
5. In the Supabase SQL Editor, run
   [`supabase/grantpilot_compliance_persistence.sql`](supabase/grantpilot_compliance_persistence.sql)
   and then
   [`supabase/grantpilot_security_policies.sql`](supabase/grantpilot_security_policies.sql).
   Both scripts require the referenced tables to exist first; the security
   script also requires the bucket. They do not create the application schema
   and are not run automatically by GitHub.
6. Configure a read policy for `grants` if the app should load public active
   opportunities before a user signs in. The included security migration does
   not define a policy for that shared catalogue.
7. Test with two separate accounts: confirm each can only read or modify its
   own organisation, compliance rows, and uploaded files.

The security migration assumes `organizations.owner_id` identifies the sole
owner of an organisation. If the deployed schema has extra organisation-data
tables, different ownership rules, or legacy document paths, review and adapt
the policies before applying them. A successful GitHub push does not change
the live Supabase project.

## Repository map

- `grantpilot_integrated_workspace.html` — primary app interface.
- `grantpilot-auth.js` — Supabase sign-in, sign-up, and session handling.
- `grantpilot-org.js` — organisation profile persistence.
- `grantpilot-documents.js` — document uploads and metadata.
- `grantpilot-compliance.js` — compliance checklist persistence.
- `grantpilot-grants.js` — active grant catalogue loading.
- `dashboard.html` — standalone dashboard visualisation.
- `grantpilot-intro-handoff/` — intro animation source and video.
- `supabase/` — SQL prerequisites for compliance persistence and tenant
  security policies.
- [`README_COMPLIANCE_FIX.md`](README_COMPLIANCE_FIX.md) — compliance data and
  security setup notes.
- [`README_INTRO_INTEGRATION.md`](README_INTRO_INTEGRATION.md) — intro
  integration and behaviour.