# Victim Tracker Interface

<cite>
**Referenced Files in This Document**
- [index.html](file://frontend/victim-tracker/index.html)
- [app.js](file://frontend/victim-tracker/app.js)
- [index.html](file://frontend/victim-app/index.html)
- [app.js](file://frontend/victim-app/app.js)
- [main.js](file://backend/main.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [sos.py](file://backend/routers/sos.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [sos.py](file://backend/models/sos.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [rescue.py](file://backend/models/rescue.py)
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

## Introduction
This document describes the Victim Tracker Interface used by victims to monitor real-time rescue progress. It covers the embedded map implementation, live location updates, volunteer proximity indicators, route visualization, SOS tracking workflow, and the victim-side controls for location sharing and privacy. It also documents the real-time integration with Leaflet.js, WebSocket-based updates, and mobile-friendly design, along with technical considerations for location accuracy, battery optimization, and secure location sharing.

## Project Structure
The Victim Tracker Interface consists of:
- A victim-facing tracker page that displays live rescue progress, volunteer location, ETA, and route.
- A victim app that submits SOS signals, captures GPS, and shows rescue tracking.
- A backend that exposes SOS tracking endpoints, WebSocket hubs, and routing services.

```mermaid
graph TB
subgraph "Frontend"
VT["Victim Tracker<br/>index.html + app.js"]
VA["Victim App<br/>index.html + app.js"]
end
subgraph "Backend"
API["FastAPI App<br/>main.py"]
WS["WebSocket Router<br/>websocket_router.py"]
SOSR["SOS Router<br/>sos.py"]
ROUTE["Routing Service<br/>routing_service.py"]
MODELS["Models<br/>sos.py, volunteer.py, rescue.py"]
end
VA --> API
VT --> API
API --> SOSR
API --> WS
API --> ROUTE
SOSR --> MODELS
ROUTE --> MODELS
```

**Diagram sources**
- [main.js:76-136](file://backend/main.py#L76-L136)
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)

## Core Components
- Victim Tracker Page: Displays live rescue progress, ETA, distance, volunteer info, and an embedded map with route visualization.
- Victim App: Submits SOS, captures GPS, shows rescue tracking, and supports offline queue and voice triggers.
- Backend SOS Tracking Endpoint: Returns SOS status, assigned volunteer, mission, and route data.
- WebSocket Hub: Streams real-time updates to victim tracker and dashboards.
- Routing Service: Calculates routes, ETAs, and polylines for visualization.

**Section sources**
- [index.html:1-460](file://frontend/victim-tracker/index.html#L1-L460)
- [app.js:1-431](file://frontend/victim-tracker/app.js#L1-L431)
- [index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [app.js:723-800](file://frontend/victim-app/app.js#L723-L800)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

## Architecture Overview
The victim tracker integrates with the backend via:
- HTTP endpoint for initial tracking data.
- WebSocket for live updates on volunteer movement and status changes.
- Leaflet.js for map rendering and route visualization.

```mermaid
sequenceDiagram
participant Victim as "Victim Tracker"
participant API as "Backend API"
participant WS as "WebSocket Router"
participant DB as "Database"
participant Route as "Routing Service"
Victim->>API : GET /api/sos/{sos_id}/tracking
API->>DB : Query SOS, volunteer, mission
API->>Route : Calculate route (if volunteer has location)
Route-->>API : Route result (polyline, ETA, distance)
API-->>Victim : Tracking payload (volunteer, mission, route)
Victim->>WS : Connect ws : //host/ws/victim/{sos_id}
loop Real-time updates
WS-->>Victim : {type : "victim_update"|"volunteer_moved", data : ...}
Victim->>Victim : Update UI and map
end
```

**Diagram sources**
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [app.js:79-152](file://frontend/victim-tracker/app.js#L79-L152)

## Detailed Component Analysis

### Embedded Map Implementation
- Initializes a Leaflet map with dark tiles and disables zoom/attribution controls.
- Renders victim and volunteer markers with custom icons and popups.
- Draws a dashed route polyline between volunteer and victim using an encoded polyline.
- Automatically fits the map bounds to show both markers.

```mermaid
flowchart TD
Start(["Initialize Map"]) --> Tiles["Load dark tiles"]
Tiles --> Markers["Add victim and volunteer markers"]
Markers --> Polyline["Decode and draw route polyline"]
Polyline --> Bounds["Fit map bounds to markers"]
Bounds --> End(["Ready"])
```

**Diagram sources**
- [index.html:10-351](file://frontend/victim-tracker/index.html#L10-L351)
- [app.js:236-328](file://frontend/victim-tracker/app.js#L236-L328)

**Section sources**
- [index.html:10-351](file://frontend/victim-tracker/index.html#L10-L351)
- [app.js:236-328](file://frontend/victim-tracker/app.js#L236-L328)

### Live Location Updates and Volunteer Proximity
- On WebSocket message, updates volunteer position and route data.
- Recalculates ETA and distance using backend routing service.
- Updates UI badges and progress indicators.

```mermaid
sequenceDiagram
participant WS as "WebSocket"
participant VT as "Victim Tracker"
participant API as "Backend API"
participant RS as "Routing Service"
WS-->>VT : {type : "volunteer_moved", data : {volunteer, route}}
VT->>VT : Merge volunteer and route updates
VT->>API : Optional periodic refresh
API->>RS : Calculate route (ETA, distance)
RS-->>API : Route result
API-->>VT : Updated tracking payload
VT->>VT : Update UI and map
```

**Diagram sources**
- [app.js:126-143](file://frontend/victim-tracker/app.js#L126-L143)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

**Section sources**
- [app.js:126-143](file://frontend/victim-tracker/app.js#L126-L143)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)

### SOS Tracking Workflow
- Victim tracker loads initial tracking data and connects to the victim-specific WebSocket channel.
- Backend broadcasts updates when volunteer moves or status changes.
- UI reflects SOS status, ETA, distance, and progress steps.

```mermaid
stateDiagram-v2
[*] --> Active
Active --> Claimed : "Volunteer assigned"
Claimed --> EnRoute : "Volunteer moving"
EnRoute --> OnScene : "Arrived"
OnScene --> Resolved : "Marked resolved"
Resolved --> [*]
```

**Diagram sources**
- [app.js:204-234](file://frontend/victim-tracker/app.js#L204-L234)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)

**Section sources**
- [app.js:204-234](file://frontend/victim-tracker/app.js#L204-L234)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)

### Location Sharing Controls
- Share my location button constructs a shareable URL using the current GPS coordinates.
- Uses Web Share API when available; otherwise copies a Google Maps URL to clipboard.

```mermaid
flowchart TD
Click["Click 'Share My Location'"] --> HasGPS{"Has victim location?"}
HasGPS --> |No| Alert["Show alert: 'Location not available'"]
HasGPS --> |Yes| Build["Build share URL with lat/lng"]
Build --> ShareAPI{"Navigator Share API available?"}
ShareAPI --> |Yes| Share["navigator.share()"]
ShareAPI --> |No| Clipboard["Copy URL to clipboard"]
Share --> Done(["Done"])
Clipboard --> Done
Alert --> Done
```

**Diagram sources**
- [app.js:397-421](file://frontend/victim-tracker/app.js#L397-L421)

**Section sources**
- [app.js:397-421](file://frontend/victim-tracker/app.js#L397-L421)

### Volunteer Contact Interface
- Displays volunteer name, specialty, phone, and distance.
- Call volunteer button initiates a tel: link if phone is available.
- Voice message playback is supported when present.

```mermaid
flowchart TD
Start(["Render Volunteer Card"]) --> Info["Load volunteer info"]
Info --> Call["Enable call button if phone exists"]
Info --> Voice["Show voice player if available"]
Call --> End(["Ready"])
Voice --> End
```

**Diagram sources**
- [index.html:390-407](file://frontend/victim-tracker/index.html#L390-L407)
- [app.js:183-202](file://frontend/victim-tracker/app.js#L183-L202)

**Section sources**
- [index.html:390-407](file://frontend/victim-tracker/index.html#L390-L407)
- [app.js:183-202](file://frontend/victim-tracker/app.js#L183-L202)

### Real-Time Map Integration and Mobile-Friendly Design
- Uses Leaflet.js with dark theme tiles for low-light environments.
- Responsive layout with sticky header, hero section, and action buttons.
- Pulse dot overlay indicates live tracking is active.

```mermaid
graph TB
HTML["index.html"] --> CSS["Responsive Styles"]
HTML --> Leaflet["Leaflet + Tiles"]
HTML --> JS["app.js"]
JS --> MapInit["Initialize map and markers"]
JS --> WS["WebSocket connection"]
```

**Diagram sources**
- [index.html:10-351](file://frontend/victim-tracker/index.html#L10-L351)
- [app.js:236-250](file://frontend/victim-tracker/app.js#L236-L250)

**Section sources**
- [index.html:10-351](file://frontend/victim-tracker/index.html#L10-L351)
- [app.js:236-250](file://frontend/victim-tracker/app.js#L236-L250)

### Technical Details: Location Accuracy and Battery Optimization
- GPS acquisition uses high accuracy with reasonable timeouts and maximum age caching.
- Periodic polling complements WebSocket updates to ensure resilience.
- Route recalculation occurs when volunteer location changes.

```mermaid
flowchart TD
GPS["navigator.geolocation.watchPosition"] --> Acc["Enable high accuracy"]
Acc --> Cache["Use cached positions (maxAge)"]
Cache --> Poll["Periodic refresh (every 10s)"]
Poll --> WS["WebSocket updates"]
WS --> Recalc["Recalculate route on move"]
```

**Diagram sources**
- [app.js:49-61](file://frontend/victim-tracker/app.js#L49-L61)
- [app.js:145-152](file://frontend/victim-tracker/app.js#L145-L152)
- [app.js:126-143](file://frontend/victim-tracker/app.js#L126-L143)

**Section sources**
- [app.js:49-61](file://frontend/victim-tracker/app.js#L49-L61)
- [app.js:145-152](file://frontend/victim-tracker/app.js#L145-L152)
- [app.js:126-143](file://frontend/victim-tracker/app.js#L126-L143)

### Secure Location Sharing Protocols
- Location sharing uses a public URL constructed from current GPS coordinates.
- No persistent storage of location history; sharing is ephemeral.
- Consider adding HTTPS enforcement and short-lived sharing links for stronger privacy.

[No sources needed since this section provides general guidance]

## Dependency Analysis
Key dependencies and interactions:
- Victim Tracker depends on the SOS tracking endpoint and WebSocket hub.
- Backend SOS router depends on routing service and model definitions.
- WebSocket router manages subscriptions per SOS for targeted updates.

```mermaid
graph LR
VT["victim-tracker/app.js"] --> API["routers/sos.py:get_sos_tracking"]
VT --> WS["routers/websocket_router.py"]
API --> RS["services/routing_service.py"]
API --> MODELS["models/sos.py, volunteer.py, rescue.py"]
WS --> MODELS
```

**Diagram sources**
- [app.js:79-152](file://frontend/victim-tracker/app.js#L79-L152)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

**Section sources**
- [app.js:79-152](file://frontend/victim-tracker/app.js#L79-L152)
- [sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

## Performance Considerations
- Minimize frequent route recalculations; batch updates when multiple fields change.
- Use throttled or debounced map updates to reduce layout thrashing.
- Prefer WebSocket for near-real-time updates; keep polling interval conservative.
- Cache decoded polyline geometry to avoid repeated decoding.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- No SOS ID: The tracker requires a valid SOS ID; ensure the link includes sos_id.
- Location not available: GPS acquisition may fail or be denied; prompt user to enable location services.
- WebSocket disconnects: The client reconnects automatically; check network connectivity.
- Route not shown: Occurs when volunteer location is missing; wait for volunteer to update location.

**Section sources**
- [app.js:44-47](file://frontend/victim-tracker/app.js#L44-L47)
- [app.js:49-61](file://frontend/victim-tracker/app.js#L49-L61)
- [app.js:120-124](file://frontend/victim-tracker/app.js#L120-L124)
- [sos.py:260-282](file://backend/routers/sos.py#L260-L282)

## Conclusion
The Victim Tracker Interface delivers a robust, real-time rescue tracking experience with an embedded map, live volunteer updates, and route visualization. It integrates seamlessly with the backend’s SOS tracking endpoint and WebSocket hub, providing a mobile-friendly interface optimized for emergency scenarios. By combining periodic polling with WebSocket updates and leveraging routing services, it ensures reliable progress monitoring even under challenging conditions.