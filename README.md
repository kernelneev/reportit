# ReportIt

See it. Report it. Get it fixed. ReportIt is an independent Udaipur civic reporting prototype for the Google Cloud Community Days Udaipur 2026 Local Impact track. It creates public incident records and internal inspection requests. Government delivery is outside the project scope.

## Run the zero-cost demo

Use Node.js 22 and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. `DEMO_MODE=true` enables explicitly labelled sample Gemini outputs and saves changes in the current browser. Open the same origin and browser profile to recover them. Load a synthetic sample via **Report an issue**, select **Use example location**, then publish. Switch between demo citizen, authority, and reviewer in the dashboards. On the authority desk, acknowledge, start work, and submit the example restoration. The reviewer account confirms closure. Clearing site data resets the demo. OSM map tiles require an internet connection, and the report list stays usable when tiles fail.

## Connected mode on free services

1. Create a **Supabase Free** project and link it. Enable email/password auth, configure the Site URL and allowed redirects to the Vercel or local domain. Confirm that any signup testing fits the project's email rate limits. For a repeatable controlled test, provision confirmed accounts from **Authentication → Users**.
2. Apply the migrations with `npx supabase login`, `npx supabase link --project-ref YOUR_PROJECT_REF`, and `npx supabase db push`. You can also run the SQL migrations once in filename order in the Supabase SQL Editor. The migrations create the private bucket, require PostGIS and add the public report table to Realtime. Public clients can read visible public records and have zero direct write permissions. Private owner, role, rate and flag data are separate.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SECRET_KEY` from the project dashboard. A legacy `SUPABASE_SERVICE_ROLE_KEY` is supported when needed. Leave both privileged keys out of browser build variables and source control.
4. In Google AI Studio, create an API key in a **Free** project with billing disabled. Set `GEMINI_API_KEY` and a multimodal model listed as Free for your project, such as `gemini-3-flash-preview` if available. Check current capacity in AI Studio before judging. The application caps calls and surfaces provider quota errors. An application cap does not enforce Google billing terms. Use staged or authorised evidence with free-tier processing.
5. Set `DEMO_MODE=false`, set `NEXT_PUBLIC_APP_URL` to the exact origin, and optionally add a contact address in `NOMINATIM_CONTACT` for user-initiated reverse lookup. Manual address entry works without Nominatim. Caching and the global upstream gate live in PostgreSQL. No public Nominatim autocomplete is used.
6. Assign roles from the SQL Editor with the authenticated user IDs. Citizen accounts require no staff row. Use separate accounts for independent review.

```sql
insert into public.staff(uid,role,authority) values
  ('AUTHORITY_USER_UUID','authority','Road maintenance'),
  ('REVIEWER_USER_UUID','reviewer',null);
```

To seed synthetic data into a dedicated connected judge project, set `REPORTIT_ALLOW_SYNTHETIC_SEED=true` in your shell and run `npm run seed`. Synthetic seed rows can be explored publicly. Use a new uploaded report for connected restoration because seeded photos are bundled fixtures. Keep seeded records out of genuine civic datasets.

## Deploy on Vercel Hobby

Use a personal **Hobby** scope. Import the GitHub repository in Vercel and add the connected-mode environment variables above, or set `DEMO_MODE=true` to deploy the credential-free showcase. Deploy with the free `.vercel.app` domain. From the project directory the equivalent commands are `npx vercel@latest link` then `npx vercel@latest deploy --prod`. Set the initial demo environment in the dashboard or pass `-e DEMO_MODE=true` on a demo deployment. Do not enable metered add-ons or paid services. Once the app has its permanent URL, update Supabase Auth and `NEXT_PUBLIC_APP_URL`.

## Architecture and verification

- Next.js App Router and React render the citizen, map, authority, issue and analytics pages. Leaflet uses attributed OpenStreetMap tiles and photographic clusters. Search is against loaded reports, not the geocoder.
- Route handlers validate authenticated identities with Supabase Auth, enforce department assignment and reviewer permissions, and use version checks for concurrent incident transitions. Private photo objects are served only when referenced by a visible report.
- PostgreSQL owns report persistence, duplicate idempotency, route limits and response caches. PostGIS serves proximity queries and hotspot cells. Supabase Realtime refreshes the shared report feed.
- Gemini returns structured output validated by Zod. Original and restoration photos are compared by the model. A human reviewer controls the final status. JPEG re-encoding strips source metadata and generates a compact thumbnail.
- Moderation flags go to a private database table. Authorised reviewers can dismiss flags or hide reports in the authority desk. A short-lived public photo cache may retain already served copies.
- The demo is browser-local. Connected mode is recommended for testing cross-device updates. The feed currently caps traversal at 3,000 records. Live providers, camera capture and location accuracy should be verified on a physical device before a public pilot.
- Synthetic images bundled under `public/demo` were generated for the project. The city cover and evidence fixtures are illustrative.

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

[Supabase SSR setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing) · [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) · [Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/)
