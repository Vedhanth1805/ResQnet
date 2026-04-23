# Volunteer Dashboard

<cite>
**Referenced Files in This Document**
- [index.html](file://frontend/volunteer-dashboard/index.html)
- [app.js](file://frontend/volunteer-dashboard/app.js)
- [style.css](file://frontend/volunteer-dashboard/style.css)
- [main.py](file://backend/main.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [sos.py](file://backend/routers/sos.py)
- [volunteer.py](file://backend/routers/volunteer.py)
- [rescue.py](file://backend/routers/rescue.py)
- [analytics.py](file://backend/routers/analytics.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [clustering.py](file://backend/services/clustering.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [database.py](file://backend/database.py)
- [README.md](file://README.md)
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
10. [Appendices](#appendices)

## Introduction
The ResQnet Volunteer Dashboard is a command center interface designed for emergency responders. It provides real-time visibility into SOS incidents, interactive map visualization with color-coded markers, priority-based incident listings, and mission assignment controls. The dashboard integrates with a WebSocket-based real-time stream to reflect live updates, supports volunteer registration and profile management, and offers mission tracking with route visualization and ETA updates. The frontend is built with vanilla JavaScript and Leaflet.js, styled with a dark theme optimized for desktop and tablet use.

## Project Structure
The volunteer dashboard resides in the frontend/volunteer-dashboard directory and is served by the backend FastAPI application. The backend exposes REST APIs and WebSocket endpoints that the frontend consumes to render live feeds, manage SOS incidents, and track missions.

```mermaid
graph TB
subgraph "Frontend"
HD["HTML: index.html"]
JS["JS: app.js"]
CSS["CSS: style.css"]
end
subgraph "Backend"
API["FastAPI: main.py"]
WS["WebSocket: websocket_router.py"]
SOSR["Router: sos.py"]
VOLR["Router: volunteer.py"]
RESR["Router: rescue.py"]
ANAR["Router: analytics.py"]
PRI["Service: priority_engine.py"]
CLU["Service: clustering.py"]
RTG["Service: routing_service.py"]
DB["Database: database.py"]
end
HD --> JS
JS --> API
JS --> WS
API --> SOSR
API --> VOLR
API --> RESR
API --> ANAR
SOSR --> PRI
ANAR --> CLU
RESR --> RTG
SOSR --> RTG
API --> DB
```

**Diagram sources**
- [index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)
- [style.css:1-278](file://frontend/volunteer-dashboard/style.css#L1-L278)
- [main.py:1-136](file://backend/main.py#L1-L136)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [analytics.py:1-170](file://backend/routers/analytics.py#L1-L170)
- [priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [database.py:1-57](file://backend/database.py#L1-L57)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)
- [main.py:93-111](file://backend/main.py#L93-L111)

## Core Components
- Real-time map visualization using Leaflet.js with:
  - Color-coded SOS markers based on severity
  - Heatmap overlay generated from clustered SOS signals
  - Route highlighting between volunteer and victim
- Priority-based SOS feed:
  - Sorting by computed priority score
  - Severity filtering badges
- Interactive mission controls:
  - One-click rescue claim per SOS
  - Duplicate prevention at the database level
- WebSocket-based live updates:
  - Live incident streams
  - Volunteer movement notifications
  - Mission status and route updates
- Volunteer registration and profile management:
  - Specialty selection
  - GPS capture and storage
  - Availability toggles
- Mission assignment workflow:
  - SOS claim with automatic route calculation
  - Status updates (en route, on scene, completed, aborted)
  - Progress tracking with ETA and distance

**Section sources**
- [app.js:175-223](file://frontend/volunteer-dashboard/app.js#L175-L223)
- [app.js:137-157](file://frontend/volunteer-dashboard/app.js#L137-L157)
- [app.js:225-261](file://frontend/volunteer-dashboard/app.js#L225-L261)
- [sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)

## Architecture Overview
The dashboard architecture centers on a WebSocket hub broadcasting real-time events to all connected dashboards. The frontend initializes a WebSocket connection, listens for events, and updates the SOS feed and map. REST endpoints handle SOS submission, listing, translation, and resolution, as well as volunteer registration and mission lifecycle management.

```mermaid
sequenceDiagram
participant Client as "Volunteer Dashboard"
participant WS as "WebSocket Hub"
participant API as "REST API"
participant SOS as "SOS Router"
participant VOL as "Volunteer Router"
participant RES as "Rescue Router"
Client->>WS : Connect /ws
WS-->>Client : "connected" with dashboard count
Client->>API : GET /api/sos?status=active&limit=100
API-->>Client : SOS list (sorted by priority)
Client->>API : POST /api/rescue/claim/{sos_id}?volunteer_id={id}
API->>RES : claim_rescue()
RES-->>WS : Broadcast "sos_claimed" with route data
WS-->>Client : Receive "sos_claimed"
Client->>API : GET /api/analytics/heatmap
API->>SOS : list SOS stats
API-->>Client : Heatmap data (clusters)
Client->>API : POST /api/volunteer/register
API->>VOL : register_volunteer()
VOL-->>WS : Broadcast "volunteer_joined"
WS-->>Client : Receive "volunteer_joined"
```

**Diagram sources**
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [app.js:277-293](file://frontend/volunteer-dashboard/app.js#L277-L293)

## Detailed Component Analysis

### Real-Time Map Visualization with Leaflet.js
The map is initialized with dark-themed tiles and layered groups for markers and routes. SOS signals are rendered as colored circle markers reflecting status and severity. A heatmap overlay is periodically refreshed from analytics endpoints. Route highlighting displays the path between the volunteer’s current location and the SOS location.

Key behaviors:
- Initialize map and tile layer
- Add or update markers on SOS events
- Render heatmap overlay from clustered SOS data
- Highlight route between volunteer and victim

```mermaid
flowchart TD
Start(["Map Init"]) --> Tiles["Add tile layer"]
Tiles --> Layers["Create markers and route layers"]
Layers --> Events{"WebSocket Event?"}
Events --> |new_sos| AddMarker["addMapMarker()"]
Events --> |sos_update/sos_claimed/mission_update| UpdateMarker["Update marker and stats"]
AddMarker --> Heatmap["loadHeatmap()"]
UpdateMarker --> Heatmap
Heatmap --> Periodic["Every 30s refresh"]
Periodic --> Heatmap
```

**Diagram sources**
- [app.js:175-223](file://frontend/volunteer-dashboard/app.js#L175-L223)
- [app.js:199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)
- [app.js:287-293](file://frontend/volunteer-dashboard/app.js#L287-L293)

**Section sources**
- [app.js:175-223](file://frontend/volunteer-dashboard/app.js#L175-L223)
- [app.js:199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)
- [app.js:287-293](file://frontend/volunteer-dashboard/app.js#L287-L293)

### Priority-Based SOS Listing and Severity Filtering
The SOS feed is sorted by priority score, computed by combining severity, time decay, proximity to available volunteers, and optional risk zone bonuses. The frontend renders severity badges and filters by status for live updates.

Implementation highlights:
- Fetch active SOS list with priority ordering
- Sort and render cards with severity labels and metadata
- Translate button for non-English transcripts
- Real-time updates via WebSocket for new SOS, claim, and resolution events

```mermaid
flowchart TD
Load(["Load Active SOS"]) --> Fetch["GET /api/sos?status=active&limit=100"]
Fetch --> Sort["Sort by priority_score desc"]
Sort --> Render["Render SOS cards with severity badges"]
WS["WebSocket Message"] --> Type{"Message Type"}
Type --> |new_sos| Add["Add or update SOS"]
Type --> |sos_update| Update["Update SOS and stats"]
Type --> |sos_claimed| Claim["Mark SOS as claimed"]
Type --> |mission_update| Mission["Update mission status"]
Add --> Render
Update --> Render
Claim --> Render
Mission --> Render
```

**Diagram sources**
- [sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [app.js:137-157](file://frontend/volunteer-dashboard/app.js#L137-L157)
- [app.js:22-31](file://frontend/volunteer-dashboard/app.js#L22-L31)

**Section sources**
- [sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [app.js:137-157](file://frontend/volunteer-dashboard/app.js#L137-L157)
- [priority_engine.py:99-127](file://backend/services/priority_engine.py#L99-L127)

### Volunteer Registration and Profile Management
Volunteers can register with name, specialty, and optional GPS coordinates. The system stores volunteer details and reflects join events to all dashboards. GPS location updates are persisted and broadcast to keep the map synchronized.

Key flows:
- Registration endpoint with optional location
- Local storage persistence of volunteer identity
- Location update endpoint with timestamping
- Broadcast of volunteer movement for live tracking

```mermaid
sequenceDiagram
participant UI as "Volunteer Card"
participant API as "Volunteer Router"
participant WS as "WebSocket Hub"
participant DB as "Database"
UI->>API : POST /api/volunteer/register
API->>DB : Insert volunteer
API-->>UI : Volunteer object
API-->>WS : Broadcast "volunteer_joined"
UI->>API : PATCH /api/volunteer/{id}/location
API->>DB : Update coordinates and last_seen
API-->>WS : Broadcast "volunteer_moved"
```

**Diagram sources**
- [volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)

**Section sources**
- [volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)
- [app.js:225-261](file://frontend/volunteer-dashboard/app.js#L225-L261)

### Mission Assignment Workflow and Status Tracking
Volunteers claim SOS incidents through a one-click action. The backend prevents duplicates, calculates the route if the volunteer has location data, and records a mission. Subsequent status updates adjust volunteer availability and SOS status, with live route recalculations and ETA updates.

```mermaid
sequenceDiagram
participant UI as "Dashboard UI"
participant API as "Rescue Router"
participant SOS as "SOS Router"
participant WS as "WebSocket Hub"
participant DB as "Database"
UI->>API : POST /api/rescue/claim/{sos_id}?volunteer_id={id}
API->>DB : Validate SOS status and volunteer
API->>DB : Create mission, update SOS and volunteer
API-->>WS : Broadcast "sos_claimed" with route data
WS-->>UI : Update SOS card and map route
UI->>API : PATCH /api/rescue/{mission_id}/status
API->>DB : Update mission and SOS status
API-->>WS : Broadcast "mission_update"
WS-->>UI : Refresh stats and route
```

**Diagram sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [sos.py:334-343](file://backend/routers/sos.py#L334-L343)
- [app.js:120-131](file://frontend/volunteer-dashboard/app.js#L120-L131)
- [app.js:160-173](file://frontend/volunteer-dashboard/app.js#L160-L173)

**Section sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [sos.py:334-343](file://backend/routers/sos.py#L334-L343)
- [app.js:120-131](file://frontend/volunteer-dashboard/app.js#L120-L131)
- [app.js:160-173](file://frontend/volunteer-dashboard/app.js#L160-L173)

### WebSocket-Based Real-Time Updates
The WebSocket hub maintains a list of active connections and supports targeted subscriptions for victim tracking. Clients receive welcome messages, connection counts, and targeted updates for specific SOS channels. The dashboard listens for events and updates UI components accordingly.

```mermaid
sequenceDiagram
participant Client as "Dashboard"
participant Hub as "ConnectionManager"
participant WS as "WebSocket Endpoint"
Client->>WS : Connect /ws
WS->>Hub : connect()
Hub-->>Client : "connected" with dashboard count
Client->>WS : Subscribe to SOS channel (optional)
WS->>Hub : subscribe_to_sos()
loop Live Events
WS-->>Client : "new_sos"/"sos_claimed"/"mission_update"
end
```

**Diagram sources**
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [websocket_router.py:138-164](file://backend/routers/websocket_router.py#L138-L164)
- [app.js:22-31](file://frontend/volunteer-dashboard/app.js#L22-L31)

**Section sources**
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [websocket_router.py:138-164](file://backend/routers/websocket_router.py#L138-L164)
- [app.js:22-31](file://frontend/volunteer-dashboard/app.js#L22-L31)

### Real-Time Data Synchronization and Dynamic Overlays
The dashboard synchronizes in real time with backend events and periodic analytics pulls:
- Live SOS feed updates via WebSocket
- Periodic heatmap refresh from analytics clustering
- Volunteer location updates for route recalculations
- Mission status and ETA updates for victim tracking

```mermaid
flowchart TD
WS["WebSocket Events"] --> Update["Update SOS list and stats"]
Timer["Every 30s"] --> Heatmap["GET /api/analytics/heatmap"]
Heatmap --> Overlay["Render heatmap overlay"]
Location["Volunteer location updates"] --> Route["Recalculate route and ETA"]
Route --> Update
Update --> UI["Refresh map and cards"]
```

**Diagram sources**
- [app.js:22-31](file://frontend/volunteer-dashboard/app.js#L22-L31)
- [app.js:199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)
- [app.js:287-293](file://frontend/volunteer-dashboard/app.js#L287-L293)
- [rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)

**Section sources**
- [app.js:22-31](file://frontend/volunteer-dashboard/app.js#L22-L31)
- [app.js:199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)
- [app.js:287-293](file://frontend/volunteer-dashboard/app.js#L287-L293)
- [rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)

### Responsive Design Patterns for Desktop and Tablet
The dashboard employs a CSS grid layout with a sidebar, topbar, and three-column content area optimized for larger screens. Scrollbars and hover effects enhance usability. The map occupies the full content area with rounded corners and dark theme styling.

Key design elements:
- Sidebar navigation with hover expansion
- Topbar with live status indicators and stat pills
- Card-based layout with animated transitions
- Leaflet container overrides for dark theme compatibility

**Section sources**
- [index.html:14-147](file://frontend/volunteer-dashboard/index.html#L14-L147)
- [style.css:55-278](file://frontend/volunteer-dashboard/style.css#L55-L278)

## Dependency Analysis
The frontend depends on Leaflet.js and its heatmap plugin for map rendering and overlays. The backend orchestrates data through routers and services, with the WebSocket hub coordinating real-time updates across clients.

```mermaid
graph TB
JS["app.js"]
HTML["index.html"]
CSS["style.css"]
LEAF["Leaflet.js"]
HEAT["Leaflet.heat"]
HTML --> JS
JS --> LEAF
JS --> HEAT
JS --> API["REST API Endpoints"]
API --> Routers["Routers (sos, volunteer, rescue, analytics)"]
Routers --> Services["Services (priority_engine, clustering, routing)"]
Routers --> DB["Database"]
```

**Diagram sources**
- [index.html:9-138](file://frontend/volunteer-dashboard/index.html#L9-L138)
- [app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)
- [main.py:93-98](file://backend/main.py#L93-L98)

**Section sources**
- [index.html:9-138](file://frontend/volunteer-dashboard/index.html#L9-L138)
- [app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)
- [main.py:93-98](file://backend/main.py#L93-L98)

## Performance Considerations
- Map rendering:
  - Use layer groups to efficiently manage markers and routes
  - Debounce or throttle frequent updates to reduce reflows
- Data fetching:
  - Limit SOS lists with appropriate limits and pagination
  - Cache frequently accessed stats and heatmap data
- WebSocket:
  - Implement ping/pong to detect stale connections
  - Batch updates when multiple events arrive rapidly
- Routing:
  - Cache route calculations for static locations
  - Use nearest road snapping to improve accuracy and reduce errors

## Troubleshooting Guide
Common issues and resolutions:
- WebSocket disconnections:
  - The client attempts to reconnect automatically; verify network connectivity and server logs
- SOS not appearing:
  - Confirm SOS creation endpoint and verify backend routing
  - Check that the SOS status is active and within the priority list limit
- Claim button disabled:
  - Ensure volunteer registration succeeded and the SOS is still active
- Map not updating:
  - Verify heatmap endpoint returns data and the layer is properly added
- Route not calculated:
  - Confirm volunteer has a valid location and routing service is reachable

**Section sources**
- [app.js:13-21](file://frontend/volunteer-dashboard/app.js#L13-L21)
- [sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [app.js:199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

## Conclusion
The ResQnet Volunteer Dashboard delivers a comprehensive command center experience with real-time SOS feeds, interactive mapping, and mission lifecycle management. Its modular backend architecture, robust WebSocket hub, and priority-driven workflows support efficient emergency response coordination. The frontend’s responsive design and dark theme optimize usability across devices, enabling responders to act quickly and confidently during incidents.

## Appendices

### API and WebSocket Reference
- REST endpoints:
  - SOS: list, create, stats, translate, resolve, tracking, route
  - Volunteer: register, list, get, update location, update status
  - Rescue: claim, update status, list active, update location, mission route
  - Analytics: heatmap, risk zones, priority list, route, coverage, stats
- WebSocket events:
  - new_sos, sos_claimed, sos_resolved, sos_update, volunteer_joined, volunteer_moved, dashboard_count, victim_update

**Section sources**
- [README.md:71-114](file://README.md#L71-L114)
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [volunteer.py:41-102](file://backend/routers/volunteer.py#L41-L102)
- [rescue.py:30-281](file://backend/routers/rescue.py#L30-L281)
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [websocket_router.py:90-164](file://backend/routers/websocket_router.py#L90-L164)