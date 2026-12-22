# jetgo

See the [China pilot guide](CHINA-PILOT.md) for the current traveler, business, administration and offline workflows.

A China travel planning and translation pilot with a bilingual destination directory, opt-in offers, city rooms, private trip plans and a partner desk. This release is for testing with fictional accounts. No payments, external messages or real reservations are processed.

## Booking pilot

Open [Book](https://jetgo.vercel.app/#book) for India and international travel searches. See the [readiness report](LAUNCH-READINESS.md) for configuration, test coverage and the commercial launch checklist. The airport selector uses a snapshot of public-domain [OurAirports data](https://ourairports.com/data/). The airport file contains municipality, name, country code, latitude and longitude by IATA code. A scheduled-service flag is a directory filter and cannot guarantee flights on a selected date.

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

## Maps, offline access and local business profiles

Open #businesses for the directory, or #trip and Map for the current day. Sample venues, positions and prices illustrate the layout. Only reviewed listings are public. Merchant campaigns still require separate operator authorization. Reviewers can select sponsored placement during review. Profiles support external social URLs, covers from Unsplash or Cloudinary, and Cloudinary videos. No uploads, automatic cross-posting or payments are configured.

The app draws straight connections for planning. Time estimates use distance, assumed speeds and transfer allowances. They do not include real-time traffic, timetables, guaranteed availability or walking safety checks. Users can open AMap, Baidu or Google. AMap search asks the user to confirm the place. Set AMAP_WEB_SERVICE_KEY as a sensitive production variable after confirming licensing and quota, then redeploy. Signed-in travelers may request an individual leg with explicit consent. The server calls AMap's [coordinate conversion](https://lbs.amap.com/api/webservice/guide/api/convert) and [directions](https://lbs.amap.com/api/webservice/guide/api/direction/) services. One check uses up to two requests. The pilot caps checks at 5 per minute, 10 per user per rolling day and 50 per rolling day overall. The metro selection uses public transit and may include connections. No raw coordinates are recorded in the quota table. The API key is server-only.

Interactive Leaflet maps use [OpenStreetMap](https://www.openstreetmap.org/copyright) under its [tile policy](https://operations.osmfoundation.org/policies/tiles/). Standard tiles are for low-volume pilot use and are excluded from service worker caching. Confirm provider availability, mapping compliance, commercial licensing and in-country device behavior before scale. A commissioned China basemap is a separate integration.

The subset of map centers in modules/journey/centers.mjs was matched and normalized by name and province from [GeoNames](https://download.geonames.org/export/dump/) including all-the-cities 3.1.0, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These are approximate views and administrative centers, not street addresses. Seven supplementary city coordinates reference [Baiyang](https://en.wikipedia.org/wiki/Baiyang%2C_Xinjiang), [Beitun](https://en.wikipedia.org/wiki/Beitun%2C_Xinjiang), [Huyanghe](https://en.wikipedia.org/wiki/Huyanghe), [Kokdala](https://en.wikipedia.org/wiki/Kokdala), [Shuanghe](https://en.wikipedia.org/wiki/Shuanghe), [Tiemenguan](https://en.wikipedia.org/wiki/Tiemenguan_City) and [Xinxing](https://en.wikipedia.org/wiki/Xinxing%2C_Xinjiang).

The service worker precaches the public app shell, fonts and bundled phrases after a successful first visit. It skips API responses, remote photos and map tiles. Trip → Save offline writes one unencrypted text itinerary to local storage. The user can clear it under Menu → Offline trip. It persists after sign-out. Use only on private devices. The phrase library has four essentials for 38 languages, with other prompts in English. Free-form translation continues to support 114 language choices and auto detection. Merchant translations are manually reviewable and Chinese remains available if a translation is missing.

### Six-country directory and translation

The v1.9 location picker uses the China directory and a GeoNames extract for the other five markets. [GeoNames](https://www.geonames.org/export/) data is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The extract in `modules/journey/destinations.json` combines cities5000, admin1CodesASCII and the Lao district of Anouvong in Xaisomboun. It selects populated places, omits historical and neighborhood entries and filters smaller Japanese towns except administrative capitals. Local names use alternate names where available. Coordinates are approximate. A suggested airport is a candidate, not evidence of a scheduled service. Confirm the airport on the ticket. No device coordinates are posted to Jetgo for matching. Map providers receive requests for tiles.

Run `node web/scripts/extract-ui.mjs` with web dependencies installed to rebuild the shared label catalog after copy edits. The first profile language controls UI labels. Bundled translations are followed by on-device translation where available and Groq for missing catalog entries only, using the existing usage limits and cooldown. The interface endpoint accepts language and catalog indices only. It cannot accept free text, send a premium request or run an unlimited retry loop. Browser caches store localized labels. User-written content, place names and external maps keep their own languages. Unavailable translations fall back to English.
