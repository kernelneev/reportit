# ReportIt implementation status

## Final submission priorities

| Priority | Status | Issue |
| --- | --- | --- |
| P0 | Blocked on Supabase management access | Apply `202612170002_service_area.sql` once in the approved project ending `bpau`, then promote the [ready connected Vercel build](https://vercel.com/itsneev444-1141/reportit-udaipur-live/3XEU45VfKMX959ar1gT6BQqeeF9m). The current connected homepage responds, but its boundary asset returns HTTP 404. |
| P0 | Pending the hosted migration | Run connected acceptance on the final revision, including out-of-area API rejection and the citizen-to-resolution workflow. |
| P1 | Implemented | Gemini provenance and evidence limitations are visible in the draft, public incident and restoration story. Reporting has branded metadata, an icon, and page recovery. The synthetic seed includes waterlogging, suspected sewage overflow and additional resolved illustrations. |
| P1 | Prepared | The [v1.0 submission manifest](submission/FINAL_SUBMISSION.md) links to the final ten-slide pitch, timed narration, judge Q&A, project description and screenshot gallery. |
| P1 | Live and verified | The [browser-local demo](https://reportit-udaipur.vercel.app/) runs the final build with the municipal map, labelled example AI and updated evidence screens. |
| P2 | Deferred | Physical-device field testing, supported public sign-up and OAuth, and a consenting civic pilot. |

The active connected judge workspace still runs the earlier connected release until the database migration is applied. Account provisioning and credentials remain owner-only. The final-phase rerun on the earlier connected release verified real model analysis, public Realtime changes and restoration. The final revision is separately tracked in [TEST_REPORT.md](TEST_REPORT.md).

## Udaipur service area

The repository uses the [Udaipur municipal boundary](public/geojson/udaipur-boundary.geojson) for map views, location confirmation and report visibility. The existing photo markers, galleries, heatmap, search and attribution are part of the restricted view. The [source notes](GAMEPLAN.md#udaipur-service-area) describe the dataset and its limitations.

The service area migration is additive. It computes a separate visibility flag for existing records, restricts public and Realtime reads and rejects new out-of-area coordinates. The deployment sequence is to apply `supabase/migrations/202612170002_service_area.sql` before deploying the updated server. Operators can count excluded records with `select count(*) from public.reports where not in_service_area;`. Reports, private evidence, identifiers and moderation state are retained.

Local verification passed the production build, 12 unit tests, nine Chromium tests and the PostGIS suite. The browser tests exercised the zoom floor, mobile pinch, city reset, viewport resizing, location feedback, clusters, heatmap, hover and touch previews, and the citizen-to-reviewer demo workflow. Desktop and mobile layouts were also inspected with OpenStreetMap tiles rendered. The connected release and its authenticated API rejection checks are pending the hosted migration.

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
