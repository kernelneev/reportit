# ReportIt architecture

| Surface | Implementation |
| --- | --- |
| Map discovery | Leaflet and attributed OpenStreetMap tiles. The city boundary defines the zoom floor and an opaque exterior mask. The overview opens in photo mode. Users can toggle severity-weighted unresolved activity or opt into zoom-based layer switching. Photo markers and galleries share the filtered report data. |
| Citizen workflow | Browser camera or upload, EXIF and manual location confirmation, optional server reverse geocoding, Gemini draft, citizen edits and explicit publication. |
| Origin and storage | Next.js route handlers validate input and permissions. Supabase Auth establishes identity. PostgreSQL separates public report data from private ownership, flags and roles. PostGIS supports proximity and hotspots. Private Storage holds re-encoded full photos and thumbnails. |
| Public updates | Supabase Postgres Changes applies inserts and updates to individual records. Snapshot reconciliation repairs gaps after reconnect or tab return, and periodically corrects rows no longer delivered under RLS. Browser storage propagates explicit demo data across tabs. |
| Resolution | Assigned authority records progress and submits restoration. Gemini compares the evidence and returns validated structured output. Only a reviewer can approve resolution or reject evidence. The public story and timeline use the same incident state. |
| Free deployment | GitHub for source, Vercel Hobby for the application, Supabase Free for connected data and eligible Google AI Studio free quota for Gemini. No external tools or paid grounding are requested from Gemini. |

The map feed excludes private ownership and credentials. Map search stays on public report data. Reverse geocoding is explicit, cached, rate limited and optional. Gemini analysis uses server-only credentials and database-backed quotas. Photos are published only with consent and previewed via lightweight thumbnails. The demo flag is explicit and is never selected automatically after a failed real provider request.
