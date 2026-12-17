# ReportIt deployment

## Environments

- The original Vercel Hobby site, [reportit-udaipur.vercel.app](https://reportit-udaipur.vercel.app/), is the browser-local demonstration. Its analysis and restoration outcomes are explicitly simulated.
- The connected production project uses the independent free alias [reportit-udaipur-live.vercel.app](https://reportit-udaipur-live.vercel.app/), Supabase Free, and a Google AI Studio key from a project with billing disabled. Judge fixtures are marked illustrative. They are processed by real Gemini when analysing new evidence.

## Local setup on Node.js 22

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. The template starts in demo mode. For connected mode set `DEMO_MODE=false`, `NEXT_PUBLIC_APP_URL=http://localhost:3000`, Supabase and Gemini settings in the ignored `.env.local`, and restart. Next.js embeds the public Supabase URL and publishable key in the browser build. The Supabase secret key and Gemini key are server-only. Do not put them in `NEXT_PUBLIC_*` variables. On the configured workspace the operator’s credential file is `work/reportit-connected.env`, outside the Git repository. Restrict access to it and move credentials into your password manager for ongoing use.

## Set up the free providers

1. Create or select an empty **Supabase Free** project. Copy the Project URL and publishable key from **Project Settings → API Keys**. Use the server **secret key** for `SUPABASE_SECRET_KEY`, or the legacy service role key only where required. Never use that key in client code.
2. For a fresh project, apply the files under `supabase/migrations/` in order. The CLI path is `npx supabase login`, `npx supabase link --project-ref YOUR_PROJECT_REF`, and `npx supabase db push`. The SQL Editor is also supported. For the current project, the three migrations were applied in a single SQL Editor transaction. If switching that project to CLI migration tracking, reconcile the already-applied versions first with `npx supabase migration repair --status applied 202612160001 202612160002 202612170001`. Verify actual schema state before repairing metadata. Do not reset the database or rerun the setup transaction on a populated project.
3. The migrations enable PostGIS, create the spatial and feed indexes, publish the public reports table to Realtime, and create the private `reportit-evidence` bucket. Public callers can read visible reports and receive public updates. Staff roles, flags, processing caches and private Storage objects have restricted access.
4. In **Authentication → URL Configuration**, set **Site URL** to the real production alias. Allow exact `https://YOUR_CONNECTED_ALIAS/auth/callback` and `http://localhost:3000/auth/callback`. Those exact URLs are already configured for this project. Do not use wildcard destinations. The application exchanges confirmation and OAuth codes in a server callback.
5. The Free project’s built-in SMTP restricts delivery and does not permit editing templates. This release uses pre-confirmed judge accounts. For a pilot with approved free-capacity mail delivery, keep email confirmation enabled, configure SMTP or the email hook within its free quota, then set `REPORTIT_PUBLIC_SIGNUP=true`. The stock callback uses PKCE and should be opened in the initiating browser. If custom templates are available, `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` is also supported. Google sign-in is optional. Set up the Google provider with an OAuth Client ID and Client Secret in Supabase, add Supabase’s provider redirect to Google Cloud, verify Google consent for test users, then set `REPORTIT_GOOGLE_SIGN_IN=true`. The Gemini API key is unrelated to Google OAuth. No email provider or OAuth client was enabled for this release.
6. In [Google AI Studio](https://aistudio.google.com/api-keys), use an eligible **Free tier** project with billing disabled. Set `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.1-flash-lite` and `GEMINI_DAILY_LIMIT=24`, or a lower cap if the project has less capacity. ReportIt uses the official SDK and never enables billing, tools, or paid grounding.
7. Manual location selection always works. Optional **Find address** uses rate-limited, cached Nominatim. Set `NOMINATIM_CONTACT` only to an approved operator contact address. Keep the default OpenStreetMap attribution, avoid prefetching tiles and use an alternative permitted provider only when configured.

## Judge accounts and sample records

Use a dedicated workspace. Set `REPORTIT_JUDGE_PROJECT_REF` to the exact Supabase project reference. Supply a distinct fixture email and a strong private password of at least 20 characters for each of `CITIZEN`, `AUTHORITY`, `REVIEWER`, and `ADMINISTRATOR`. Names follow `REPORTIT_TEST_CITIZEN_EMAIL` and `REPORTIT_TEST_CITIZEN_PASSWORD`, with the same suffixes for the other roles. Store the values locally or in a password manager and never include them in the application environment on Vercel. The approved connected project already has the four fixture accounts. On a fresh project:

```powershell
npm run judge:provision
$env:REPORTIT_ALLOW_SYNTHETIC_SEED = 'true'
npm run seed
```

The provisioner creates individually authenticated, confirmed, explicitly labelled fixture accounts. It rejects existing accounts that do not match its fixture marker. The authority is scoped to **Road maintenance**. A reviewer can decide restoration and moderate. A separate administrator can moderate but cannot resolve a report or grant roles. The seed command inserts absent demo records without replacing existing rows. Keep the seeded and test reports labelled and use this workspace for the presentation only.

## Deploy and smoke-test

### Upgrade the approved connected project

The project ending `bpau` already has the first three migrations. In its Supabase SQL Editor apply only [the service-area migration](supabase/migrations/202612170002_service_area.sql), once. Run it on the approved project before app deployment. Afterward, verify `select public.service_area_covers(24.5854,73.7125), public.service_area_covers(26.9124,75.7873);` returns true and false. The SQL preserves existing evidence and reports. If using the CLI, reconcile previous migration history before running migrations. The application secret used for the Data API does not grant permission to manage the database schema. [Supabase CLI connection guidance](https://supabase.com/docs/guides/local-development/local-and-hosted-projects)

The [prepared connected production deployment](https://vercel.com/itsneev444-1141/reportit-udaipur-live/3XEU45VfKMX959ar1gT6BQqeeF9m) is ready for promotion after that check. It was built with the production settings and does not yet serve the public alias. Promote it with `npx vercel@latest promote dpl_3XEU45VfKMX959ar1gT6BQqeeF9m --yes`, then run the connected acceptance tests below. The final browser-local demo already serves the municipal boundary.

Use your Vercel **Hobby** scope. Keep separate projects for demo and connected mode. Set the two Supabase public variables, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_DAILY_LIMIT`, `DEMO_MODE=false`, and the exact HTTPS `NEXT_PUBLIC_APP_URL` under **Settings → Environment Variables → Production**. Save the two privileged keys as secrets. Leave Google and self-signup flags false until their provider settings are ready. Deploy:

```powershell
npx vercel@latest project update reportit-udaipur-live --framework nextjs --node-version 22.x
npx vercel@latest deploy --prod --project reportit-udaipur-live
```

Set the framework explicitly when creating a named project through the CLI. A project created without a linked repository can default to **Other** and publish a static output that returns 404. Inspect the named production alias and verify HTTPS, map tiles and attribution, a public incident URL, the mobile layout and the sign-in page. For opt-in coverage the following commands read test credentials from the current shell. Use them only on the dedicated free-tier judge workspace:

```powershell
$env:REPORTIT_TEST_URL = 'https://reportit-udaipur-live.vercel.app'
$env:REPORTIT_RUN_CONNECTED = 'true'
npm run test:e2e -- connected.spec.ts responsive.spec.ts
```

Test browser signup or Google sign-in separately after their provider is enabled. Keep the existing browser-local demo as a backup when quota or a service is unavailable.
