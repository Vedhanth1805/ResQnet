# Backend API Reference

<cite>
**Referenced Files in This Document**
- [backend/main.py](file://backend/main.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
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
This document provides a comprehensive API reference for the ResQnet backend REST and WebSocket APIs. It covers:
- REST endpoints for SOS management, volunteer coordination, rescue operations, and analytics
- WebSocket event types and real-time interaction patterns
- Request/response schemas, authentication, error handling, rate limiting, and versioning
- Practical usage examples, client implementation guidelines, and performance optimization tips
- Protocol-specific debugging and monitoring approaches

The backend is built with FastAPI, uses an asynchronous SQLAlchemy ORM for persistence, integrates external services (OSRM for routing, MyMemory for translation, Twilio for SMS), and exposes a WebSocket hub for live dashboards and victim tracking.

## Project Structure
High-level layout of the backend:
- Application entry and lifecycle: [backend/main.py](file://backend/main.py)
- Routers: [backend/routers/sos.py](file://backend/routers/sos.py), [backend/routers/volunteer.py](file://backend/routers/volunteer.py), [backend/routers/rescue.py](file://backend/routers/rescue.py), [backend/routers/analytics.py](file://backend/routers/analytics.py), [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- Data models: [backend/models/sos.py](file://backend/models/sos.py), [backend/models/volunteer.py](file://backend/models/volunteer.py), [backend/models/rescue.py](file://backend/models/rescue.py)
- Services: [backend/services/routing_service.py](file://backend/services/routing_service.py), [backend/services/severity_ai.py](file://backend/services/severity_ai.py), [backend/services/priority_engine.py](file://backend/services/priority_engine.py), [backend/services/clustering.py](file://backend/services/clustering.py), [backend/services/sms_service.py](file://backend/services/sms_service.py)
- Configuration and database: [backend/config.py](file://backend/config.py), [backend/database.py](file://backend/database.py)

```mermaid
graph TB
A["FastAPI App<br/>backend/main.py"] --> B["Routers"]
B --> B1["/api/sos<br/>backend/routers/sos.py"]
B --> B2["/api/volunteer<br/>backend/routers/volunteer.py"]
B --> B3["/api/rescue<br/>backend/routers/rescue.py"]
B --> B4["/api/analytics<br/>backend/routers/analytics.py"]
B --> B5["WebSocket<br/>backend/routers/websocket_router.py"]
A --> C["Models<br/>backend/models/*.py"]
A --> D["Services<br/>backend/services/*.py"]
A --> E["Config<br/>backend/config.py"]
A --> F["DB Init<br/>backend/database.py"]
```

**Diagram sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:24](file://backend/routers/sos.py#L24)
- [backend/routers/volunteer.py:17](file://backend/routers/volunteer.py#L17)
- [backend/routers/rescue.py:22](file://backend/routers/rescue.py#L22)
- [backend/routers/analytics.py:16](file://backend/routers/analytics.py#L16)
- [backend/routers/websocket_router.py:11](file://backend/routers/websocket_router.py#L11)
- [backend/models/sos.py:8](file://backend/models/sos.py#L8)
- [backend/models/volunteer.py:8](file://backend/models/volunteer.py#L8)
- [backend/models/rescue.py:8](file://backend/models/rescue.py#L8)
- [backend/services/routing_service.py:17](file://backend/services/routing_service.py#L17)
- [backend/services/severity_ai.py:13](file://backend/services/severity_ai.py#L13)
- [backend/services/priority_engine.py:16](file://backend/services/priority_engine.py#L16)
- [backend/services/clustering.py:18](file://backend/services/clustering.py#L18)
- [backend/services/sms_service.py:55](file://backend/services/sms_service.py#L55)
- [backend/config.py:6](file://backend/config.py#L6)
- [backend/database.py:33](file://backend/database.py#L33)

**Section sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/main.py:100-111](file://backend/main.py#L100-L111)

## Core Components
- REST API
  - Base URL: /api
  - Version: 1.0.0
  - Docs: /api/docs (Swagger UI), /api/redoc (ReDoc)
- CORS: Enabled for development
- Database: Async SQLAlchemy with automatic migrations and safe column additions
- External integrations:
  - OSRM for routing and ETA
  - MyMemory for translation
  - Twilio for SMS confirmations and alerts
- WebSocket hub for live dashboards and victim tracking

Key runtime behaviors:
- Health endpoint: GET /health
- Root redirect: GET /
- Static mounts for frontend apps under /mobile, /dashboard, /victim-tracker, /mission, /victim

**Section sources**
- [backend/main.py:76-83](file://backend/main.py#L76-L83)
- [backend/main.py:126-128](file://backend/main.py#L126-L128)
- [backend/main.py:113-123](file://backend/main.py#L113-L123)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/config.py:6](file://backend/config.py#L6)
- [backend/config.py:8](file://backend/config.py#L8)
- [backend/config.py:12](file://backend/config.py#L12)

## Architecture Overview
End-to-end flow for SOS submission and rescue claiming:
```mermaid
sequenceDiagram
participant Client as "Client App"
participant API as "SOS Router"
participant AI as "Severity AI"
participant DB as "Database"
participant PRI as "Priority Engine"
participant WS as "WebSocket Manager"
participant SMS as "SMS Service"
Client->>API : POST /api/sos
API->>AI : classify(message)
AI-->>API : {score,label,confidence}
API->>DB : create SOSSignal
API->>PRI : calculate(priority_score)
PRI-->>API : score
API->>WS : broadcast {type : "new_sos", data}
API->>SMS : send confirmation (optional)
API-->>Client : SOS JSON
```

**Diagram sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/services/severity_ai.py:102](file://backend/services/severity_ai.py#L102)
- [backend/services/priority_engine.py:99](file://backend/services/priority_engine.py#L99)
- [backend/routers/websocket_router.py:34](file://backend/routers/websocket_router.py#L34)
- [backend/services/sms_service.py:96](file://backend/services/sms_service.py#L96)

## Detailed Component Analysis

### REST API Endpoints

#### SOS Management
- Base path: /api/sos
- Tags: SOS

Endpoints:
- POST /
  - Description: Submit an SOS signal. Automatically classifies severity, computes priority, broadcasts to dashboards, optionally sends SMS confirmation, and triggers background translation if needed.
  - Request body: [SOSCreate:31-42](file://backend/routers/sos.py#L31-L42)
  - Responses:
    - 200: [SOSSignal.to_dict:43-70](file://backend/models/sos.py#L43-L70)
    - 400: Validation errors
    - 500: Internal server error
  - Notes:
    - Broadcasts WebSocket event: new_sos
    - Optional background translation: [translate_sos_background:57-87](file://backend/routers/sos.py#L57-L87)

- GET /
  - Description: List SOS signals, filterable by status, sorted by priority_score desc, limited by limit (default 100, max 500).
  - Query params:
    - status: active | claimed | resolved
    - limit: integer ≤ 500
  - Responses: Array of slim SOS records [SOSSignal.to_dict_slim:72-77](file://backend/models/sos.py#L72-L77)

- GET /stats
  - Description: Quick counts for dashboard header.
  - Responses: {
      total: integer,
      active: integer,
      claimed: integer,
      resolved: integer,
      volunteers: integer
    }

- GET /{sos_id}
  - Description: Retrieve SOS details.
  - Path params: sos_id (integer)
  - Responses: [SOSSignal.to_dict:43-70](file://backend/models/sos.py#L43-L70)
  - Errors: 404 if not found

- POST /{sos_id}/translate
  - Description: Manually translate voice transcript/message to English and persist.
  - Responses: {
      ok: boolean,
      translated_text: string,
      language: string
    }
  - Errors: 404 if not found, 502 if translation provider unavailable

- GET /{sos_id}/tracking
  - Description: Victim tracking endpoint returning claim status, assigned volunteer live GPS, route polyline, and ETA.
  - Responses: {
      sos_id: integer,
      status: string,
      victim_location: {latitude, longitude},
      volunteer: Volunteer | null,
      mission: RescueMission | null,
      route: {
        polyline, distance_meters, duration_seconds,
        eta_formatted, distance_formatted
      } | null,
      eta_seconds, distance_meters
    }

- GET /{sos_id}/route
  - Description: Optimal route from volunteer’s current position to victim.
  - Query params:
    - volunteer_lat (required)
    - volunteer_lon (required)
  - Responses: {
      sos_id, origin, destination,
      distance_meters, duration_seconds,
      distance_formatted, eta_formatted,
      polyline, geometry, steps
    }
  - Errors: 404 if SOS not found, 503 if routing unavailable

- PATCH /{sos_id}/resolve
  - Description: Resolve an SOS and broadcast sos_resolved.
  - Responses: { status: "resolved" }
  - Errors: 404 if not found

- GET /sms/info
  - Description: Return Twilio number and SMS templates for victim app.
  - Responses: {
      number: string,
      simulation_mode: boolean,
      templates: array of {label, text},
      instructions: array of strings
    }

- POST /sms-webhook
  - Description: Twilio inbound SMS webhook. Parses SMS → creates SOS → broadcasts → replies TwiML.
  - Form fields:
    - Body (string)
    - From (string)
  - Responses: TwiML XML
  - Side effects:
    - Sends SMS alerts to nearby active volunteers for critical SOS (severity ≥ 4)
    - Broadcasts new_sos and sos_update events

Security and authentication:
- No authentication required for public endpoints (SMS webhook, listing SOS, stats).
- SMS webhook requires Twilio to POST to the configured URL.

Rate limiting:
- Not implemented in code. Consider rate limiting for SMS webhook and high-volume endpoints.

Protocol-specific examples:
- Submit SOS with voice transcript and language:
  - POST /api/sos with JSON body fields from [SOSCreate:31-42](file://backend/routers/sos.py#L31-L42)
- Resolve SOS:
  - PATCH /api/sos/{sos_id}/resolve

Common use cases:
- Emergency responders: Use GET /api/sos?status=active&limit=100 to fetch prioritized signals.
- Victim app: Use GET /api/sos/{sos_id}/tracking to show ETA and route to assigned volunteer.
- Volunteer dashboard: Subscribe to WebSocket for live updates.

**Section sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/sos.py:148-161](file://backend/routers/sos.py#L148-L161)
- [backend/routers/sos.py:164-178](file://backend/routers/sos.py#L164-L178)
- [backend/routers/sos.py:181-186](file://backend/routers/sos.py#L181-L186)
- [backend/routers/sos.py:189-231](file://backend/routers/sos.py#L189-L231)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/sos.py:295-331](file://backend/routers/sos.py#L295-L331)
- [backend/routers/sos.py:334-343](file://backend/routers/sos.py#L334-L343)
- [backend/routers/sos.py:346-349](file://backend/routers/sos.py#L346-L349)
- [backend/routers/sos.py:352-406](file://backend/routers/sos.py#L352-L406)
- [backend/models/sos.py:43-77](file://backend/models/sos.py#L43-L77)
- [backend/services/sms_service.py:205-228](file://backend/services/sms_service.py#L205-L228)

#### Volunteer Coordination
- Base path: /api/volunteer
- Tags: Volunteer

Endpoints:
- POST /register
  - Description: Register a new volunteer and broadcast volunteer_joined.
  - Request body: [VolunteerCreate:24-29](file://backend/routers/volunteer.py#L24-L29)
  - Responses: [Volunteer.to_dict:30-44](file://backend/models/volunteer.py#L30-L44)

- GET /
  - Description: List all active volunteers.
  - Responses: Array of [Volunteer.to_dict:30-44](file://backend/models/volunteer.py#L30-L44)

- GET /{volunteer_id}
  - Description: Retrieve volunteer details.
  - Responses: [Volunteer.to_dict:30-44](file://backend/models/volunteer.py#L30-L44)
  - Errors: 404 if not found

- PATCH /{volunteer_id}/location
  - Description: Update volunteer GPS and broadcast volunteer_moved.
  - Request body: [LocationUpdate:32-34](file://backend/routers/volunteer.py#L32-L34)
  - Responses: { status: "updated" }

- PATCH /{volunteer_id}/status
  - Description: Toggle volunteer activity flag.
  - Query params: is_active (boolean)
  - Responses: { status: "updated" }

Security and authentication:
- No authentication required.

Rate limiting:
- Not implemented.

Protocol-specific examples:
- Update location:
  - PATCH /api/volunteer/{volunteer_id}/location with {latitude, longitude}

Common use cases:
- Volunteer app: Periodic PATCH /{volunteer_id}/location to enable proximity-based priority scoring.
- Dashboard: GET /api/volunteer to monitor availability.

**Section sources**
- [backend/routers/volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [backend/routers/volunteer.py:59-63](file://backend/routers/volunteer.py#L59-L63)
- [backend/routers/volunteer.py:66-71](file://backend/routers/volunteer.py#L66-L71)
- [backend/routers/volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)
- [backend/routers/volunteer.py:91-102](file://backend/routers/volunteer.py#L91-L102)
- [backend/models/volunteer.py:30-44](file://backend/models/volunteer.py#L30-L44)

#### Rescue Operations
- Base path: /api/rescue
- Tags: Rescue

Endpoints:
- POST /claim/{sos_id}
  - Description: Volunteer claims an SOS. Prevents duplicate claims, calculates route, marks SOS as claimed, and creates a RescueMission.
  - Query params:
    - volunteer_id (integer)
  - Responses: [RescueMission.to_dict:27-40](file://backend/models/rescue.py#L27-L40)
  - Errors: 404 if SOS/Volunteer not found, 409 if SOS already claimed/resolved

- PATCH /{mission_id}/status
  - Description: Update mission status and handle completion/abort side effects (free volunteer, resolve/reopen SOS).
  - Request body: [RescueStatusUpdate:25-27](file://backend/routers/rescue.py#L25-L27)
  - Responses: [RescueMission.to_dict:27-40](file://backend/models/rescue.py#L27-L40)

- GET /active
  - Description: List currently active missions (en_route/on_scene).
  - Responses: Array of [RescueMission.to_dict:27-40](file://backend/models/rescue.py#L27-L40)

- POST /{mission_id}/update-location
  - Description: Update volunteer location during active mission and recalculate ETA/route; broadcasts victim_update.
  - Query params:
    - latitude (float)
    - longitude (float)
    - heading (optional float)
    - speed (optional float)
  - Responses: {
      status: "updated",
      mission: [RescueMission.to_dict:27-40](file://backend/models/rescue.py#L27-L40),
      volunteer: [Volunteer.to_dict:30-44](file://backend/models/volunteer.py#L30-L44) | null
    }
  - Errors: 404 if mission not found, 400 if mission not active

- GET /mission/{mission_id}/route
  - Description: Get current route data for a mission (for victim tracking).
  - Responses: {
      mission_id, sos_id,
      volunteer: [Volunteer.to_dict:30-44](file://backend/models/volunteer.py#L30-L44) | null,
      route: {
        polyline, geometry, eta_seconds, distance_meters,
        eta_formatted, distance_formatted, steps
      } | null
    }

Security and authentication:
- No authentication required.

Rate limiting:
- Not implemented.

Protocol-specific examples:
- Claim rescue:
  - POST /api/rescue/claim/{sos_id}?volunteer_id={volunteer_id}
- Update mission status:
  - PATCH /api/rescue/{mission_id}/status with {status, notes}

Common use cases:
- Volunteer app: Periodically POST /{mission_id}/update-location to refresh ETA.
- Victim app: Connect to WebSocket /ws/victim/{sos_id} to receive victim_update events.

**Section sources**
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [backend/routers/rescue.py:161-169](file://backend/routers/rescue.py#L161-L169)
- [backend/routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [backend/routers/rescue.py:242-280](file://backend/routers/rescue.py#L242-L280)
- [backend/models/rescue.py:27-40](file://backend/models/rescue.py#L27-L40)
- [backend/models/volunteer.py:30-44](file://backend/models/volunteer.py#L30-L44)

#### Analytics
- Base path: /api/analytics
- Tags: Analytics

Endpoints:
- GET /heatmap
  - Description: Return clustered SOS data for heatmap overlay.
  - Responses: Clustering result from [cluster_sos_signals:35-121](file://backend/services/clustering.py#L35-L121)

- GET /risk-zones
  - Description: Return predicted risk zone polygons from historical SOS density.
  - Responses: { zones: array }

- GET /priority-list
  - Description: Return active SOS signals sorted by priority score (highest first).
  - Responses: Array of SOS records

- GET /route
  - Description: Calculate optimal route between two points using OSRM.
  - Query params:
    - origin_lat, origin_lon, dest_lat, dest_lon (float)
    - profile: driving | walking | cycling (default driving)
  - Responses: {
      distance_meters, duration_seconds,
      distance_formatted, eta_formatted,
      polyline, geometry, steps
    }
  - Errors: { error: "Unable to calculate route" } if provider unavailable

- GET /coverage
  - Description: Return volunteer coverage analysis.
  - Responses: {
      total_volunteers, available_volunteers, on_mission,
      active_sos, avg_response_distance_meters, avg_response_distance_formatted
    }

- GET /stats
  - Description: Return comprehensive system statistics.
  - Responses: {
      sos: { total, active, claimed, resolved },
      volunteers: { total, active },
      missions: { total, active }
    }

Security and authentication:
- No authentication required.

Rate limiting:
- Not implemented.

Protocol-specific examples:
- Get heatmap:
  - GET /api/analytics/heatmap

Common use cases:
- Dashboard: Use /priority-list and /stats for overview widgets.
- Planner: Use /route for ad-hoc routing queries.

**Section sources**
- [backend/routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [backend/routers/analytics.py:31-38](file://backend/routers/analytics.py#L31-L38)
- [backend/routers/analytics.py:41-51](file://backend/routers/analytics.py#L41-L51)
- [backend/routers/analytics.py:54-78](file://backend/routers/analytics.py#L54-L78)
- [backend/routers/analytics.py:81-122](file://backend/routers/analytics.py#L81-L122)
- [backend/routers/analytics.py:125-169](file://backend/routers/analytics.py#L125-L169)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

### WebSocket API

#### Connection Handling
- Endpoint: /api/ws
  - Accepts WebSocket connections
  - Broadcasts dashboard_count updates
  - Responds to ping with pong
  - Supports subscribe/unsubscribe_sos for targeted updates

- Endpoint: /api/ws/victim/{sos_id}
  - Dedicated channel for victim tracking
  - Automatically subscribes to SOS updates
  - Responds to ping with pong

Event types:
- new_sos: Broadcast when a new SOS is submitted
- sos_claimed: Broadcast when a volunteer claims an SOS
- sos_resolved: Broadcast when an SOS is resolved
- sos_update: Broadcast when an SOS is updated (e.g., translation)
- victim_update: Broadcast during mission updates for the assigned victim
- dashboard_count: Broadcast current number of connected dashboards
- connected/subscribed: Welcome and subscription confirmations
- ping/pong: Keepalive messages

Message formats:
- Client to server:
  - {"type": "ping"} → {"type": "pong"}
  - {"type": "subscribe_sos", "sos_id": integer}
  - {"type": "unsubscribe_sos", "sos_id": integer}
- Server to client:
  - {"type": "connected", "data": {...}}
  - {"type": "dashboard_count", "data": {"count": integer}}
  - {"type": "new_sos", "data": SOS JSON}
  - {"type": "sos_claimed", "data": { sos_id, volunteer_id, volunteer_name, mission_id, route_polyline, eta_seconds, distance_meters, eta_formatted }}
  - {"type": "sos_resolved", "data": {"sos_id": integer}}
  - {"type": "sos_update", "data": SOS slim JSON}
  - {"type": "victim_update", "sos_id": integer, "data": { status, volunteer, route }}
  - {"type": "subscribed", "sos_id": integer, "message": string}

Real-time interaction patterns:
- Volunteer dashboard:
  - Connect to /api/ws
  - Receive new_sos, sos_claimed, sos_resolved, sos_update, dashboard_count
- Victim app:
  - Connect to /api/ws/victim/{sos_id}
  - Receive victim_update events with live ETA and route

**Section sources**
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/routers/websocket_router.py:138-164](file://backend/routers/websocket_router.py#L138-L164)
- [backend/routers/sos.py:132-135](file://backend/routers/sos.py#L132-L135)
- [backend/routers/rescue.py:94-106](file://backend/routers/rescue.py#L94-L106)
- [backend/routers/rescue.py:154-157](file://backend/routers/rescue.py#L154-L157)
- [backend/routers/rescue.py:218-232](file://backend/routers/rescue.py#L218-L232)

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
text voice_note_b64
text voice_transcript
text voice_transcript_en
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
VOLUNTEERS ||--o{ SOS_SIGNALS : "claimed_sos"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "rescue_missions"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "rescue_missions"
```

**Diagram sources**
- [backend/models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

## Dependency Analysis
External dependencies and integrations:
- OSRM: Routing and ETA via [routing_service.calculate_route:27-93](file://backend/services/routing_service.py#L27-L93)
- MyMemory: Translation via [translate_sos_background:57-87](file://backend/routers/sos.py#L57-L87)
- Twilio: SMS confirmations and alerts via [sms_service:55-117](file://backend/services/sms_service.py#L55-L117)
- Database: Async SQLAlchemy with migrations via [database.init_db:33-57](file://backend/database.py#L33-L57)
- Configuration: Environment variables via [config.py:6-37](file://backend/config.py#L6-L37)

```mermaid
graph TB
SOS["SOS Router"] --> AI["Severity AI"]
SOS --> PRI["Priority Engine"]
SOS --> WS["WebSocket Manager"]
SOS --> SMS["SMS Service"]
SOS --> DB["Database"]
Rescue["Rescue Router"] --> WS
Rescue --> DB
Rescue --> ROUTE["Routing Service"]
Analytics["Analytics Router"] --> CLUS["Clustering"]
Analytics --> ROUTE
Analytics --> DB
WS -.broadcast.-> Dash["Dashboards"]
WS -.broadcast.-> Victim["Victim App"]
```

**Diagram sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [backend/services/sms_service.py:55-117](file://backend/services/sms_service.py#L55-L117)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [backend/routers/websocket_router.py:34-79](file://backend/routers/websocket_router.py#L34-L79)

**Section sources**
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [backend/services/sms_service.py:55-117](file://backend/services/sms_service.py#L55-L117)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/config.py:6-37](file://backend/config.py#L6-L37)

## Performance Considerations
- Asynchronous I/O: All database operations use async SQLAlchemy sessions.
- Background tasks: Translation runs in background to avoid blocking request handling.
- Rate limiting: Not implemented. Add rate limits for SMS webhook and high-throughput endpoints.
- Caching: Consider caching analytics results (e.g., /api/analytics/stats) and heatmap data.
- Pagination: Use limit parameters on list endpoints to cap payload sizes.
- Compression: Enable gzip/deflate on the web server for large JSON responses.
- Database indexing: Ensure indexes on frequently queried fields (status, created_at, volunteer_id).
- External service timeouts: OSRM and translation providers use short timeouts; handle failures gracefully.
- WebSocket scalability: ConnectionManager maintains lists of active connections and SOS subscribers; monitor connection_count and implement backpressure if needed.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Health check:
  - GET /health returns {"status":"ok"}.
- CORS issues:
  - CORS is enabled for development; adjust allow_origins in production.
- SMS not delivered:
  - Verify Twilio credentials in environment; falls back to simulation mode if missing.
  - Check logs for Twilio initialization warnings.
- Routing failures:
  - OSRM may be unreachable; endpoints return 503 or empty route data.
- Translation failures:
  - MyMemory provider may be down; manual translation endpoint returns 502.
- Duplicate claim prevention:
  - Attempting to claim an already claimed/resolved SOS returns 409.

**Section sources**
- [backend/main.py:126-128](file://backend/main.py#L126-L128)
- [backend/main.py:85-91](file://backend/main.py#L85-L91)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/services/routing_service.py:56-63](file://backend/services/routing_service.py#L56-L63)
- [backend/routers/rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)

## Conclusion
This API reference documents the ResQnet backend REST and WebSocket interfaces, including request/response schemas, real-time event types, and operational guidance. For production deployments, consider adding authentication, rate limiting, caching, and monitoring. The modular design allows swapping out external services (e.g., severity classification, routing) with minimal impact.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Authentication Methods
- Public endpoints: No authentication required.
- SMS webhook: No API key; relies on Twilio to POST to the configured URL.

**Section sources**
- [backend/routers/sos.py:352-406](file://backend/routers/sos.py#L352-L406)

### Error Handling Strategies
- HTTP exceptions raised with appropriate status codes (4xx/5xx).
- Graceful fallbacks for external services (e.g., simulation mode for SMS, fallback clustering without sklearn).
- Validation errors surfaced via Pydantic models.

**Section sources**
- [backend/routers/sos.py:184-186](file://backend/routers/sos.py#L184-L186)
- [backend/routers/volunteer.py:68-71](file://backend/routers/volunteer.py#L68-L71)
- [backend/routers/rescue.py:133-136](file://backend/routers/rescue.py#L133-L136)
- [backend/services/clustering.py:59-69](file://backend/services/clustering.py#L59-L69)

### Rate Limiting Considerations
- Not implemented in code. Recommended approaches:
  - Token bucket or sliding window per IP for SMS webhook
  - Per-user rate limits for location updates and route requests
  - Circuit breaker for external services (OSRM, MyMemory, Twilio)

[No sources needed since this section provides general guidance]

### Versioning Information
- API version: 1.0.0
- OpenAPI docs: /api/docs (Swagger UI), /api/redoc (ReDoc)

**Section sources**
- [backend/main.py:76-83](file://backend/main.py#L76-L83)

### Common Use Cases and Client Implementation Guidelines
- Emergency responders:
  - Poll GET /api/sos?status=active&limit=100 for priority list
  - Subscribe to WebSocket /api/ws for live updates
- Victim app:
  - Connect to /api/ws/victim/{sos_id} for ETA and route updates
  - Use GET /api/sos/{sos_id}/tracking for live tracking
- Volunteer dashboard:
  - Use GET /api/rescue/active for current missions
  - Claim rescues via POST /api/rescue/claim/{sos_id}
  - Update location via POST /api/rescue/{mission_id}/update-location

[No sources needed since this section provides general guidance]

### Protocol-Specific Debugging Tools and Monitoring Approaches
- REST:
  - Swagger UI: /api/docs
  - ReDoc: /api/redoc
  - Health: /health
- WebSocket:
  - Use browser devtools Network tab to inspect WS frames
  - Log connection_count and event throughput
- External services:
  - Monitor OSRM availability and response times
  - Track Twilio delivery status and retry logs
  - Observe translation provider availability

**Section sources**
- [backend/main.py:76-83](file://backend/main.py#L76-L83)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)