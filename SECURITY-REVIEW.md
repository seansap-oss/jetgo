# jetgo security review

## What this release changes

The supported API entry points are api/index.js on Vercel and server.mjs on loopback. Both use the security gateway. Internal dispatch, provisioning and marketplace operators are trusted code. Never expose them as endpoints. SQLite uses prepared statements and foreign keys. The deployment still stores one private SQLite snapshot with conditional writes. The 12 MiB cap, write contention and audit growth limit this design to a pilot.

| Area | Implemented and verified | Remaining work |
| --- | --- | --- |
| Identity | Node 24 Argon2id with 64 MiB, three passes, random per-account salts and 32-byte output. Successful legacy logins upgrade the existing 64-byte scrypt verifier. Generic registration and failed login responses. Account and IP throttling. | MFA schema only. No live TOTP enrollment, recovery, password reset or SSO. Legacy accounts use a different verification path until upgraded. |
| Sessions | Opaque SHA-256 token fingerprints, rotating cookies, 15-minute access, 30-minute idle, 7-day family for travelers and 12 hours for merchant and reviewer roles. Password prompts on sensitive mutations. Touch requires a valid access token. | Access checks take effect at the next server request. A background tab can miss the warning when suspended. Session timing metadata and user ID are kept locally. Offline saved phrases, preferences and lessons persist by design. |
| Authorization | Account identity from session only. Role and ownership checks in services. Session revocation on merchant promotion. | SQLite has no Postgres row policies. Complete a tenant-by-tenant review and require default-deny RLS if moving to Postgres. |
| Boundary | Zod route allowlists, depth and size limits, nested feature checks, same-origin JSON, Strict cookies, HSTS, anti-framing and request IDs. | General throttles are per function instance. Add shared limits at the edge and alert on spikes. Add new trusted hosts explicitly before switching domains. |
| Media | Inline JPEG and MP4 structural checks, bounded sizes and clip duration. Business uploads use signed Cloudinary permissions, randomized names and browser format checks. | Cloudinary business assets remain public. Enforce limits in the signed preset, private staging, content scanning and authenticated delivery before accepting sensitive media. Browser checks alone are bypassable. |
| Audit | Application-level append-only SQLite records, hashed source addresses and agents, no password or message payload in the audit schema. | Infrastructure logs are outside app control. Pre-validation rejects can occur before database auditing. Ship events to independent retention storage and monitor growth. SQLite triggers cannot protect against a database operator. |
| Reliability | Conditional snapshot saves, provider deadlines, transactions, scoped desk retry keys, existing statement uniqueness and mail provider idempotency. GET /api/health checks liveness only. | No new payment or webhook endpoints. Require authenticated signatures and replay-safe processing before enabling them. Plan a managed transactional database, restore drills, alerting and availability checks. |
| Engineering | npm run verify runs lint, scoped strict type checking, tests, web build, Sites checks, pattern-based secret checks and dependency audits. | Type coverage includes session, HTTP and audit foundations. Existing JavaScript services still mix domain logic and queries. Separate repositories and add strict typed contracts incrementally. Enable branch protection and required checks. |

## Operations

- Rotate previously shared provider keys in the provider consoles and update Vercel secrets. Do not paste keys in tickets or commits. Production requires BLOB_READ_WRITE_TOKEN and JETGO_ADMIN_PASSWORD. Changing the bootstrap variable does not rotate an existing administrator's password.
- Restrict access to production and old deployments. Isolate preview data and secrets. Protect privileged accounts at GitHub and Vercel with MFA. Remove privileged pilot access before launch.
- Keep encrypted backups and verify restores in an isolated environment. Migrations invalidate old sessions. After an account migrates to Argon2id, an older scrypt-only release cannot authenticate it. Roll forward with a compatible verifier.
- Monitor response errors, storage size, failed sign-ins and audit retention. Run an independent review before processing real money, identity documents or unrestricted customer traffic.
