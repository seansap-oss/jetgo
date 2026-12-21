# Jetgo China pilot

The China release connects three areas through one account. It is intended for invited testing with fictional data. Do not take money, collect identity documents or treat pilot requests as guaranteed lodging.

| Area | Starting point | Checks |
| --- | --- | --- |
| Traveler | [China](https://jetgo.vercel.app/#china) and [Personal](https://jetgo.vercel.app/#personal) | Pick a city, open a station map, search stays, request one unit, open Inbox and review status. |
| Owner | [Business](https://jetgo.vercel.app/#business) | Register free. Add facilities and staff languages. Hotels, hostels and homestays can submit up to six room types. Use one type per inventory pool. |
| Reviewer | [Admin](https://jetgo.vercel.app/#admin) | Open Listings, verify the operator and return or approve submissions. Review partner permission and offers separately. |
| Support | [Inbox](https://jetgo.vercel.app/#inbox) | Reviewers receive support threads. Guest and owner conversations remain private to their participants. |
| Downloads | [Library](https://jetgo.vercel.app/#library) | On a trusted device, let the PWA finish loading, download the speech or video pack, reload offline and try Play. Delete each pack separately. |

## Coverage

The directory has 369 entries in 31 mainland regions. Twelve cities have specific arrival notes for 24 arrival points. Four corridor cards cover Hong Kong to Shenzhen, Kunming to Laos, Hong Kong to Zhuhai and Zhuhai to Macau. Other destinations use common checklists and AMap searches. Check [China Railway](https://www.12306.cn/en/index.html), [MTR](https://www.highspeed.mtr.com.hk/en/guide/destination.html) and [immigration authorities](https://en.nia.gov.cn/) before traveling. There is no live border or visa feed.

The four accommodation leads are external references only. Search links open provider sites. No property is a Jetgo affiliate until contracted and tested. Staff languages are self-reported. Direct requests require a published profile. A stock check applies on request and on confirmation, for at most 31 nights, in China local dates. Pending requests do not hold inventory. A cancellation request keeps the unit occupied until accepted. Keep room names and order stable during active stays. There is no channel manager or external stock synchronization.

Messages refresh while the inbox is visible every 30 seconds. The newest 100 messages per conversation are shown. Provide separate emergency contact routes. AI translation requires a deliberate action. Downloadable audio is synthetic, produced locally with [MeloTTS](https://github.com/myshell-ai/MeloTTS) and sherpa-onnx. The optional video covers the first 14 phrases. Review text, Pinyin and pronunciations with native speakers. This release uses the web PWA. Native installers and free-form offline translation are pending.

## Configuration

Add credentials in Vercel server settings, then redeploy. Never commit secret values or paste them into a support message.

- Partner mail needs RESEND_API_KEY, JETGO_MAIL_FROM and JETGO_MAIL_REPLY. Verify the domain and monitor the reply inbox. Consent must be documented and current before sending. Group drafting uses industry and area only. Review Chinese copy before approving. Maximum 20 attempts per day and one per recipient per week. Resend acceptance does not establish delivery. Manually record replies, bounces and opt-outs in Partners. Automatic inbound sync, complaints and unsubscribe webhooks remain outstanding. No campaigns were dispatched during development.
- Direct media uploads need CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET and CLOUDINARY_SIGNED_PRESET. Configure a restricted signed preset with account-side media limits, metadata removal and moderation before activation. Enforce 5 MB image and 20 MB MP4 limits at the provider. Client file checks are advisory. Test uploads and deletion before public use. Hosted links are available independently.
- Consult [booking setup](LAUNCH-READINESS.md) for affiliate links, Duffel and settlement workflow. AMap links can open without a key. Server routing requires AMAP_WEB_SERVICE_KEY. Groq and Gemini secrets shared in chat need rotation.
- The existing private snapshot database has a 12 MiB ceiling. Frequent polling and messages will exhaust a pilot deployment at scale. Complete the transactional database migration, backup and restore drills, reviewer MFA, account recovery, retention and deletion, moderation and abuse controls before opening to real travelers. Verify mainland access, local licensing, data processing and cross-border requirements, partner contracts, inventory accuracy, refund handling, physical device behavior and payment controls independently.
