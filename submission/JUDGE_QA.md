# Judge questions

| Question | Answer |
| --- | --- |
| How is this different from complaint portals? | ReportIt links a map photo, structured draft, progress and restoration evidence in one public incident story. |
| Why map-first? | A resident can recognize a nearby issue, see related incidents and browse progress without knowing an ID or department. |
| Why Gemini? | It converts visible image details into an editable draft and compares restoration photos. This reduces manual transcription during the demo. |
| How does Gemini analyze photos? | The server sends image bytes and the confirmed location or evidence context, validates structured output and shows uncertainty to the user. |
| How do you handle false reports? | Sign-in, location confirmation, photo review, duplicate suggestions, rate limits and moderation reduce misuse. They cannot prove that every image is genuine. |
| What if Gemini is wrong? | The citizen reviews the draft and staff see limitations. A human reviewer controls resolution. |
| How do you verify restoration? | Compare original and submitted photos, collect an advisory assessment and require a scoped reviewer decision. The public sees the timeline and comparison. |
| How is privacy protected? | The upload asks for review and consent. Re-encoding removes metadata. Photos intentionally published are public. Roles, ownership and raw bucket access are private. |
| Can users grant themselves authority access? | Staff assignments live in a protected database table. Server checks scope and status transitions, and RLS blocks direct public writes. |
| Why Udaipur? | A published municipal polygon makes a coherent local demonstration and enforces the same reporting area in the browser and database. |
| Can it scale? | New cities need verified boundaries, locality data, a staff-routing policy and capacity planning. The city configuration and PostGIS model provide a starting point. |
| What happens when quota runs out? | The connected app reports the limit and keeps the user's selection. The standalone demo remains available with clearly labelled example results. |
| How is it free? | Hobby and Free service tiers, compressed images, caching and request limits support the judge workload. Capacity beyond those quotas requires reassessment. |
| Is municipal participation real? | The authority desk is an internal demonstration workspace. Complaints stay inside ReportIt. |
| What is still limited? | Native camera field accuracy, self-service email and OAuth, and operational validation with a municipal partner remain outside the tested demo. See the current [release status](../IMPLEMENTATION_STATUS.md). |
| What comes after the hackathon? | Run a consenting local pilot, verify evidence and routing quality, and establish an accountable moderation and review process with a willing partner. |
