# ReportIt v1.0 · Judge questions

| Question | Answer |
| --- | --- |
| What makes it different? | A resident can discover issues visually and follow the same public record from an original photo to reviewed restoration. |
| What does Gemini add? | It drafts visible evidence, category, severity, public text, routing suggestions and a formal complaint. It also compares before and after photos for an advisory assessment. |
| How is it multimodal? | The server sends image bytes with relevant text context and validates the model’s structured response. Before-and-after assessment uses two images. |
| How does geofencing work? | A published municipal polygon masks the map exterior and determines the zoom floor. The browser checks the point, and the PostGIS migration uses ST_Covers, including boundary edges. The hosted connected update is staged. |
| What does Supabase do? | Auth identifies users. Postgres stores the reports and private roles, with PostGIS for location checks. Private Storage holds photographs, and Realtime propagates report updates. |
| What about false reports? | Sign-in, explicit location confirmation, publication consent, request limits, and moderation reduce misuse. Staff can inspect the evidence, and photos alone do not establish authenticity. |
| What about duplicates? | Nearby reports can be suggested, and a connected comparison can return candidate matches. It never automatically merges reports. Replaying the same publish request returns the existing report. |
| What if the model is uncertain? | The user sees limitations and can edit before publishing. Staff see the supporting photos and advice. A human reviewer decides closure. |
| How is a repair verified? | The authority submits later evidence, Gemini compares it with the original, and a scoped reviewer approves or rejects the result. The comparison and decision are public. |
| How do you protect users? | Public images go through an explicit consent step and metadata is removed during re-encoding. The service keys, staff assignments, owner association and raw bucket access are private. |
| Who can act as authority? | Account identity is authenticated by Supabase. Staff roles are assigned in protected data, and server checks enforce permissions and report-state transitions. |
| What if a free quota is exhausted? | Connected mode reports the error and keeps the selected photo for retry. A separate browser-local demo offers explicitly labelled example AI. |
| Is a municipality using it? | The authority desk is an internal demonstration. ReportIt has no government partnership and sends no complaints outside the app. |
| How would it scale? | Verified local polygons and routing policies are needed for each city, plus moderation ownership, quota planning and a consenting local pilot. |
