# Phase 3 release checklist

## Udaipur service area

- [x] Record the municipal polygon source, coverage, licence and publication limitations.
- [x] Fit and mask all civic maps to the municipal service area and add a city reset control.
- [x] Enforce the geofence on submission and geographic reads, including Supabase Realtime.
- [x] Preserve historical records and verify migration and SQL authorization on local PostGIS.
- [x] Verify desktop scroll, keyboard and drag limits, mobile pinch, viewport resizing, city reset, device location, manual pins, and existing incident workflows in Chromium.
- [x] Inspect desktop and mobile layouts with OpenStreetMap tiles rendered.
- [ ] Apply the service area migration to the connected Supabase project before deploying this revision to Vercel.
- [ ] Run the connected browser tests against the migrated release.

- [x] Audit the existing repository and verify the prior public demo.
- [x] Confirm the approved Supabase and Gemini projects are on their free tiers.
- [x] Apply the schema, verify PostgreSQL/PostGIS, insert the illustrative data and provision separate judge identities.
- [x] Configure the precise production and local Supabase authentication callback URLs.
- [x] Verify real Gemini with six named civic image categories, an unrecognisable image and a before-and-after comparison.
- [x] Add optional Google PKCE sign-in, fixed redirect handling, independent administrator permissions and safer duplicate publication.
- [x] Test desktop, tablet and mobile layout at the five specified sizes.
- [x] Complete the end-to-end connected browser acceptance tests locally and in production.
- [x] Deploy to the independent connected Vercel Hobby alias and smoke-test that production alias.
- [ ] Test email delivery and Google OAuth once approved providers are configured.
- [ ] Test native camera capture and location accuracy on physical mobile hardware.
