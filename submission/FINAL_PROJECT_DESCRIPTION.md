# ReportIt v1.0

**See it. Report it. Get it fixed.**

**Local Impact · Build with Gemini Mini Hackathon · Google Cloud Community Days Udaipur 2026**

## Problem and solution

A resident can photograph a pothole, waste pile or open manhole in seconds. It takes longer to explain where it is, write an actionable report and find out what happened afterward. ReportIt connects the photograph, confirmed location, inspection request, progress and restoration evidence in one public incident story.

The map opens directly into Udaipur. Photo clusters and status colors help residents find nearby issues. Activity highlights concentrations of unresolved reports. Citizens can upload a photograph and review a draft before publishing. Demonstration staff acknowledge it, document work and submit new evidence. A separate human reviewer decides whether to close it, and that decision updates the public story and marker.

## Innovation and Gemini integration

Google Gemini 3.1 Flash-Lite uses photo evidence and confirmed location context to suggest a classification, visible severity, public description, formal complaint and routing. A separate multimodal request compares before and after photos and reports visible changes and evidence limitations. Structured data is validated, and people confirm the location, review publication and decide closure. Model output is advisory.

## Stack and release status

Next.js and TypeScript run on Vercel Hobby. Supabase Free provides authentication, PostgreSQL/PostGIS, Storage and Realtime. Leaflet displays OpenStreetMap tiles and the published Udaipur municipal shape. The connected public build has demonstrated genuine Gemini, hosted persistence and human resolution. The newer municipal map is verified on the public browser-local demo. Its connected deployment is staged pending the hosted PostGIS migration and final acceptance.

## Local impact and next steps

A shared public timeline would let participating residents and community teams follow documented issues from the first photo to evidence of repair. The current fixtures are illustrative. The authority desk is a demonstration and complaints stay inside ReportIt. Public sign-up, on-device field validation and a consenting municipal pilot remain future work. Extending to another city would require verified boundaries, local routing and suitable governance.
