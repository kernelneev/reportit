# Gemini integration

- Citizen analysis sends an uploaded photograph and confirmed location context to a configured multimodal Gemini model. A structured response describes visible evidence, category, severity, uncertainty, suggested routing, public text and a formal complaint draft.
- A separate request can compare candidate incidents or summarize an area. These results are advisory and records are never merged automatically.
- Restoration compares the original photo with the submitted evidence. The assessment gives a verdict, remaining concerns, confidence, evidence limitations and review guidance. An authorized human decides the status.
- Credentials stay on the server. ReportIt validates responses, caches repeated requests, sets request limits and surfaces provider failures. A connected request can be retried after a quota or service error. The standalone demo labels its example output.
