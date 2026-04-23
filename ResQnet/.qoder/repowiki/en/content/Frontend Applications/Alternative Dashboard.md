# Alternative Dashboard

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [frontend/dashboard/index.html](file://frontend/dashboard/index.html)
- [frontend/dashboard/app.js](file://frontend/dashboard/app.js)
- [frontend/dashboard/styles.css](file://frontend/dashboard/styles.css)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
The Alternative Dashboard is a streamlined administrative interface for emergency coordination, optimized for quick decision-making under stress. It presents a simplified map view with SOS markers, volunteer locations, and basic incident management controls. It also provides real-time data visualization via a heatmap overlay, priority distribution charts, and resource allocation insights. Administrative controls support system monitoring, volunteer registration and GPS tracking, and incident reporting. The interface emphasizes minimal resource usage and efficient real-time updates, integrating a lightweight Leaflet.js map and periodic analytics refreshes.

## Project Structure
The Alternative Dashboard is part of the ResQNet ecosystem, with a FastAPI backend serving APIs and WebSockets, and a frontend dashboard built with vanilla JavaScript and Leaflet.js. The backend exposes endpoints for SOS management, volunteer tracking, rescue missions, analytics, and WebSocket hubs for live updates.

```mermaid
graph TB
subgraph "Frontend"
IDX["frontend/dashboard/index.html"]
APP["frontend/dashboard/app.js"]
CSS["frontend/dashboard/styles.css"]
end
subgraph "Backend"
MAIN["backend/main.py"]
SOS_R["backend/routers/sos.py"]
VOL_R["backend/routers/volunteer.py"]
RESCUE_R["backend/routers/rescue.py"]
ANA_R["backend/routers/analytics.py"]
WS_R["backend/routers/websocket_router.py"]
SOS_M["backend/models/sos.py"]
VOL_M["backend/models/volunteer.py"]
RES_M["backend/models/rescue.py"]
CLUS["backend/services/clustering.py"]
PRI["backend/services/priority_engine.py"]
end
IDX --> APP
APP --> CSS
APP --> MAIN
MAIN --> SOS_R
MAIN --> VOL_R
MAIN --> RESCUE_R
MAIN --> ANA_R
MAIN --> WS_R
SOS_R --> SOS_M
VOL_R --> VOL_M
RESCUE_R --> RES_M
ANA_R --> CLUS
ANA_R --> PRI
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [frontend/dashboard/index.html:1-107](file://frontend/dashboard/index.html#L1-L107)
- [frontend/dashboard/app.js:1-255](file://frontend/dashboard/app.js#L1-L255)
- [frontend/dashboard/styles.css:1-258](file://frontend/dashboard/styles.css#L1-L258)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [backend/routers/rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [backend/routers/analytics.py:1-170](file://backend/routers/analytics.py#L1-L170)
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)
- [backend/main.py:100-111](file://backend/main.py#L100-L111)

## Core Components
- Live SOS feed panel: Displays incoming SOS signals with severity, status, timestamps, multilingual messages, and optional voice recordings. Includes one-click translation and claim actions.
- Tactical map panel: Renders a dark-themed Leaflet map with color-coded SOS pins and a real-time heatmap overlay generated from clustered SOS data.
- Analytics panel: Shows total and status-based SOS counts with proportional bar charts for quick situational awareness.
- Volunteer mode panel: Enables registering as a volunteer, capturing GPS location, and broadcasting availability for rescue claims.
- Real-time updates: WebSocket hub streams new SOS signals, claim events, mission updates, and volunteer movements to keep the dashboard current.

**Section sources**
- [frontend/dashboard/index.html:44-98](file://frontend/dashboard/index.html#L44-L98)
- [frontend/dashboard/app.js:28-95](file://frontend/dashboard/app.js#L28-L95)
- [frontend/dashboard/app.js:133-184](file://frontend/dashboard/app.js#L133-L184)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)

## Architecture Overview
The Alternative Dashboard integrates a browser-based UI with a FastAPI backend. The backend orchestrates SOS ingestion, priority scoring, clustering, and WebSocket broadcasting. The frontend initializes the map, loads initial datasets, and subscribes to real-time updates.

```mermaid
sequenceDiagram
participant Browser as "Dashboard Browser"
participant WS as "WebSocket Hub"
participant SOS as "SOS Router"
participant DB as "Database"
participant CL as "Clustering Service"
Browser->>WS : "Connect /ws"
WS-->>Browser : "Welcome + dashboard_count"
Browser->>SOS : "GET /api/sos?status=active&limit=100"
SOS->>DB : "Query active SOS"
DB-->>SOS : "List of SOS"
SOS-->>Browser : "SOS list"
Browser->>CL : "GET /api/analytics/heatmap"
CL->>DB : "Query active/claimed SOS"
DB-->>CL : "Raw SOS"
CL-->>Browser : "Clustered heatmap data"
WS-->>Browser : "new_sos / sos_claimed / mission_update"
Browser->>Browser : "Update map markers and stats"
```

**Diagram sources**
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/routers/sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [backend/routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [frontend/dashboard/app.js:171-184](file://frontend/dashboard/app.js#L171-L184)

## Detailed Component Analysis

### Live SOS Feed Panel
- Builds each feed item with severity badge, status, timestamp, language, and message/voice note preview.
- Provides a manual translation action that posts to the SOS translation endpoint and updates the UI.
- Enables claiming rescues for active SOS signals when a volunteer is registered; updates UI state and triggers route highlighting.

```mermaid
flowchart TD
Start(["Render SOS Item"]) --> Meta["Render metadata badges<br/>and timestamps"]
Meta --> Content["Render message or voice note"]
Content --> Actions["Render actions:<br/>Translate | Claim"]
Actions --> Translate{"Translate clicked?"}
Translate --> |Yes| PostTranslate["POST /api/sos/{id}/translate"]
PostTranslate --> UpdateUI["Update UI with translated text"]
Translate --> |No| Claim{"Claim clicked?"}
Claim --> |Yes| CheckVol["Check volunteer registered"]
CheckVol --> |No| Alert["Alert to register"]
CheckVol --> |Yes| PostClaim["POST /api/rescue/claim/{sos_id}"]
PostClaim --> UpdateState["Set status to claimed<br/>Disable buttons"]
UpdateState --> Highlight["Highlight route to victim"]
Claim --> |No| End(["Done"])
```

**Diagram sources**
- [frontend/dashboard/app.js:28-95](file://frontend/dashboard/app.js#L28-L95)
- [frontend/dashboard/app.js:73-89](file://frontend/dashboard/app.js#L73-L89)
- [backend/routers/rescue.py:30-106](file://backend/routers/rescue.py#L30-L106)

**Section sources**
- [frontend/dashboard/app.js:28-95](file://frontend/dashboard/app.js#L28-L95)
- [backend/routers/sos.py:189-231](file://backend/routers/sos.py#L189-L231)
- [backend/routers/rescue.py:30-106](file://backend/routers/rescue.py#L30-L106)

### Tactical Map Panel
- Initializes a dark-themed Leaflet map with configurable zoom and tile layer.
- Adds or updates SOS markers with color coding by status and popups with details.
- Periodically loads heatmap data from analytics to visualize SOS density.

```mermaid
sequenceDiagram
participant UI as "Dashboard UI"
participant MAP as "Leaflet Map"
participant ANA as "Analytics Router"
participant CL as "Clustering Service"
UI->>MAP : "initMap()"
UI->>ANA : "GET /api/analytics/heatmap"
ANA->>CL : "cluster_sos_signals()"
CL-->>ANA : "clusters + heatmap points"
ANA-->>UI : "heatmap payload"
UI->>MAP : "L.heatLayer(points)"
UI->>MAP : "addMapMarker(sos)"
```

**Diagram sources**
- [frontend/dashboard/app.js:133-184](file://frontend/dashboard/app.js#L133-L184)
- [backend/routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

**Section sources**
- [frontend/dashboard/app.js:133-184](file://frontend/dashboard/app.js#L133-L184)
- [backend/routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

### Analytics Panel
- Displays total SOS and counts per status with proportional bar widths derived from server-side stats.
- Uses a lightweight bar chart layout to visualize status distributions at a glance.

```mermaid
flowchart TD
Load(["Load Analytics"]) --> Stats["GET /api/sos/stats"]
Stats --> UpdateCards["Update cards:<br/>Total | Active | Claimed | Resolved"]
UpdateCards --> Bars["Compute percentages<br/>and set bar widths"]
```

**Diagram sources**
- [frontend/dashboard/app.js:97-117](file://frontend/dashboard/app.js#L97-L117)
- [backend/routers/sos.py:164-178](file://backend/routers/sos.py#L164-L178)

**Section sources**
- [frontend/dashboard/app.js:97-117](file://frontend/dashboard/app.js#L97-L117)
- [backend/routers/sos.py:164-178](file://backend/routers/sos.py#L164-L178)

### Volunteer Mode Panel
- Registers a volunteer with name, specialty, and optional GPS coordinates.
- Captures current GPS position via browser geolocation and updates UI with coordinates.
- Enables claiming rescues once registered; disables buttons until registration succeeds.

```mermaid
sequenceDiagram
participant UI as "Volunteer Panel"
participant API as "Volunteer Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
UI->>API : "POST /api/volunteer/register"
API->>DB : "Insert volunteer"
DB-->>API : "Volunteer record"
API-->>UI : "Volunteer info"
UI->>UI : "Enable claim buttons"
WS-->>UI : "volunteer_moved / joined events"
```

**Diagram sources**
- [frontend/dashboard/app.js:204-223](file://frontend/dashboard/app.js#L204-L223)
- [frontend/dashboard/app.js:235-245](file://frontend/dashboard/app.js#L235-L245)
- [backend/routers/volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [backend/routers/websocket_router.py:138-164](file://backend/routers/websocket_router.py#L138-L164)

**Section sources**
- [frontend/dashboard/app.js:204-223](file://frontend/dashboard/app.js#L204-L223)
- [frontend/dashboard/app.js:235-245](file://frontend/dashboard/app.js#L235-L245)
- [backend/routers/volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [backend/routers/websocket_router.py:138-164](file://backend/routers/websocket_router.py#L138-L164)

### Real-Time Updates via WebSocket
- Connects to the WebSocket hub and listens for events such as new SOS signals, claims, mission updates, and volunteer movements.
- Updates the SOS feed and map markers dynamically as events arrive.
- Maintains a dashboard connection count and supports victim-specific subscriptions.

```mermaid
sequenceDiagram
participant Browser as "Dashboard"
participant WS as "WebSocket /ws"
participant Hub as "ConnectionManager"
participant SOS as "SOS Router"
participant RES as "Rescue Router"
Browser->>WS : "Connect"
WS->>Hub : "Register connection"
Hub-->>Browser : "dashboard_count"
SOS-->>Hub : "Broadcast new_sos"
Hub-->>Browser : "new_sos payload"
RES-->>Hub : "Broadcast sos_claimed"
Hub-->>Browser : "sos_claimed payload"
Browser->>Browser : "Refresh feed and map"
```

**Diagram sources**
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/routers/sos.py:131-135](file://backend/routers/sos.py#L131-L135)
- [backend/routers/rescue.py:93-106](file://backend/routers/rescue.py#L93-L106)

**Section sources**
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)

### Simplified Mission Tracking Interface
- Highlights the route from the volunteer’s current location to the victim’s location upon successful claim.
- Uses a dashed line with a permanent tooltip for the volunteer’s position and fits the map bounds to the route.
- Requires volunteer GPS to be available; otherwise, route highlighting is skipped.

```mermaid
flowchart TD
Claim["SOS claimed"] --> CheckGPS{"Volunteer GPS available?"}
CheckGPS --> |No| End(["Skip highlighting"])
CheckGPS --> |Yes| Polyline["Draw route polyline"]
Polyline --> VolMarker["Add volunteer marker with tooltip"]
VolMarker --> Fit["Fit map to route bounds"]
Fit --> End
```

**Diagram sources**
- [frontend/dashboard/app.js:225-233](file://frontend/dashboard/app.js#L225-L233)
- [backend/routers/rescue.py:50-71](file://backend/routers/rescue.py#L50-L71)

**Section sources**
- [frontend/dashboard/app.js:225-233](file://frontend/dashboard/app.js#L225-L233)
- [backend/routers/rescue.py:50-71](file://backend/routers/rescue.py#L50-L71)

### Administrative Controls
- Volunteer registration and GPS capture for enabling rescue claims.
- Live stats counters for active, claimed, resolved SOS, and total volunteers.
- Priority-sorted SOS list retrieval for prioritized response.

```mermaid
classDiagram
class VolunteerPanel {
+register(name, specialty, gps?)
+detectLocation()
+claimRescue(sosId)
}
class StatsPanel {
+updateCounts()
+renderBars()
}
class SOSList {
+fetchPrioritySorted()
}
VolunteerPanel --> StatsPanel : "updates"
VolunteerPanel --> SOSList : "claims"
```

**Diagram sources**
- [frontend/dashboard/app.js:204-223](file://frontend/dashboard/app.js#L204-L223)
- [frontend/dashboard/app.js:97-117](file://frontend/dashboard/app.js#L97-L117)
- [backend/routers/sos.py:148-161](file://backend/routers/sos.py#L148-L161)

**Section sources**
- [frontend/dashboard/app.js:204-223](file://frontend/dashboard/app.js#L204-L223)
- [frontend/dashboard/app.js:97-117](file://frontend/dashboard/app.js#L97-L117)
- [backend/routers/sos.py:148-161](file://backend/routers/sos.py#L148-L161)

## Dependency Analysis
The Alternative Dashboard relies on:
- Frontend: HTML/CSS/JS with Leaflet.js and a heatmap plugin for mapping; lightweight DOM manipulation for UI updates.
- Backend: FastAPI routers for SOS, volunteer, rescue, analytics, and WebSocket; SQLAlchemy models for persistence; clustering and priority services for analytics.

```mermaid
graph LR
APP["frontend/dashboard/app.js"] --> LEAF["Leaflet.js"]
APP --> HEAT["Leaflet.heat"]
APP --> API_SOS["/api/sos/*"]
APP --> API_VOL["/api/volunteer/*"]
APP --> API_RESCUE["/api/rescue/*"]
APP --> API_ANA["/api/analytics/*"]
APP --> WS["/ws"]
API_SOS --> SOS_ROUTER["backend/routers/sos.py"]
API_VOL --> VOL_ROUTER["backend/routers/volunteer.py"]
API_RESCUE --> RESCUE_ROUTER["backend/routers/rescue.py"]
API_ANA --> ANA_ROUTER["backend/routers/analytics.py"]
WS --> WS_ROUTER["backend/routers/websocket_router.py"]
SOS_ROUTER --> SOS_MODEL["backend/models/sos.py"]
VOL_ROUTER --> VOL_MODEL["backend/models/volunteer.py"]
RESCUE_ROUTER --> RES_MODEL["backend/models/rescue.py"]
ANA_ROUTER --> CLUSTER["backend/services/clustering.py"]
ANA_ROUTER --> PRI_ENG["backend/services/priority_engine.py"]
```

**Diagram sources**
- [frontend/dashboard/app.js:102-104](file://frontend/dashboard/app.js#L102-L104)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:1-24](file://backend/routers/sos.py#L1-L24)
- [backend/routers/volunteer.py:1-17](file://backend/routers/volunteer.py#L1-L17)
- [backend/routers/rescue.py:1-22](file://backend/routers/rescue.py#L1-L22)
- [backend/routers/analytics.py:1-16](file://backend/routers/analytics.py#L1-L16)
- [backend/routers/websocket_router.py:1-11](file://backend/routers/websocket_router.py#L1-L11)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)

**Section sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

## Performance Considerations
- Lightweight map integration: Leaflet.js with a single heatmap plugin minimizes bundle size and rendering overhead.
- Efficient real-time updates: WebSocket streaming avoids polling and reduces latency for critical updates.
- Periodic analytics refresh: Heatmap data is refreshed at intervals to balance freshness and bandwidth.
- Minimal DOM updates: Feed items and stats are updated incrementally to reduce layout thrash.
- Priority-driven SOS list: Sorting by priority score ensures responders focus on the most urgent cases.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- No SOS markers on the map:
  - Verify heatmap loading succeeded and points were added to the map.
  - Confirm active SOS data was fetched and rendered.
- Translation button disabled or failing:
  - Ensure the SOS has a voice transcript or message; translations require source text.
  - Check network connectivity to the translation provider endpoint.
- Claim button disabled:
  - Register as a volunteer and ensure GPS is captured; claim actions are enabled only when registered.
- WebSocket disconnections:
  - Confirm the WebSocket endpoint is reachable and the page remains open; the manager removes dead connections automatically.
- Volunteer GPS not updating:
  - Ensure browser geolocation permissions are granted; errors are surfaced via alerts.

**Section sources**
- [frontend/dashboard/app.js:159-169](file://frontend/dashboard/app.js#L159-L169)
- [frontend/dashboard/app.js:171-180](file://frontend/dashboard/app.js#L171-L180)
- [frontend/dashboard/app.js:53-67](file://frontend/dashboard/app.js#L53-L67)
- [frontend/dashboard/app.js:73-89](file://frontend/dashboard/app.js#L73-L89)
- [frontend/dashboard/app.js:235-245](file://frontend/dashboard/app.js#L235-L245)
- [backend/routers/websocket_router.py:130-136](file://backend/routers/websocket_router.py#L130-L136)

## Conclusion
The Alternative Dashboard delivers a focused, high-impact interface for emergency coordination. Its simplified map view, real-time updates, and essential administrative controls enable rapid decision-making with minimal cognitive load. The backend’s modular design and efficient analytics services ensure reliable performance across diverse devices and environments.