# ReportIt implementation status

## Phase 3 baseline audit

The project started at revision `ba41bec`. The prior Vercel Hobby alias returned HTTPS 200, loaded the Udaipur map directly and showed a demo badge. Version-controlled Supabase and Gemini integrations existed but the prior alias had only `DEMO_MODE` configured. Browser-local workflows worked and distributed updates used same-browser storage. No evidence of live production persistence or cloud-model calls existed before this phase.

The connected app is live at [reportit-udaipur-live.vercel.app](https://reportit-udaipur-live.vercel.app/) on Vercel Hobby, running source revision `3657ecc`. The original [browser-local demo](https://reportit-udaipur.vercel.app/) is still available. The connected production browser test passed the photo-to-resolution workflow using synthetic evidence, real Gemini and the hosted Supabase project. [Open the verified resolution](https://reportit-udaipur-live.vercel.app/issues/RI-bf65429c-2dcf-4a5e-9712-86f6f77c4148).

| Feature | Phase 3 implementation |
| --- | --- |
| Map, photos, filters, clusters, heat and story panels | Preserved and visually inspected. Five viewport checks passed with no horizontal scrolling or collision between the primary reporting action, attribution and location controls. |
| PostgreSQL, PostGIS and Storage | Migrations applied to the approved Supabase Free database. Public feed and hotspot queries passed. Staff access was denied to the public role and the bucket was verified private. |
| Auth and staff operations | Confirmed citizen, authority, reviewer and administrator judge accounts were provisioned. Password sign-in works. The agency label is contextual and the authority account is limited to Road maintenance. The administrator cannot grant roles or resolve reports. |
| Gemini | The existing Google AI Studio key from a Free-tier project responded with real multimodal results and the application’s schema validation. Six civic image cases, an uncertain case and restoration comparison passed. |
| Citizen submission and evidence | The real browser path generated a draft, published a report and transferred photos to private Storage. Identical replays returned the same report. Transport retries and ambiguous database responses now preserve the correct evidence. |
| Real-time updates | A separate anonymous browser received the published record and photo marker over the Supabase feed. Full reconnect and resolution acceptance are recorded in the test report. |
| Native camera | File upload and browser geolocation tested through Playwright. Physical camera and field accuracy have not been tested. |
| Self-registration and Google | Stock Free email delivery is limited. The connected release uses provisioned email/password accounts. Public email signup and Google PKCE are implemented as opt-ins and are awaiting provider configuration and live testing. |
| Browser-local demo | Preserved on the standalone public demo alias. Analysis and restoration remain labelled examples. No failed real service silently switches modes. |

See [test results](TEST_REPORT.md) and [exact deployment setup](DEPLOYMENT.md). No paid subscriptions or external complaint delivery were added.
