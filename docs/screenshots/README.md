# Screenshot and demonstration evidence

These are actual Chromium captures from the ReportIt application. The desktop and mobile maps, hotspots, photo clusters, and incident viewer come from the [Udaipur-only browser-local demo](https://reportit-udaipur.vercel.app/). The Gemini draft, formal complaint, authority, and resolution images are from the [connected judge workspace](https://reportit-udaipur-live.vercel.app/) on its earlier live revision. In the connected captures Gemini actually processed synthetic photographs. The geofenced connected release is staged, as documented in the [release status](../../IMPLEMENTATION_STATUS.md).

| Screenshot | What it shows |
| --- | --- |
| [Desktop map](desktop-map.png) | Full municipal outline, exterior mask, photo markers and navigation |
| [Mobile map](mobile-map.png) | The same bounded map and touch controls |
| [Civic hotspots](civic-hotspots.png) | Unresolved activity weighted by estimated severity |
| [Photographic clusters](photographic-clusters.png) | Photo cluster and neighbourhood gallery |
| [Incident viewer](incident-viewer.png) | Individual incident photograph, status and story |
| [Gemini analysis](gemini-analysis.png) | An editable draft returned from a real image analysis request |
| [Formal complaint](formal-complaint.png) | The generated inspection request before publication |
| [Authority dashboard](authority-dashboard.png) | An illustrative case and advisory evidence review in the scoped internal workspace |
| [Resolved incident](resolved-incident.png) | Public lifecycle after a human reviewer approved the fixture |
| [Restoration comparison](restoration-comparison.png) | Original and after photos loaded from the public report |

## Image and map sources

- The project uses synthetic photographs generated for the ReportIt demonstration. The [before image](../../public/demo/road-before.jpg) and [after image](../../public/demo/road-after.jpg) are the controlled upload pair. Other sample issue images come from the same [fixture set](../../public/demo). The images are supplied here for the project demonstration. No third-party stock photo license is claimed for them.
- Map images in the screenshots come from OpenStreetMap, with on-screen attribution. The data is licensed under ODbL. The tiles are displayed through the public service subject to its usage policy. [OpenStreetMap copyright](https://www.openstreetmap.org/copyright) · [Tile policy](https://operations.osmfoundation.org/policies/tiles/)
- The boundary uses the published Swachh Bharat Mission urban local body polygon, marked CC0 1.0 by the distributor. The exact geographic source and survey-date limitation are documented in the [gameplan](../../GAMEPLAN.md#udaipur-service-area).
