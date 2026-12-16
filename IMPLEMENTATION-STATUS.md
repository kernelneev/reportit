# ReportIt implementation status

For the latest release and connected integration results, see the [Phase 3 implementation status](IMPLEMENTATION_STATUS.md). This document records Phase 2.

## Phase 2 baseline audit

The repository started clean at Phase 1. No Firebase or billing-dependent Google Maps code was present. The public Vercel deployment used explicit demo mode. Its Leaflet map rendered OpenStreetMap tiles but used a permanent report sidebar and put a marketing page at the root. It had photo markers and basic clustering. It lacked map activity, galleries that stay on the map, a full incident story, and status-specific marker colours.

Citizen upload, manual and browser location, authority assignment and review, public evidence, analytics, moderation, and shareable issue pages were present. The Phase 1 production build, TypeScript, lint, two unit tests and two browser tests passed. The authority desk had status filtering but lacked queue search and standalone progress notes. The feed refreshed complete pages plus the citizen session after every database event. Signup had no application route to consume the confirmation token.

Supabase Auth, PostgreSQL/PostGIS, Realtime, private Storage, Zod and Gemini integration were implemented. Existing migrations were reapplied to local PostgreSQL/PostGIS with Supabase table stubs. The SQL assertions checked proximity, privileges and visibility, moderation, and rate limiting. The audit could not verify live Supabase or Gemini. The local environment and Vercel project had a demo flag and no connected-service configuration.

## Phase 2 delivery

- Both the root URL and the existing map route open straight into the redesigned map. The original product overview lives under About.
- The application displays severity-weighted unresolved activity at city overview zoom, photo clusters at neighbourhood zoom and individual report thumbnails up close. The user can override automatic layers.
- Search, filters, story navigation, cluster galleries, the camera entry point and expandable statistics share one floating interface. Dedicated issue URLs and the accessible before-and-after view remain available.
- The citizen-to-authority-to-reviewer flow is browser tested. Authority users can search their queue and publish progress notes while a report is acknowledged or in progress. The open story and marker update from the same report data.
- Realtime row events now update the affected public report and reconcile after reconnect, on returning to the tab, and periodically. Demo tabs sync via browser storage.
- Server-side email confirmation uses a fixed redirect and Supabase token verification. Authentication attempts are rate limited per account at the application endpoint in addition to the provider limits. Storage and RLS rules are preserved.
- Sample records are explicitly synthetic. The map now includes tighter clusters, category-specific generated photos, an example under verification, and an example reopened report.

## Phase 2 verification

The production build and strict TypeScript checks passed. ESLint passed with zero warnings, and npm audit reported no known vulnerabilities. Six unit tests and four browser tests passed. The browser suite exercised automatic zoom layers, hover and keyboard activation, gallery navigation, the two-tab demo workflow, progress notes, mobile and tablet layouts, location denial, manual pin placement and browser geolocation. Desktop and mobile screenshots were inspected with OpenStreetMap tiles loaded. The opt-in connected-service test was skipped because its projects and test accounts are not configured.

Vercel Hobby deployed source revision `d1b3475` to [the public demonstration](https://reportit-udaipur.vercel.app/). The public root returned HTTP 200 and all four demo browser tests passed again against the deployed alias.

## Remaining environment checks

Connected mode still requires a Supabase Free project, its URL and publishable key, a server-only Supabase secret key, and a Gemini API key from a project with billing disabled. Set the model to `gemini-3.1-flash-lite` if eligible in that project. The README provides exact provisioning steps and an opt-in connected test. Run it on a dedicated judge workspace to verify authentication, real Gemini responses, private storage, persistence and cross-device Realtime. Native camera capture and device location accuracy should be checked on a physical phone. Current map activity and statistics cover the loaded public feed of up to 3,000 reports.
