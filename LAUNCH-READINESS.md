# jetgo launch assessment

**7/10 for an invitation-only test using fictional data. 3/10 for commercial bookings.** These are engineering judgments about this release. External checkout can be tested now. Keep paid acquisition and real customer data on hold.

## What a traveler can test

1. Open [Book](https://jetgo.vercel.app/#book). Search Imphal to Delhi, add a second leg to Dubai, and check the provider link. A provider may require re-entering the route, date, cabin or currency.
2. Use Find hotels on a flight result or from a China trip. Check city, dates, adults and rooms. The form supports adults only. Ten currencies express a preference. There is no foreign exchange conversion.
3. Try New Delhi to Jaipur by train and bus. Search transfers, activities and eSIMs. The directory contains 4,009 airports including 116 in India, and 68 suggested Indian stations. Type another city or code if needed. Service, prices, visa eligibility and availability must be verified separately.
4. Sign in with fictional details, save a search, mark it booked elsewhere, reuse it and remove it. This is private record keeping. Supplier cancellations and refunds must happen with the provider. Never store payment details, tickets or passport numbers here.
5. For an optional plan, review the data shown and choose Create itinerary. The request uses the existing Groq quotas. The result is advice, with no fare, room or ticket held.

## What to configure

Use Vercel server environment variables and redeploy after changes. Keep secrets out of Git, chat and browser variables. Only put public, partner-issued referral URLs in the URL variables. They appear in the browser as separate links. Ordinary links remain available. Confirm the provider permits the placement and the exact redirect domain before enabling a link.

| Access | Setting | Purpose |
| --- | --- | --- |
| [Trip.com](https://www.trip.com/partners/index) | `TRIP_FLIGHTS_URL` | Flights referral |
| [Booking.com](https://www.booking.com/affiliate-program/v2/index.html) | `BOOKING_HOTELS_URL` | Stays referral |
| [12Go](https://agent.12go.asia/in) | `TWELVEGO_TRAINS_URL`, `TWELVEGO_BUSES_URL`, `TWELVEGO_TRANSFERS_URL` | Separate links for eligible routes |
| GetYourGuide and Airalo | `GYG_ACTIVITIES_URL`, `AIRALO_ESIM_URL` | Optional extras |
| [Duffel flights](https://duffel.com/docs/api/v2/offer-requests) | `DUFFEL_ACCESS_TOKEN` | Start with a test token. Request indicative fares on demand. |
| [Duffel stays](https://duffel.com/docs/api/v2/search) | Same token and `DUFFEL_STAYS=1` | Requires Stays access. Optional quotes within 10 km of a selected airport. |

The exact host list lives in `modules/booking/search.mjs`. A network tracking domain outside it needs a reviewed change. The server preserves the approved URL and does not add user identifiers. A configured link alone cannot prove commission attribution. Standard IRCTC, redBus and other untracked links generate no jetgo earnings. For direct Indian rail distribution, arrange access with an [IRCTC-authorized provider](https://contents.irctc.co.in/en/IRCTC%20Authorised%20Principal%20Service%20Providers.pdf).

Duffel search requires sign-in and explicit action. The pilot reserves up to five calls per minute, ten per account and fifty total per rolling day across flights and stays. Failed requests count. These are request caps. Confirm supplier fees and set provider billing limits separately. Clear the token and redeploy to disable both integrations.

## Reading the report

Reviewer account → Bookings & earnings shows 30 days of aggregate outbound clicks, referral configuration, 24 hours of AI usage estimates and a manual statement ledger. Repeat, missed or automated clicks are possible. Supplier reports are the source of truth. Record only commission, merchant receipts and expenses, using unique non-personal references per category. Confirm against the statement, mark paid after settlement and reverse fully cancelled entries. Partial adjustments need manual reconciliation. Net cash is calculated separately by currency from paid entries only. Enter actual AI invoices once as expenses. The estimate and list price never enter cash automatically.

## Evidence and remaining launch gates

The build and local checks cover application and packaging tests, browser navigation, generated handoffs, private history, account isolation, reviewer permissions, reversals and mocked Duffel requests. No real purchase, card charge, settlement, payout or partner conversion was tested. A generated URL cannot establish external inventory. The local checks use Chrome emulation. Physical iOS and Android, mainland connectivity, provider redirects and accessibility still need testing.

1. Rotate both AI credentials shared in chat. Put replacements in sensitive server variables and verify quotas. Require reviewer MFA, account recovery, deletion and tested restore procedures. Replace the private 12 MiB SQLite snapshot with a managed transactional database before scaling.
2. Run partner-approved test conversions, confirm attribution and simulate cancellations and refunds. Implement authenticated supplier events or reconciled imports for automation. Establish support responsibilities. Publish privacy, cookie, referral, cancellation and refund disclosures after review for the launch markets.
3. For direct sales, separately implement repricing, order creation with duplicate protection, payment confirmation, ticket or voucher delivery, cancellations, refunds, monitoring and customer support. The current site accepts no travel payments and issues no tickets.
4. Keep the China planning and community features in pilot status. Validate licensed maps and routing in mainland China. India and international coverage in this release applies to travel search. The local China guide and journey engine remain China-specific.
