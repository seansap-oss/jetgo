# Prototype Instructions

Use the lowercase jetgo name. Keep China-wide discovery and city-specific content available from one interface. Preserve the warm, orange-led travel identity, bold bilingual typography and responsive local photography.

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

Preserve the approved three connected layouts. Keep the Explore China and Local businesses split, linked map and results, numbered day route and return, and the business storefront with a fixed five-item phone bar. Keep samples separate from live listings.

Default to photo-led Simple with city search beside Simple/Full. Keep horizontal hero, draggable vertical viewer menu, and five existing tabs. Preserve manual sharing alongside installed share target.

Keep the city ticker directly below the header and above the hero in both Explore layouts. Preserve admin colour choices.

Keep the homepage layout and five navigation tabs consistent across China, Thailand, Japan, Vietnam, Laos and Cambodia. Search opens the same map picker with a compact optional location button, country, province or region and destination search. Use the first profile language for navigation and interface copy. Keep local place names and original traveler text available. When UI strings change regenerate the translation allowlist with `node web/scripts/extract-ui.mjs`.

On normal Explore and Trip launches show a dismissible, connectivity-first airport checklist. Keep inbound shares and other deep links clear. Collapse steps, preserve manual airport choice, and never include hotel addresses, passport details, GPS or private notes in shared arrival URLs.

Travel guides keep the Jetgo header and navigation active. Route only approved informational URLs through GuideHost. Keep provider transactions and user links external. Shared guide URLs contain only public guide IDs. Use the shared speech controller for playback and scope course progress by destination language.

Default maps to English and offer selected, local and hybrid labels. Use destination-specific photography with credits, subtle looping swipe controls, nearby category filters and a compact separate chat launcher. Keep sponsored placements clear and paid usage off until explicitly activated.
