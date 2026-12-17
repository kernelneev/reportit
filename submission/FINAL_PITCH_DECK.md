# ReportIt v1.0 · Ten-slide presentation

## 1 · ReportIt — See it. Report it. Get it fixed.

- **On screen** — A civic photo map for Udaipur. Local Impact · Build with Gemini Mini Hackathon.
- **Visual** — [Desktop municipal map](../docs/screenshots/desktop-map.png).
- **Speaker notes** — Open directly on the product. The outline is Udaipur’s supported municipal area, and the photos are clearly labelled illustrative incidents.

## 2 · The problem with existing civic reporting

- **On screen** — A photo needs a place, an actionable request and visible follow-up.
- **Visual** — Three boxes labelled Photo, Inspection request and Follow-up.
- **Speaker notes** — A picture can show damage, but residents and reviewers need enough location and context to act. It should also be possible to see how a case was handled.

## 3 · Our map-first solution

- **On screen** — Explore, photograph, confirm, review and publish.
- **Visual** — [Incident story](../docs/screenshots/incident-viewer.png).
- **Speaker notes** — A resident can find a nearby report first, open its story or publish a new one. They confirm where the issue is before asking Gemini to draft it.

## 4 · Snap Map-inspired civic intelligence for Udaipur

- **On screen** — Photographic clusters · Status colors · Unresolved hotspots · Udaipur-only navigation.
- **Visual** — [Photo clusters](../docs/screenshots/photographic-clusters.png) and [activity hotspots](../docs/screenshots/civic-hotspots.png).
- **Speaker notes** — A published municipal polygon gives the demo a clear service area. Hotspots reflect submitted reports and can be biased by where people report.

## 5 · Gemini-powered multimodal analysis

- **On screen** — Photo and confirmed location → structured, editable draft.
- **Visual** — [Photograph analysis](../docs/screenshots/gemini-analysis.png) and [formal complaint](../docs/screenshots/formal-complaint.png).
- **Speaker notes** — Show the actual model response. It describes what appears visible, assigns a candidate category and severity, and drafts public text and a formal complaint. The user reviews the result.

## 6 · Transparent reporting-to-resolution workflow

- **On screen** — Reported → Acknowledged → In progress → Review pending → Resolved.
- **Visual** — [Authority desk](../docs/screenshots/authority-dashboard.png) and [public comparison](../docs/screenshots/restoration-comparison.png).
- **Speaker notes** — Demonstration authority and reviewer have separate permissions. The reviewer sees the original and new evidence, Gemini’s advisory assessment and its limitations before deciding.

## 7 · Technical architecture and responsible AI

- **On screen** — Next.js/Vercel · Supabase Auth and PostGIS · Supabase Storage and Realtime · Gemini · Leaflet and OpenStreetMap.
- **Visual** — [System architecture diagram](../README.md#system-architecture).
- **Speaker notes** — Keys remain server-side. PostGIS validates the service area. Geofenced public records and scoped staff permissions limit exposure. Request limits and caching support free-tier use.

## 8 · Local impact and future scalability

- **On screen** — Show the issue, the response and the repair evidence in one place.
- **Visual** — [Mobile city map](../docs/screenshots/mobile-map.png).
- **Speaker notes** — Begin with a consenting Udaipur pilot. Wider coverage would need local boundaries, routing, governance and capacity testing. The demo establishes a working workflow, with impact measurement left to a pilot.

## 9 · Live demonstration

- **On screen** — Find a photo → generate a draft → publish → compare evidence → approve resolution.
- **Visual** — Live browser windows or [a verified resolved incident](https://reportit-udaipur-live.vercel.app/issues/RI-ed369315-67fe-4e57-bbbe-9fd78b98668b).
- **Speaker notes** — Confirm release status before recording. While the migration is pending, use the labelled demo for the city boundary and the connected site for real Gemini and the resolution workflow. Keep the two modes visibly distinct.

## 10 · Closing statement

- **On screen** — ReportIt. See it. Report it. Get it fixed.
- **Visual** — [Resolved incident story](../docs/screenshots/resolved-incident.png) or city map.
- **Speaker notes** — A civic report should have a visible outcome. ReportIt puts the original photo, local context and the evidence behind closure in one place.
