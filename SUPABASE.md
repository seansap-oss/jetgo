# Jetgo on Supabase PostgreSQL

The Vercel runtime stays on the pilot store until JETGO_DATABASE_URL is installed in a new production deployment. Never set it to the setup URL. Only the jetgo_server login for project qospjgwdmlbnmcbtsdwx is accepted. The application retains its existing passwords, TOTP, cookies and access controls. Supabase Auth and public REST mutations are intentionally unused.

## Controls

The private jetgo schema has 44 application tables, a request limit table and one cutover marker. RLS and explicit privileges allow a backend role to query the schema. Application services enforce individual traveler, merchant and reviewer scopes. A stolen backend credential would have broad access. Anonymous and authenticated Supabase clients have no grant. No public or auth schema objects are changed. Keep jetgo outside the exposed PostgREST schemas.

The server uses verified TLS, a bounded pool, serializable transactions and savepoints for repository writes. A worker keeps synchronous repository calls off the request event loop. A provider checkpoint commits before an external call. Serialization failures are retried only before that point. The PostgreSQL runtime uses atomic shared request counters. Vercel Blob still holds attachments and encrypted backups. Apply the AI control and request limit migrations before deploying to an existing database. The local demo remains independent. Session records and pending authenticator setups expire during cutover. Previously enrolled MFA depends on the existing vault key.

## Operator sequence

Run from the Jetgo repository on the provisioning Windows account. Use the same account for every step. Supply the session-pooler URI from Supabase Connect as JETGO_SETUP_DATABASE_URL in the ignored .env.local. Percent-encode password characters and remove that entry after setup. Do not expose the owner credential to Vercel. If the TLS chain requires a project CA, supply its PEM in JETGO_PG_CA without disabling certificate checks.

1. Run scripts/jetgo-db.ps1 check to inspect the pinned project. Resolve conflicts before proceeding. Install only on a fresh jetgo namespace and role.
2. Deploy the compatible build on the pilot store first. Verify health, an authenticated browser session and a fresh encrypted backup. Protect old deployment URLs. Drain requests and prevent other writers, including old deployments, from modifying the source.
3. Run scripts/jetgo-db.ps1 install once. It creates the private schema, installs a random restricted login and protects its password with Windows DPAPI. The role must see all tables with RLS and no anonymous or authenticated grants.
4. Run scripts/jetgo-db.ps1 rehearse. It reads the linked private pilot via Vercel CLI and rolls the import back. Confirm counts, run Supabase advisors, review privileges and arrange a maintenance window. Preserve the encrypted pre-cutover backup separately.
5. During the window run scripts/jetgo-db.ps1 freeze. It rehearses again and conditionally marks the pilot read-only using its ETag. No writes are accepted through the compatible pilot API once frozen. Run scripts/jetgo-db.ps1 import. Counts are verified in a transaction and duplicate imports are rejected. Run scripts/jetgo-db.ps1 verify for an authenticated database-role check, guest browse and logical export.
6. Run scripts/jetgo-db.ps1 configure to add the restricted production secret. Redeploy production. Confirm sign-in, refresh, staff checks, reservation flow and verified backup with engine postgres. Remove the setup URL and protect recovery material. Do not delete the frozen source during acceptance.
7. If interrupted before freeze, leave the pilot live. After freeze, resolve the fault and finish the import or restore the pre-cutover backup in isolation and reconcile prior to a controlled switch. Never fall back to a stale pilot after Postgres writes. The backup exporter preserves the pilot restore format. Enable native Supabase backups and independent retention as the database grows.

Run npm run verify before a release. The PostgreSQL tests use an isolated PGlite engine. Hosted network, pooler behavior, platform backups, provider policies and live concurrency require additional verification on the actual project.
