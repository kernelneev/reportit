# Implementation status

The local demonstration supports the complete citizen-to-reviewer workflow. It includes Leaflet mapping and photographs, filtering, clusters, report drafts, an internal authority queue, restoration evidence, independent reviewer approval, a public activity record, and analytics calculated from stored demo records.

The public demonstration is deployed at [reportit-udaipur.vercel.app](https://reportit-udaipur.vercel.app/) on Vercel Hobby. The source is in the private [ReportIt GitHub repository](https://github.com/kernelneev/reportit).

## Verification

- Production build and strict TypeScript validation passed.
- ESLint and domain tests passed.
- Two Playwright tests passed. One covers citizen publishing through restoration and reviewer confirmation. The other covers the narrow-screen map, filters, and reporting access.
- The two SQL migrations applied to local PostgreSQL/PostGIS with Supabase table stubs. Database assertions covered proximity, public visibility, restricted status editing and role assignment, privileged RPC permissions, moderation visibility, and rate windows.

## Connected-service acceptance

Supabase migrations and storage policies, Auth and Realtime integration, and the Gemini service are implemented. The project still needs a specific Supabase Free instance and Gemini project with billing disabled. Run the connected workflow on those real services before treating it as verified. Also test native camera capture and location permission handling on a physical phone, and verify the deployed tile provider on the event network.

Demonstration identities and data are browser-local. Synthetic comparisons are explicitly labelled. All authorities operate as internal ReportIt queues. No action is delivered to a municipal office.
