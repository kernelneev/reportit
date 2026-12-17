# ReportIt Phase 3

## Udaipur service area

The only enabled city is Udaipur, Rajasthan. The municipal service area uses ULB code `800623`, labelled `UDAIPUR (M CL)` and marked approved in the Swachh Bharat Mission (Urban) dataset. The [local GeoJSON](public/geojson/udaipur-boundary.geojson) was retrieved on 17 December 2026 from [bharatlas](https://bharatlas.com/view/sbm_ulbs). The distributor and [upstream Indian Open Maps release](https://github.com/ramSeraph/indian_admin_boundaries/releases/tag/urban) list the boundary under CC0 1.0. The source supplies municipal urban local body coverage. Its survey and effective dates are unspecified, so recent boundary changes may be absent.

The Leaflet map fits the municipal extent, constrains navigation and covers the exterior with an opaque mask. The same polygon governs reporting through a browser point check and PostGIS `ST_Covers`. Before replacing the boundary, verify a published municipal update and synchronize the public GeoJSON, TypeScript geometry and a new SQL migration. Existing reports outside the service area stay in storage with their original coordinates and moderation state.

Keep the map-first product, existing data model and public demo. The release goal is one verified connected loop: a citizen submits a photograph, Gemini returns a structured draft, Supabase persists the record and private evidence, an assigned authority posts progress and submits restoration, a reviewer decides, and the public map updates without a manual refresh.

The approved Supabase Free project is dedicated to the connected judge workspace. Use the approved AI Studio key from its billing-disabled project and verify the configured Flash-Lite model directly. Keep the browser-local demo on its existing Vercel Hobby alias. Use a separate connected Hobby project so judges can still access either path.

Priorities: verify live service wiring and authorization, make publication and duplicate retries recoverable, exercise the full browser workflow, then confirm layout and production behavior. Keep public email signup and Google sign-in off until their providers are configured. This is a judge workspace with individually provisioned roles and illustrative records, not a municipal reporting service.
