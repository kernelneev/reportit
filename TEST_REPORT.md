# ReportIt Phase 3 test report

## Baseline and integration

- Phase 2 demo alias returned HTTPS 200 and opened into the Udaipur map. The baseline Vercel project had only demo mode configured.
- Applied all three SQL migrations in one transaction to the approved Supabase Free project. A live service call could read the staff schema and verified that the Storage bucket is private. A live anonymous call could read visible reports and received SQLSTATE 42501 for staff access. The hosted PostGIS hotspot RPC ran successfully. Provisioned four independent judge identities and seeded the illustrative public feed.
- Gemini 3.1 Flash-Lite responded using the existing key from the project shown as Free tier. The real synthetic-image suite passed all six classifications: waste, pothole, water-filled pothole, open manhole, drainage overflow and damaged footpath. It declined a blank image. An original/restoration comparison returned a schema-validated visible-improvement result.
- Ran the five-size browser layout check against the connected application. It passed at 360×800, 390×844, 768×1024, 1280×800 and 1920×1080. The test checked the map attribution, story, reporting button and geolocation control for visibility and overlap. Captured and inspected desktop and mobile renders. Physical camera capture was not tested.
- Live SQL confirmed the PostGIS extension, both expected indexes, five foreign keys, RLS on reports and staff, denied direct writes, four restrictive evidence policies, the private bucket and Realtime publication.
- Both connected browser tests passed locally. The full test verified password sign-in and session persistence, structured Gemini output through the form, publication, duplicate replay, a separate browser observing the new marker, forced WebSocket reconnect, protected status updates, a progress note, real Gemini restoration, human approval, public photo loading, EXIF stripping and sign-out. The administrator test verified restricted database writes and Storage listing.
- Type checking, zero-warning lint, ten unit tests, dependency audit and the production build passed. The local demo suite and five-size layout check passed.

## Production acceptance

- The [connected Vercel Hobby alias](https://reportit-udaipur-live.vercel.app/) returned HTTP 200 over HTTPS. Public smoke checks passed for OpenStreetMap tiles, the live report feed and [original and restoration images](https://reportit-udaipur-live.vercel.app/issues/RI-6cf833a4-776b-4326-84e7-9764da992e0b), with no first-party request failures or browser errors during that smoke run. The original demo alias also returned HTTP 200.
- The final deployed application revision, `3657ecc`, passed the administrator permission test, the five-size layout test and touch-only marker test. The connected citizen-to-reviewer workflow passed on a separate rerun. Its [resolved record](https://reportit-udaipur-live.vercel.app/issues/RI-bf65429c-2dcf-4a5e-9712-86f6f77c4148) uses labelled synthetic evidence, live Gemini results and persisted Supabase records. The browser forced a Realtime reconnect and observed the later public updates without a manual reload.
- Some earlier production browser runs stalled waiting for the draft even though Vercel recorded successful analysis invocations. The direct production analysis probe returned HTTP 200 and validated the road category. The final browser rerun checked the analysis response and draft separately and completed in 1.3 minutes. This confirms the workflow under the tested conditions and does not establish a latency guarantee.

## Bugs discovered and fixed

- Retried publication could create concurrent Storage uploads or report a conflict after a successful write. The API now returns an existing report for identical evidence and coordinates, keeps evidence if commit status is uncertain, and distinguishes a duplicate in the UI.
- The app could announce zero report totals while the feed was loading. Analytics now shows a loading state without fabricated zero totals. Connected statistics explicitly mark illustrative records.
- One real upload attempt returned a transient error. Photo upload now retries the same bytes once at the same request-specific path for transient failures. A separate confirmed status read protects photos if the publish response is interrupted.
- A delayed device location result could overwrite a manual pin. Explicit location changes now invalidate older requests.
- Stock Free SMTP does not support editing confirmation templates. The app now supports the standard PKCE callback with a fixed destination, separately from optional custom token-hash confirmation and Google OAuth. The judge deployment uses provisioned email/password accounts.
- Anonymous browser sessions previously made a protected identity check that emitted an expected 401 in the console. The optional profile query now returns null for anonymous browsing while the protected API continues returning 401. The public Realtime client is reused without browser auth storage.
- Connected acceptance test failures initially came from overly broad selectors for wrapped form controls, a missing multipart body in the browser driver’s request metadata, and an ambiguous photo marker/list-card selector. The test now exercises the actual image input, replays the test-only captured FormData, and uses the exact results panel.
- Notes could be edited while the prior authority action was saving, and the completed action could clear that input. The note field is disabled until the current action finishes.
- The new Vercel project initially served static output and returned 404. Setting the Next.js preset and Node 22 fixed the production route.
- The administrator screen once stalled after password sign-in while fetching the private profile. The sign-in response now includes the verified profile and stale requests cannot overwrite it. A failed QA snapshot had captured the generated administrator fixture password. That password was rotated, the local snapshot redacted, and the application now clears the password field immediately on submission.

## Scope limits

The connected judge workspace contains synthetic samples, and the browser-local demo continues to use example AI. Neither represents government participation or sends external complaints. Google OAuth and self-service email delivery are provider-dependent and remain disabled. A physical phone is still needed for native camera, accuracy of device geolocation and real touch behavior in the field. Gemini outputs are advisory. Free quotas and public map tile availability can vary.

## Final submission verification

- The earlier connected production release returned HTTP 200 and rendered OSM tiles, photographic markers, and both published restoration photos. Chromium recorded zero browser console errors, uncaught errors or failed first-party requests during that smoke test. The geofence asset returned HTTP 404 on that release.
- Real Gemini validated the six synthetic civic image cases through the configured free-tier integration. It rejected the unrecognisable fixture and returned `IMPROVEMENT_VISIBLE` on the controlled before-and-after pair.
- Local PostGIS applied all four migrations. It accepted in-area and edge coordinates, rejected attempted out-of-area writes and inconsistent report coordinates, and preserved a historical out-of-area row while hiding it from public queries and hotspots.
- The final connected browser suite requires the hosted migration. A working older connected workflow does not attest to the final geofenced release.
- TypeScript, zero-warning lint, 12 unit tests and the production build passed. Local Chromium passed nine tests, including touch and five viewport sizes. Two authenticated production cases remain pending the hosted update. The production dependency audit reported zero vulnerabilities.
- The final browser-local production deployment from `9c48c9a` passed all nine Chromium cases against its public URL, including the municipal boundary, pinch, pin rejection, search, photo stories and local reporting and resolution.
- A production rerun on connected revision `3657ecc` passed the administrator permissions checks. The first full workflow attempt hit a 12-second publish-response timeout. The repeat with a 55-second response window passed the full citizen, authority and reviewer journey in 1.2 minutes. The connected test now allows this response window.
- A release credential scan found no current Gemini key, Supabase privileged key or judge password in the staged source, and only the example environment file appeared in tracked history.
