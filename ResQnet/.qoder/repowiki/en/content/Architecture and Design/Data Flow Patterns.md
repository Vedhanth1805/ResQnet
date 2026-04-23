# Data Flow Patterns

<cite>
**Referenced Files in This Document**
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/config.py](file://backend/config.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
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
This document explains ResQnet’s data flow patterns across the disaster response platform. It focuses on the systematic movement of information from SOS submission to real-time status updates, including severity classification, priority scoring, volunteer matching, mission assignment, and live dashboards. It also documents the event-driven architecture using WebSockets, the analytics and reporting workflows for heatmaps and risk zones, and the offline-first synchronization strategies implemented through background tasks and resilient endpoints.

## Project Structure
The backend is organized around:
- Application entry and lifecycle management
- Asynchronous SQLAlchemy ORM models
- Feature-based routers (SOS, Rescue, Volunteer, Analytics, WebSocket)
- Domain services (severity classification, priority scoring, routing, SMS)
- Configuration and database initialization

```mermaid
graph TB
A["main.py<br/>FastAPI app, mounts, CORS, routers"] --> B["routers/*<br/>SOS, Rescue, Volunteer, Analytics, WebSocket"]
A --> C["database.py<br/>Async engine, sessions, migrations"]
A --> D["config.py<br/>Environment variables"]
B --> E["models/*.py<br/>SOSSignal, RescueMission, Volunteer"]
B --> F["services/*<br/>severity_ai, priority_engine, routing_service, sms_service"]
F --> G["external APIs<br/>OSRM, Twilio"]
```

**Diagram sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/database.py:25-57](file://backend/database.py#L25-L57)
- [backend/config.py:6-38](file://backend/config.py#L6-L38)

**Section sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/database.py:25-57](file://backend/database.py#L25-L57)
- [backend/config.py:6-38](file://backend/config.py#L6-L38)

## Core Components
- SOSSignal: Captures SOS submissions, severity, priority, voice transcripts, and route tracking fields.
- RescueMission: Tracks volunteer missions, statuses, and route metadata.
- Volunteer: Stores volunteer profiles, GPS, and live tracking fields.
- Routers: Expose REST endpoints for SOS, Rescue, Volunteer, Analytics, and WebSocket.
- Services: Implement severity classification, priority scoring, routing, and SMS integrations.
- Database: Async SQLAlchemy with safe migration support.

Key responsibilities:
- SOS router orchestrates severity classification, priority scoring, background translation, and WebSocket broadcasts.
- Rescue router handles claim, status updates, and live tracking with route recalculation.
- Volunteer router manages registration, location updates, and status toggles.
- Analytics router computes heatmaps, risk zones, and system stats.
- WebSocket router provides real-time broadcast and victim-specific channels.

**Section sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [backend/routers/analytics.py:19-170](file://backend/routers/analytics.py#L19-L170)
- [backend/routers/websocket_router.py:14-165](file://backend/routers/websocket_router.py#L14-L165)

## Architecture Overview
ResQnet follows a layered architecture with clear separation of concerns:
- Presentation: FastAPI routers expose REST endpoints and WebSocket endpoints.
- Domain: Routers coordinate orchestration and call domain services.
- Persistence: Async SQLAlchemy models and sessions.
- Integration: External services for routing (OSRM) and messaging (Twilio).

```mermaid
graph TB
subgraph "Presentation"
R1["SOS Router"]
R2["Rescue Router"]
R3["Volunteer Router"]
R4["Analytics Router"]
R5["WebSocket Router"]
end
subgraph "Domain"
S1["Severity AI"]
S2["Priority Engine"]
S3["Routing Service"]
S4["SMS Service"]
end
subgraph "Persistence"
M1["SOSSignal"]
M2["RescueMission"]
M3["Volunteer"]
end
subgraph "Integration"
E1["OSRM"]
E2["Twilio"]
end
R1 --> S1
R1 --> S2
R1 --> S4
R1 --> R5
R2 --> S3
R2 --> R5
R3 --> R5
R4 --> S3
S1 --> M1
S2 --> M1
S3 --> M1
S3 --> M2
S4 --> E2
S3 --> E1
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [backend/routers/analytics.py:19-170](file://backend/routers/analytics.py#L19-L170)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/routing_service.py:27-233](file://backend/services/routing_service.py#L27-L233)
- [backend/services/sms_service.py:55-229](file://backend/services/sms_service.py#L55-L229)
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)

## Detailed Component Analysis

### SOS Signal Processing Pipeline
End-to-end flow from submission to live dashboard updates:
1. Client submits SOS via POST /api/sos with location, message, optional voice data.
2. Severity AI classifies the message into a numeric score and label.
3. Priority Engine computes a composite score considering severity, time decay, proximity to available volunteers, and risk zones.
4. SOS is persisted with status “active” and initial route fields.
5. WebSocket broadcast notifies all dashboards of a new SOS.
6. Optional SMS confirmation is sent to the victim if a phone number is provided.
7. Background translation attempts to translate non-English transcripts to English and broadcasts updates.

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant SOS as "SOS Router"
participant Severity as "Severity AI"
participant Priority as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Manager"
Client->>SOS : "POST /api/sos"
SOS->>Severity : "classify(message)"
Severity-->>SOS : "score, label"
SOS->>DB : "create SOSSignal (status=active)"
SOS->>Priority : "calculate(severity, volunteers, created_at)"
Priority-->>SOS : "priority_score"
SOS->>DB : "commit + refresh"
SOS->>WS : "broadcast {type : new_sos}"
SOS-->>Client : "SOSSignal JSON"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/routers/websocket_router.py:34-44](file://backend/routers/websocket_router.py#L34-L44)

**Section sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/routers/websocket_router.py:34-44](file://backend/routers/websocket_router.py#L34-L44)

### Volunteer Assignment Workflow
The rescue workflow ensures single-assignment and live tracking:
1. Volunteer claims an SOS via POST /api/rescue/claim/{sos_id}.
2. Router validates uniqueness and calculates route if volunteer location is available.
3. SOS status transitions to “claimed,” volunteer marked on mission.
4. A RescueMission record is created with route metadata.
5. WebSocket broadcasts claim details to dashboards and victim-specific channel.
6. Live updates: periodic location updates recalculate ETA and broadcast to victim.
7. Status updates transition mission to completed/aborted, freeing volunteer and resolving SOS.

```mermaid
sequenceDiagram
participant Vol as "Volunteer Dashboard"
participant Rescue as "Rescue Router"
participant Routing as "Routing Service"
participant DB as "Database"
participant WS as "WebSocket Manager"
Vol->>Rescue : "POST /api/rescue/claim/{sos_id}"
Rescue->>DB : "fetch SOS + Volunteer"
Rescue->>Routing : "calculate_route(vols.lat, vols.lon, sos.lat, sos.lon)"
Routing-->>Rescue : "RouteResult"
Rescue->>DB : "update SOS (status=claimed), create RescueMission"
Rescue->>WS : "broadcast {type : sos_claimed}, {type : victim_update}"
Vol->>Rescue : "PATCH /api/rescue/{mission_id}/status"
Rescue->>DB : "update mission + SOS"
Rescue->>WS : "broadcast {type : mission_update}"
```

**Diagram sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

### Real-Time Status Updates via WebSocket
WebSocket endpoints provide live updates:
- General feed: /ws connects all dashboards and broadcasts counts and events.
- Victim-specific feed: /ws/victim/{sos_id} allows targeted updates for the SOS owner.
- Subscription protocol: clients send subscribe/unsubscribe messages to manage channels.
- Broadcast targets: SOS updates, mission changes, volunteer movements, and dashboard counts.

```mermaid
sequenceDiagram
participant Client as "Dashboard/Victim App"
participant WS as "WebSocket Router"
participant Manager as "ConnectionManager"
Client->>WS : "connect /ws or /ws/victim/{sos_id}"
WS->>Manager : "connect()"
Manager-->>Client : "welcome + active_dashboards"
Client->>WS : "{type : subscribe_sos, sos_id}"
WS->>Manager : "subscribe_to_sos()"
loop Live Updates
Manager->>Client : "broadcast {type : ...}"
end
```

**Diagram sources**
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

**Section sources**
- [backend/routers/websocket_router.py:14-165](file://backend/routers/websocket_router.py#L14-L165)

### Offline-First Data Synchronization and Conflict Resolution
Offline-first patterns are implemented through:
- Background tasks for non-blocking operations (e.g., translation).
- Robust GET endpoints that reconstruct derived data (e.g., route calculation on demand).
- Idempotent updates: duplicate claim prevention and status guards.
- Graceful degradation: routing and SMS fall back to simulation mode when external services are unavailable.

Conflict resolution strategies:
- Duplicate claim prevention: SOS status checked before assignment.
- Status guards: mission updates enforce allowed transitions.
- Background reconciliation: route recalculation on periodic location updates.

**Section sources**
- [backend/routers/sos.py:57-87](file://backend/routers/sos.py#L57-L87)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

### Batch Processing Workflows for Analytics and Reporting
Analytics endpoints compute:
- Heatmap clusters: clusters active/claimed SOS signals for visualization.
- Risk zones: infers risk polygons from SOS density.
- Priority list: top SOS signals by computed priority score.
- Coverage metrics: volunteer availability and average response distance.
- System stats: counts across SOS, Volunteers, and Missions.

```mermaid
flowchart TD
Start(["Analytics Request"]) --> Fetch["Fetch SOS/Volunteer/Mission records"]
Fetch --> Cluster["Cluster SOS signals for heatmap"]
Fetch --> Zones["Compute risk zones from SOS density"]
Fetch --> Priority["Sort SOS by priority_score"]
Fetch --> Coverage["Compute volunteer coverage metrics"]
Fetch --> Stats["Aggregate system stats"]
Cluster --> Return["Return aggregated results"]
Zones --> Return
Priority --> Return
Coverage --> Return
Stats --> Return
```

**Diagram sources**
- [backend/routers/analytics.py:19-170](file://backend/routers/analytics.py#L19-L170)

**Section sources**
- [backend/routers/analytics.py:19-170](file://backend/routers/analytics.py#L19-L170)

### SMS-Based SOS Ingestion and Alerts
Twilio integration supports:
- Inbound parsing: extracts coordinates and message from SMS using keyword detection and geocoding.
- Confirmation reply: SMS sent to victim acknowledging receipt.
- Critical alert: SMS sent to nearby active volunteers for high-severity SOS.

```mermaid
sequenceDiagram
participant Twilio as "Twilio"
participant SOS as "SOS Router"
participant SMS as "SMS Service"
participant DB as "Database"
participant WS as "WebSocket Manager"
Twilio->>SOS : "POST /api/sos/sms-webhook"
SOS->>SMS : "parse_incoming_sms(body, from)"
SMS-->>SOS : "parsed coordinates + message"
SOS->>DB : "submit_sos(...) via main flow"
SOS->>SMS : "send_rescue_alert(...) to nearby volunteers"
SOS-->>Twilio : "build_twiml_response(confirmed)"
```

**Diagram sources**
- [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)

**Section sources**
- [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)

## Dependency Analysis
- Routers depend on models and services; services depend on external integrations and configuration.
- Database is initialized once at startup and reused via dependency injection.
- WebSocket manager is a singleton shared across routers for broadcasting.

```mermaid
graph LR
Config["config.py"] --> Main["main.py"]
Main --> Routers["routers/*"]
Routers --> Models["models/*"]
Routers --> Services["services/*"]
Services --> Ext1["OSRM"]
Services --> Ext2["Twilio"]
DB["database.py"] --> Models
Routers --> DB
```

**Diagram sources**
- [backend/config.py:6-38](file://backend/config.py#L6-L38)
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [backend/routers/analytics.py:19-170](file://backend/routers/analytics.py#L19-L170)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/database.py:25-57](file://backend/database.py#L25-L57)

**Section sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/database.py:25-57](file://backend/database.py#L25-L57)
- [backend/config.py:6-38](file://backend/config.py#L6-L38)

## Performance Considerations
- Asynchronous I/O: All database operations use async SQLAlchemy to minimize blocking.
- Background tasks: Translation and non-critical work offloaded to prevent request latency.
- Efficient queries: Sorting by priority score and filtering by status reduce payload sizes.
- Route caching: Recompute routes on-demand and persist minimal route metadata to avoid repeated heavy computations.
- External service timeouts: OSRM and HTTPX clients use timeouts to prevent stalls.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- WebSocket disconnects: Manager removes dead sockets and rebroadcasts connection counts.
- Routing failures: Graceful fallback with None returns; clients handle missing route data.
- SMS failures: Simulation mode logs and continues; TwiML responses still returned to Twilio.
- Duplicate claims: Router raises conflict errors when SOS is already claimed or resolved.
- Background translation: Failures are caught and logged; UI updates when translation completes.

**Section sources**
- [backend/routers/websocket_router.py:34-80](file://backend/routers/websocket_router.py#L34-L80)
- [backend/services/routing_service.py:56-94](file://backend/services/routing_service.py#L56-L94)
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)
- [backend/routers/rescue.py:36-44](file://backend/routers/rescue.py#L36-L44)
- [backend/routers/sos.py:57-87](file://backend/routers/sos.py#L57-L87)

## Conclusion
ResQnet’s data flows are designed for resilience and responsiveness. SOS submissions trigger immediate severity classification and priority scoring, followed by live broadcasts to dashboards and victims. The rescue workflow enforces single assignment and provides real-time ETA updates through WebSocket channels. Background tasks and robust error handling ensure offline-first usability, while analytics endpoints enable situational awareness and resource planning.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Model Relationships
```mermaid
erDiagram
SOSSignal {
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
datetime created_at
datetime updated_at
}
Volunteer {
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
datetime registered_at
datetime last_seen
}
RescueMission {
int id PK
int sos_id FK
int volunteer_id FK
string status
string notes
datetime claimed_at
datetime completed_at
text route_polyline
int eta_seconds
int distance_meters
}
Volunteer ||--o{ SOSSignal : "claims"
Volunteer ||--o{ RescueMission : "performs"
SOSSignal ||--o{ RescueMission : "generates"
```

**Diagram sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)