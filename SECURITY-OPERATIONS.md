# jetgo operations before Supabase

## Account protection

Sign in and open Account → Account security. Staff must set up an authenticator before staff APIs become available. Enter the current passphrase, scan the private QR code, then enter the six-digit code. Save all eight single-use recovery codes privately. The server revokes prior sessions on activation. A replacement requires a current code or a recovery code plus the passphrase. The reset form signs out all devices. Keep device clocks synchronized. Never send an OTP seed to support.

Changing JETGO_ADMIN_PASSWORD does not reset existing credentials. The administrator should change the bootstrap password in Account and keep the bootstrap variable independent. Enroll only accounts under your control. Retire shared privileged test accounts before opening registration publicly. Supabase and SSO are outside this release.

## Backups

Vercel runs GET /api/maintenance using the private CRON_SECRET once daily in the 03 UTC hour. The job encrypts a copy of the current private SQLite database, writes it to jetgo/backups/day-N.bin, reads it back, authenticates it, compares the bytes, restores a disposable copy and checks SQLite integrity and foreign keys. The rotation has 14 UTC day slots. The security archives under jetgo/security have 31 slots with overlapping 48-hour windows. Verify the latest job under Account → Account security → Check backups and security events. The job also removes expired staged files.

Recovery copies of the production secrets on the provisioning machine are protected with the current Windows user’s DPAPI under .local. They are excluded from Git. Before changing the machine, arrange independent protected escrow of the vault key. Never overwrite the key without a migration for authenticator data and archives. Losing it loses access to the backups and enrolled secrets.

For a restore drill, download the private slot to an encrypted volume. Supply its path and a fresh destination to scripts/restore-local.ps1. On other systems inject JETGO_VAULT_KEY from a secret manager and use node scripts/restore.mjs source.bin new.sqlite. The output contains sensitive records. The scripts refuse overwrite and never publish. Sessions, pending setups and old recovery codes are removed. Before any promotion, freeze writes, preserve the current database separately, check post-backup account revocations, MFA changes, billing and booking state, test the restored copy privately and reissue recovery codes. Use storage version preconditions. Same-store backup is insufficient for a compromise of the provider account. Replicate encrypted copies to a second account with retention controls.

## Scanner

Direct uploads are disabled until JETGO_SCAN_URL and JETGO_SCAN_TOKEN are set. Run scripts/scanner.mjs with Node 24 and a unique random token at least 32 characters long. Put the loopback service on port 9001 behind an authenticated HTTPS proxy. Only expose POST /scan. Run ClamAV clamd on loopback port 3310 with fresh signatures and a stream limit above 20 MiB. Keep clamd inaccessible externally. Limit proxy body size to 20 MiB. The client sends chunks to Jetgo. Jetgo sends bytes to the scanner with the declared media type and bearer credential. Only an affirmative verdict with matching SHA-256 and MIME can publish to private clean storage. Test a benign sample and verify that an unavailable scanner rejects the upload. Do not send personal documents. Public hosted links and ephemeral Gemini attachments are separate.

## Monitoring and limits

Set JETGO_ALERT_URL to a trusted private HTTPS webhook accepting JSON fields service, type, request_id and at. It receives storage warnings above 9 MiB, daily failed-login spikes, job failures and unexpected request failures. Without it, events go to server logs. Configure a separate uptime monitor for /api/health and missing daily jobs. No external notification is sent by the test suite.

Production API requests reserve small batches of permits through conditional private Blob writes. The limit is 100 per source IP per fixed minute with a stricter login budget. Unused permits can expire. The Blob operations consume plan allowance. Monitor both cost and latency before scaling. The 12 MiB pilot limit still applies. Audit volume is a reason to migrate promptly.

Rotate the previously shared AI provider keys at their providers, update the production environment and revoke old keys. Require GitHub and Vercel MFA and protected production branches. Arrange independent review and a recovery exercise before commercial use.
