# jetgo

A China travel planning and translation pilot with a bilingual destination directory, opt-in offers, city rooms, private trip plans and a partner desk. This release is for testing with fictional accounts. No payments, external messages or real reservations are processed.

## Local development

Use Node 24 and run npm ci in both the root and web directories, npm test, npm run build and npm start. The loopback server runs on port 4388. Local SQLite, logs, demo credentials, QA captures and Vercel control files are excluded from Git. Staff access is provisioned separately from public traveler registration.

## Hosting

The Vercel build serves web/dist/client and the same-origin API in api/index.js. Set JETGO_ADMIN_PASSWORD once at first provisioning and connect a private BLOB_READ_WRITE_TOKEN. Store GROQ_API_KEY and GEMINI_API_KEY as sensitive server variables. Never use a client-visible prefix. The hosted pilot conditionally writes a private SQLite snapshot using ETags. It is sized for limited testing with an explicit 12 MiB ceiling. Before collecting real traveler data, move to a managed transactional database, implement independent backups, account recovery, MFA, retention, deletion, moderation and data-residency review. Changing the initial password variable alone does not rotate an existing account.

## AI and pricing

The free translation and planning path uses Groq. Gemini is optional for entitled accounts. The server reserves quota before making a provider request. Per rolling 24 hours Groq is limited to 80 requests overall and 15 per account, Gemini to 20 overall and five per account. Each provider is capped at five calls per minute. A rate-limit response pauses further requests. There are no background retries or escalation to another provider. Availability and token rates should be reviewed regularly against [Groq](https://console.groq.com/docs/models) and [Google](https://ai.google.dev/gemini-api/docs/pricing). The paid quote is twice estimated token cost before fees and tax. It is not a provider invoice. No live billing is enabled.

## Information quality

The directory is generated from [china-division](https://www.npmjs.com/package/china-division) and [pinyin-pro](https://www.npmjs.com/package/pinyin-pro) with spelling overrides. Rebuild with node scripts/directory.mjs. It covers 31 mainland provincial-level regions. Other entry regimes are outside this guide. Suggested places are planning ideas. Check route, availability, access and current conditions separately. Starter destinations without named highlights provide general itinerary categories. The travel desk links to immigration, rail, national travel services and UNESCO. Provider-generated text must be reviewed, especially prices, dates, names and visa information.

## Partner workflow

Register an ordinary test user. An authorized reviewer can add a partner, record permission and status, prepare a Chinese invitation, review replies and grant merchant access to a dedicated account. Publishing an offer requires review. Record opt-outs immediately. The email button opens a draft for manual inspection and does not send automatically. Avoid entering confidential details. The usage dashboard shows estimates, paused calls and unmetered outcomes.
