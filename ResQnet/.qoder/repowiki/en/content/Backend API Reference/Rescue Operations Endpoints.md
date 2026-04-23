# Rescue Operations Endpoints

<cite>
**Referenced Files in This Document**
- [main.py](file://backend/main.py)
- [routers/rescue.py](file://backend/routers/rescue.py)
- [models/rescue.py](file://backend/models/rescue.py)
- [models/sos.py](file://backend/models/sos.py)
- [models/volunteer.py](file://backend/models/volunteer.py)
- [services/routing_service.py](file://backend/services/routing_service.py)
- [services/priority_engine.py](file://backend/services/priority_engine.py)
- [routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [config.py](file://backend/config.py)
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
This document provides comprehensive API documentation for rescue operations endpoints. It covers HTTP methods, URL patterns, request/response schemas, and the complete rescue workflow from SOS creation through mission completion. It also documents integration with routing services, volunteer location tracking, and the priority scoring system used for efficient resource allocation.

## Project Structure
The backend is organized around FastAPI routers, SQLAlchemy models, and service modules. The rescue module exposes endpoints under /api/rescue and integrates with SOS signals, volunteers, routing, and WebSocket broadcasting.

```mermaid
graph TB
A["main.py<br/>App entrypoint"] --> B["routers/rescue.py<br/>Rescue endpoints"]
A --> C["routers/websocket_router.py<br/>WebSocket hub"]
B --> D["models/rescue.py<br/>RescueMission model"]
B --> E["models/sos.py<br/>SOSSignal model"]
B --> F["models/volunteer.py<br/>Volunteer model"]
B --> G["services/routing_service.py<br/>OSRM integration"]
A --> H["services/priority_engine.py<br/>Priority scoring"]
A --> I["database.py<br/>Async DB engine"]
A --> J["config.py<br/>OSRM/Twilio config"]
```

**Diagram sources**
- [main.py:76-98](file://backend/main.py#L76-L98)
- [routers/rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [database.py:1-57](file://backend/database.py#L1-L57)
- [config.py:1-38](file://backend/config.py#L1-L38)

**Section sources**
- [main.py:76-98](file://backend/main.py#L76-L98)
- [README.md:71-114](file://README.md#L71-L114)

## Core Components
- RescueMission: Tracks rescue missions with status, route data, and timestamps.
- SOSSignal: Represents SOS signals with severity, status, and route tracking fields.
- Volunteer: Stores volunteer details, location, and mission state.
- Routing Service: Integrates with OSRM to compute routes, ETAs, and polylines.
- Priority Engine: Computes priority scores for SOS signals based on severity, time decay, proximity, and risk zones.
- WebSocket Router: Broadcasts real-time updates to dashboards and victim tracking channels.

**Section sources**
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [services/routing_service.py:17-25](file://backend/services/routing_service.py#L17-L25)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)

## Architecture Overview
The rescue workflow spans SOS creation, volunteer assignment, live tracking, and mission resolution. The system ensures duplicate prevention and broadcasts real-time updates.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Rescue as "Rescue Router"
participant DB as "Database"
participant Vol as "Volunteer Model"
participant SOS as "SOSSignal Model"
participant Mission as "RescueMission Model"
participant WS as "WebSocket Manager"
participant Route as "Routing Service"
Client->>Rescue : POST /api/rescue/claim/{sos_id}
Rescue->>DB : Load SOS and Volunteer
DB-->>Rescue : SOS, Volunteer
Rescue->>Route : calculate_route(volunteer.lat, volunteer.lon, sos.lat, sos.lon)
Route-->>Rescue : RouteResult
Rescue->>DB : Update SOS route fields and status=claimed
Rescue->>DB : Set volunteer.is_on_mission=True
Rescue->>DB : Create RescueMission with status=en_route
DB-->>Rescue : Mission persisted
Rescue->>WS : Broadcast sos_claimed and victim_update
Rescue-->>Client : Mission JSON
```

**Diagram sources**
- [routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [routers/websocket_router.py:34-79](file://backend/routers/websocket_router.py#L34-L79)

## Detailed Component Analysis

### Endpoint Catalog and Workflows
- Base URL: /api/rescue
- Prefix registration: [main.py:96](file://backend/main.py#L96)

Endpoints:
- POST /claim/{sos_id}
  - Purpose: Volunteer claims an SOS; prevents duplicates; computes route and ETA; creates mission.
  - Request: Form-encoded body with volunteer_id.
  - Response: RescueMission JSON.
  - Notes: If volunteer has GPS, route is calculated and stored on SOS and mission.

- PATCH /{mission_id}/status
  - Purpose: Update mission status (en_route, on_scene, completed, aborted).
  - Request: JSON body with status and optional notes.
  - Response: Updated RescueMission JSON.
  - Completion handling: On completed or aborted, frees volunteer and resolves/re-activates SOS.

- GET /active
  - Purpose: List currently active missions (en_route/on_scene).
  - Response: Array of RescueMission JSON.

- POST /{mission_id}/update-location
  - Purpose: Update volunteer location during active mission; recalculate ETA and broadcast to victim.
  - Request: Query parameters latitude, longitude, optional heading, speed.
  - Response: JSON with status, mission, and volunteer.

- GET /mission/{mission_id}/route
  - Purpose: Fetch current route data for victim tracking; recalculates fresh route.
  - Response: JSON with mission_id, sos_id, volunteer, and route details.

**Section sources**
- [routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [routers/rescue.py:161-169](file://backend/routers/rescue.py#L161-L169)
- [routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [routers/rescue.py:242-280](file://backend/routers/rescue.py#L242-L280)

### Request/Response Schemas

- RescueStatusUpdate (PATCH /{mission_id}/status)
  - Fields:
    - status: string; allowed values: en_route, on_scene, completed, aborted
    - notes: string (optional)
  - Validation: status must be one of the allowed values.

- POST /claim/{sos_id}
  - Body (form-encoded):
    - volunteer_id: integer; required
  - Response:
    - Mission JSON with fields: id, sos_id, volunteer_id, status, notes, claimed_at, completed_at, route_polyline, eta_seconds, distance_meters.

- POST /{mission_id}/update-location
  - Query parameters:
    - latitude: float; required
    - longitude: float; required
    - heading: float (optional)
    - speed: float (optional)
  - Response:
    - status: string
    - mission: RescueMission JSON
    - volunteer: Volunteer JSON

- GET /mission/{mission_id}/route
  - Response:
    - mission_id: integer
    - sos_id: integer
    - volunteer: Volunteer JSON (nullable)
    - route: object (nullable)
      - polyline: string
      - geometry: array of {lat, lon}
      - eta_seconds: integer
      - distance_meters: integer
      - eta_formatted: string
      - distance_formatted: string
      - steps: array of turn-by-turn steps

**Section sources**
- [routers/rescue.py:25-28](file://backend/routers/rescue.py#L25-L28)
- [routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [routers/rescue.py:242-280](file://backend/routers/rescue.py#L242-L280)
- [models/rescue.py:27-40](file://backend/models/rescue.py#L27-L40)
- [models/volunteer.py:30-44](file://backend/models/volunteer.py#L30-L44)

### Complete Rescue Workflow
1. SOS Creation and Priority Scoring
   - SOS signals are created and scored by the priority engine. The SOS model stores severity, status, and route tracking fields.
   - Priority scoring considers severity, time decay, proximity to available volunteers, and risk zones.

2. Volunteer Assignment
   - Volunteer claims an SOS via POST /api/rescue/claim/{sos_id}.
   - Duplicate prevention: SOS status must not be claimed or resolved.
   - Route calculation: If volunteer has GPS, OSRM is queried for polyline, ETA, and distance.
   - SOS status updated to claimed; volunteer marked as on mission; RescueMission created with status en_route.

3. Live Tracking and Progress Updates
   - Volunteer periodically posts location via POST /api/rescue/{mission_id}/update-location.
   - Route recalculated; SOS and mission route fields updated; victim receives real-time updates via WebSocket.

4. Status Changes
   - PATCH /api/rescue/{mission_id}/status updates mission status.
   - On completed or aborted, volunteer is freed; SOS is resolved or reactivated accordingly.

5. Mission Resolution
   - Completed missions are finalized; SOS is marked resolved; volunteer availability restored.

```mermaid
flowchart TD
Start(["Claim Rescue"]) --> CheckSOS["Load SOS and Volunteer"]
CheckSOS --> DupPrevent{"Duplicate Prevention<br/>status not claimed/resolved?"}
DupPrevent --> |No| Conflict["HTTP 409 Conflict"]
DupPrevent --> |Yes| CalcRoute["Calculate Route via OSRM"]
CalcRoute --> UpdateSOS["Update SOS route fields"]
UpdateSOS --> MarkClaimed["Set SOS status=claimed<br/>Assign volunteer"]
MarkClaimed --> CreateMission["Create RescueMission<br/>status=en_route"]
CreateMission --> Broadcast["Broadcast sos_claimed and victim_update"]
Broadcast --> Active["Active Missions: en_route/on_scene"]
Active --> LocationUpdate["POST update-location"]
LocationUpdate --> RecalcRoute["Recalculate Route"]
RecalcRoute --> UpdateBoth["Update SOS and Mission route fields"]
UpdateBoth --> NotifyVictim["Notify victim via WebSocket"]
Active --> StatusChange["PATCH status"]
StatusChange --> Finalize{"Completed/Aborted?"}
Finalize --> |No| Continue["Continue tracking"]
Finalize --> |Yes| ReleaseVolunteer["Free volunteer"]
ReleaseVolunteer --> ResolveSOS["Resolve SOS or reactivate"]
ResolveSOS --> End(["Mission Complete"])
```

**Diagram sources**
- [routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [routers/websocket_router.py:34-79](file://backend/routers/websocket_router.py#L34-L79)

**Section sources**
- [routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [routers/websocket_router.py:34-79](file://backend/routers/websocket_router.py#L34-L79)

### Integration Details

- Routing Services (OSRM)
  - calculate_route: Returns RouteResult with distance, duration, polyline, geometry, and steps.
  - format_eta/format_distance: Human-readable ETA and distance helpers.
  - Nearest road snapping and multi-waypoint routing are supported.

- Volunteer Location Tracking
  - POST /{mission_id}/update-location updates volunteer position and recalculates ETA.
  - Heading and speed are stored for navigation context.

- Priority Scoring System
  - calculate: Computes composite score (0–100) from severity, time decay, proximity, and risk zone.
  - get_urgency_label: Maps score to critical/high/medium/low.

- WebSocket Broadcasting
  - Broadcast types include sos_claimed, mission_update, victim_update, and dashboard_count.
  - Dedicated victim tracking channel via /ws/victim/{sos_id}.

**Section sources**
- [services/routing_service.py:17-25](file://backend/services/routing_service.py#L17-L25)
- [services/routing_service.py:27-135](file://backend/services/routing_service.py#L27-L135)
- [services/routing_service.py:137-233](file://backend/services/routing_service.py#L137-L233)
- [models/volunteer.py:13-25](file://backend/models/volunteer.py#L13-L25)
- [services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [routers/websocket_router.py:34-79](file://backend/routers/websocket_router.py#L34-L79)
- [routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

## Dependency Analysis
- Rescue router depends on:
  - Database session for ORM operations.
  - SOS, Volunteer, and RescueMission models.
  - Routing service for route computation.
  - WebSocket manager for real-time updates.

- Routing service depends on:
  - OSRM base URL and profile from config.
  - httpx for asynchronous HTTP requests.
  - polyline library for encoding/decoding.

- Priority engine depends on:
  - Haversine distance calculation.
  - Math/logarithmic scaling for time decay.

```mermaid
graph LR
Rescue["routers/rescue.py"] --> SOS["models/sos.py"]
Rescue --> Vol["models/volunteer.py"]
Rescue --> Mission["models/rescue.py"]
Rescue --> Route["services/routing_service.py"]
Rescue --> WS["routers/websocket_router.py"]
Route --> Config["config.py"]
Priority["services/priority_engine.py"] --> SOS
Priority --> Vol
```

**Diagram sources**
- [routers/rescue.py:15-21](file://backend/routers/rescue.py#L15-L21)
- [services/routing_service.py:12](file://backend/services/routing_service.py#L12)
- [services/priority_engine.py:20-27](file://backend/services/priority_engine.py#L20-L27)

**Section sources**
- [routers/rescue.py:15-21](file://backend/routers/rescue.py#L15-L21)
- [services/routing_service.py:12](file://backend/services/routing_service.py#L12)
- [services/priority_engine.py:20-27](file://backend/services/priority_engine.py#L20-L27)

## Performance Considerations
- Asynchronous I/O: Database and HTTP calls use async/await to minimize blocking.
- Route caching: Consider caching frequent route queries to reduce OSRM calls.
- Batch updates: Group location updates and broadcast notifications to reduce network overhead.
- Indexing: Ensure SOS and volunteer coordinates are indexed for proximity queries.
- ETA formatting: Keep formatting lightweight to avoid CPU overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Duplicate Claim Prevention
  - Symptom: HTTP 409 when claiming an SOS.
  - Cause: SOS already claimed or resolved.
  - Action: Verify SOS status before claiming.

- Route Calculation Failures
  - Symptom: Missing route polyline or ETA.
  - Cause: OSRM unreachable or invalid coordinates.
  - Action: Check OSRM_BASE_URL and coordinates; confirm network connectivity.

- Mission Not Active
  - Symptom: HTTP 400 when updating location.
  - Cause: Mission status not en_route/on_scene.
  - Action: Ensure mission is active before updating location.

- WebSocket Disconnections
  - Symptom: Lost real-time updates.
  - Cause: Client disconnect or network issues.
  - Action: Reconnect and resubscribe to SOS channel.

**Section sources**
- [routers/rescue.py:38-44](file://backend/routers/rescue.py#L38-L44)
- [routers/rescue.py:189-190](file://backend/routers/rescue.py#L189-L190)
- [routers/websocket_router.py:130-135](file://backend/routers/websocket_router.py#L130-L135)

## Conclusion
The rescue operations endpoints provide a robust, real-time system for SOS claim, live tracking, and mission resolution. Integration with routing services and WebSocket broadcasting ensures efficient volunteer dispatch and transparent victim updates. The priority scoring system supports intelligent resource allocation, while duplicate prevention safeguards operational integrity.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Definitions

- POST /api/rescue/claim/{sos_id}
  - Description: Claim an SOS rescue with duplicate prevention and route calculation.
  - Path Parameters:
    - sos_id: integer; required
  - Form Fields:
    - volunteer_id: integer; required
  - Responses:
    - 200 OK: RescueMission JSON
    - 404 Not Found: SOS or Volunteer not found
    - 409 Conflict: SOS already claimed/resolved

- PATCH /api/rescue/{mission_id}/status
  - Description: Update mission status (en_route, on_scene, completed, aborted).
  - Path Parameters:
    - mission_id: integer; required
  - JSON Body:
    - status: string; required
    - notes: string; optional
  - Responses:
    - 200 OK: Updated RescueMission JSON
    - 404 Not Found: Mission not found

- GET /api/rescue/active
  - Description: List active missions (en_route/on_scene).
  - Responses:
    - 200 OK: Array of RescueMission JSON

- POST /api/rescue/{mission_id}/update-location
  - Description: Update volunteer location and recalculate ETA.
  - Path Parameters:
    - mission_id: integer; required
  - Query Parameters:
    - latitude: float; required
    - longitude: float; required
    - heading: float; optional
    - speed: float; optional
  - Responses:
    - 200 OK: {status, mission, volunteer}
    - 404 Not Found: Mission not found
    - 400 Bad Request: Mission not active

- GET /api/rescue/misson/{mission_id}/route
  - Description: Get current route data for victim tracking.
  - Path Parameters:
    - mission_id: integer; required
  - Responses:
    - 200 OK: {mission_id, sos_id, volunteer, route}
    - 404 Not Found: Mission not found

**Section sources**
- [routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [routers/rescue.py:161-169](file://backend/routers/rescue.py#L161-L169)
- [routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [routers/rescue.py:242-280](file://backend/routers/rescue.py#L242-L280)

### Data Models

```mermaid
erDiagram
SOS_SIGNALS {
int id PK
float latitude
float longitude
string message
int severity
string severity_label
string status
string language
string phone
float priority_score
boolean is_crowd_reported
boolean is_auto_triggered
int volunteer_id FK
text route_polyline
int eta_seconds
int distance_meters
timestamp created_at
timestamp updated_at
}
VOLUNTEERS {
int id PK
string name
float latitude
float longitude
string phone
string specialty
boolean is_active
boolean is_on_mission
float heading
float speed
timestamp registered_at
timestamp last_seen
}
RESCUE_MISSIONS {
int id PK
int sos_id FK
int volunteer_id FK
string status
string notes
timestamp claimed_at
timestamp completed_at
text route_polyline
int eta_seconds
int distance_meters
}
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "claims"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "has"
VOLUNTEERS ||--o{ SOS_SIGNALS : "assigned_to"
```

**Diagram sources**
- [models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)