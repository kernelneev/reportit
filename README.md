# ReportIt

See it. Report it. Get it fixed. ReportIt is an independent Udaipur civic reporting prototype for the Google Cloud Community Days Udaipur 2026 Local Impact track. It creates public incident records and internal inspection requests. Government delivery is outside the project scope.

[Connected judge workspace](https://reportit-udaipur-live.vercel.app/) · [Browser-local demo](https://reportit-udaipur.vercel.app/) · [Deployment guide](DEPLOYMENT.md) · [Test report](TEST_REPORT.md)

[v1.0 submission manifest](submission/FINAL_SUBMISSION.md) · [Final pitch and speaker notes](submission/FINAL_PITCH_DECK.md) · [Three-minute video script](submission/FINAL_DEMO_SCRIPT.md) · [Application screenshots](docs/screenshots/README.md)

![ReportIt city view with the Udaipur boundary and photographic incident clusters](public/reportit-preview.jpg)

## The problem and the product

Residents can photograph a civic problem, but a useful record also needs its location, context and what happened after submission. ReportIt puts that record on the Udaipur map. Photos and status colors help residents find incidents. Gemini turns evidence into an editable description and inspection request, while an internal authority workflow records action and restoration evidence.

Use **Activity** for unresolved hotspots, **Map key** for status colors, and **Udaipur City View** to return to the municipal extent. The app filters visible reports by geospatial coverage. The source and limitations of its municipal polygon are documented in the [gameplan](GAMEPLAN.md#udaipur-service-area).

## System architecture

```mermaid
flowchart LR
    Browser["Citizen, public and staff browsers"] --> App["Next.js on Vercel Hobby"]
    Browser --> Tiles["Leaflet and OpenStreetMap"]
    App --> Auth["Supabase Auth"]
    App --> DB["PostgreSQL and PostGIS"]
    App --> Evidence["Private Supabase Storage"]
    App --> Gemini["Gemini API"]
    DB --> Live["Supabase Realtime"]
    Live --> Browser
```

`reports` stores public incident data, status, version and coordinates. `report_private` maps ownership and image digests. `staff` holds scoped roles, and separate tables hold moderation flags, rate limits and cached output. Report visibility uses Row Level Security and the PostGIS service-area flag. Storage reads go through the server after report visibility is checked.

## Demonstrate the workflow

- **Citizen** — Upload the original fixture, confirm a pin and address, request analysis, review the draft, then publish and open the marker.
- **Authority and reviewer** — With separate authorized accounts, acknowledge and start work, post a progress note and submit the after photo. The authority sees Gemini's advisory comparison and the reviewer decides closure. Watch the public marker and timeline update.
- **Judging** — Read the [three-minute run of show](submission/DEMO_SCRIPT.md), [eight-slide pitch](submission/PITCH_DECK_CONTENT.md), [judge Q&A](submission/JUDGE_QA.md) and [submission checklist](submission/SUBMISSION_CHECKLIST.md). Current deployment status is documented in [implementation status](IMPLEMENTATION_STATUS.md).

## Run the zero-cost demo

Use Node.js 22 and npm.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. The Udaipur map is the homepage. Use **Activity** to see severity-weighted unresolved hotspots, then return to photo clusters and incident stories. `DEMO_MODE=true` enables labelled example outputs and saves changes in the current browser. Use the same origin and browser profile to recover them. Choose **Report an issue**, **Use synthetic sample**, and **Use example location** to test publication. Switch between demo citizen, authority and reviewer via the account menu. Clearing site data resets the demo. OpenStreetMap tiles need internet access. Search and the report list remain usable when tiles fail.

## Connected mode on free services

1. Create a **Supabase Free** project and link it. Enable email/password auth and configure only the exact production and development callback URLs. For the ₹0 judge workflow, provision separate confirmed test accounts using the [owner-only script](DEPLOYMENT.md#judge-accounts-and-sample-records). Hosted default SMTP is restricted. Public email signup and Google OAuth are optional and require provider setup before enabling their flags.
2. Apply the migrations with `npx supabase login`, `npx supabase link --project-ref YOUR_PROJECT_REF`, and `npx supabase db push`. You can also run the SQL migrations once in filename order in the Supabase SQL Editor. The migrations create the private bucket, require PostGIS and add the public report table to Realtime. Public clients can read visible public records and have zero direct write permissions. Private owner, role, rate and flag data are separate.
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and server-only `SUPABASE_SECRET_KEY` from the project dashboard. A legacy `SUPABASE_SERVICE_ROLE_KEY` is supported when needed. Leave both privileged keys out of browser build variables and source control.
4. In Google AI Studio, create an API key in a **Free** project with billing disabled. Set `GEMINI_API_KEY` and a multimodal model listed as Free for your project, such as `gemini-3.1-flash-lite` if available. Google lists image input and structured output for that model. Check current capacity in your own project before judging. The application caps calls and surfaces provider quota errors. Use synthetic or authorised evidence with free-tier processing because Google may use submitted content for product improvement.
5. Set `DEMO_MODE=false`, set `NEXT_PUBLIC_APP_URL` to the exact origin, and optionally add a contact address in `NOMINATIM_CONTACT` for user-initiated reverse lookup. Manual address entry works without Nominatim. Caching and the global upstream gate live in PostgreSQL. No public Nominatim autocomplete is used.
6. Assign staff roles from the SQL Editor or run the judge provisioner. Citizen accounts require no staff row. Use separate accounts for independent review. An administrator can moderate and does not inherit review or authority privileges.

```sql
insert into public.staff(uid,role,authority) values
  ('AUTHORITY_USER_UUID','authority','Road maintenance'),
  ('REVIEWER_USER_UUID','reviewer',null);
```

To seed synthetic data into a dedicated connected judge project, set `$env:REPORTIT_ALLOW_SYNTHETIC_SEED = "true"` in PowerShell and run `npm run seed`. Synthetic seed rows can be explored publicly. Use a new uploaded report for connected restoration because seeded photos are bundled fixtures. Keep seeded records out of genuine civic datasets.

## Deploy on Vercel Hobby

Use a personal **Hobby** scope. Import the GitHub repository in Vercel and add the connected-mode environment variables above, or set `DEMO_MODE=true` to deploy the credential-free showcase. Deploy with the free `.vercel.app` domain. From the project directory the equivalent commands are `npx vercel@latest link` then `npx vercel@latest deploy --prod`. Set the initial demo environment in the dashboard or pass `-e DEMO_MODE=true` on a demo deployment. Do not enable metered add-ons or paid services. Once the app has its permanent URL, update Supabase Auth and `NEXT_PUBLIC_APP_URL`.

## Architecture and verification

- Next.js App Router and React render the citizen, map, authority, issue and analytics pages. Leaflet uses attributed OpenStreetMap tiles and photographic clusters. Search is against loaded reports, not the geocoder.
- Route handlers validate authenticated identities with Supabase Auth, enforce department assignment and reviewer permissions, and use version checks for concurrent incident transitions. Private photo objects are served only when referenced by a visible report.
- PostgreSQL handles report persistence, duplicate idempotency, route limits and response caches. PostGIS serves proximity queries and insight hotspot cells. The map heat layer uses the same filtered public coordinates as the photo markers. Supabase Realtime applies individual report changes with periodic snapshot reconciliation.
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

### Connected acceptance check

Run the connected suite only against a dedicated, billing-disabled judge workspace. Assign **Road maintenance** to the authority account and leave the citizen account unprivileged. Supply the test email and password for each role as environment variables named `REPORTIT_TEST_CITIZEN_EMAIL`, `REPORTIT_TEST_CITIZEN_PASSWORD`, and the corresponding `AUTHORITY` and `REVIEWER` names. Keep the values out of source control.

```powershell
$env:REPORTIT_TEST_URL = "https://your-connected-test.vercel.app"
$env:REPORTIT_RUN_CONNECTED = "true"
npm run test:e2e -- connected.spec.ts
```

The suite makes real Gemini calls, creates a labelled synthetic report, and checks that a separate public browser sees the persisted status and evidence before the reconciliation poll. It also forces a Realtime reconnect. For the public demo leave the connected opt-in flag unset. See [architecture](docs/ARCHITECTURE.md), [implementation status](IMPLEMENTATION_STATUS.md), and the [demo and pitch](docs/DEMO.md).

## Limitations and future scope

The prototype is for Google Cloud Community Days Udaipur 2026, Local Impact track. Connected mode uses provisioned judge accounts. Public identity onboarding, field testing, longitudinal impact measurements and an authorized municipal pilot are future work. Additional cities would require published municipal geometry, locality coverage, validation and a consenting operator before enablement.
