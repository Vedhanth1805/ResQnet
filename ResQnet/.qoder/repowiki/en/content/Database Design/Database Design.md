# Database Design

<cite>
**Referenced Files in This Document**
- [sos.py](file://backend/models/sos.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [rescue.py](file://backend/models/rescue.py)
- [database.py](file://backend/database.py)
- [config.py](file://backend/config.py)
- [seed.py](file://backend/seed.py)
- [sos_router.py](file://backend/routers/sos.py)
- [volunteer_router.py](file://backend/routers/volunteer.py)
- [clustering.py](file://backend/services/clustering.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [severity_ai.py](file://backend/services/severity_ai.py)
- [main.py](file://backend/main.py)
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
This document provides comprehensive database design documentation for the ResQnet emergency response platform. It focuses on the data model for SOSSignal, Volunteer, and RescueMission entities, detailing field definitions, data types, relationships, constraints, and operational patterns optimized for real-time emergency operations. It also covers SOS status management, volunteer availability tracking, rescue mission lifecycle, geospatial indexing considerations, caching strategies for frequently accessed SOS signals, performance characteristics for spatial queries, data lifecycle and retention, and security/access control requirements.

## Project Structure
The database layer is implemented using SQLAlchemy declarative models with an asynchronous engine. The models define the core entities and their relationships. Supporting services handle severity classification, priority scoring, clustering, routing, and SMS integration. The application lifecycle initializes the database and optionally seeds demo data.

```mermaid
graph TB
subgraph "Models"
SOS["SOSSignal<br/>sos_signals"]
VOL["Volunteer<br/>volunteers"]
RESCUE["RescueMission<br/>rescue_missions"]
end
subgraph "Services"
SEV["SeverityAI"]
PRI["PriorityEngine"]
CLU["Clustering"]
ROUTE["RoutingService"]
end
subgraph "Routers"
SOS_R["SOS Router"]
VOL_R["Volunteer Router"]
end
DB["Database Engine<br/>SQLAlchemy Async"]
SOS_R --> SOS
VOL_R --> VOL
SOS_R --> RESCUE
VOL_R --> RESCUE
SOS --> VOL
RESCUE --> SOS
RESCUE --> VOL
SOS --> SEV
SOS --> PRI
SOS --> ROUTE
VOL --> PRI
SOS --> CLU
SOS --- DB
VOL --- DB
RESCUE --- DB
```

**Diagram sources**
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos_router.py:92-146](file://backend/routers/sos.py#L92-L146)
- [volunteer_router.py:41-57](file://backend/routers/volunteer.py#L41-L57)
- [clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [database.py:16-31](file://backend/database.py#L16-L31)

**Section sources**
- [database.py:1-57](file://backend/database.py#L1-L57)
- [main.py:46-74](file://backend/main.py#L46-L74)

## Core Components
This section documents the three core entities and their fields, data types, and constraints.

- SOSSignal (table: sos_signals)
  - Fields:
    - id: Integer, primary key, indexed
    - latitude: Float, not null
    - longitude: Float, not null
    - message: String, default empty
    - severity: Integer, default 3 (scale 1–5)
    - severity_label: String, default "medium"
    - status: String, default "active" (values: active, claimed, resolved)
    - language: String, default "en"
    - phone: String, nullable
    - priority_score: Float, default 0.0
    - is_crowd_reported: Boolean, default False
    - is_auto_triggered: Boolean, default False
    - voice_note_b64: Text, nullable (base64 WebM/OGG)
    - voice_transcript: Text, nullable (device transcript)
    - voice_transcript_en: Text, nullable (English translation)
    - volunteer_id: Integer, foreign key to volunteers.id, nullable
    - route_polyline: Text, nullable (encoded polyline)
    - eta_seconds: Integer, nullable (seconds)
    - distance_meters: Integer, nullable (meters)
    - created_at: DateTime, default UTC
    - updated_at: DateTime, default UTC, on update UTC
  - Relationships:
    - volunteer: relationship to Volunteer (back_populates)
    - rescue_missions: relationship to RescueMission (back_populates)

- Volunteer (table: volunteers)
  - Fields:
    - id: Integer, primary key, indexed
    - name: String, not null
    - latitude: Float, nullable
    - longitude: Float, nullable
    - phone: String, nullable
    - specialty: String, default "general" (general, medical, search, fire)
    - is_active: Boolean, default True
    - is_on_mission: Boolean, default False
    - heading: Float, nullable (degrees)
    - speed: Float, nullable (km/h)
    - registered_at: DateTime, default UTC
    - last_seen: DateTime, default UTC
  - Relationships:
    - claimed_sos: relationship to SOSSignal (back_populates)
    - rescue_missions: relationship to RescueMission (back_populates)

- RescueMission (table: rescue_missions)
  - Fields:
    - id: Integer, primary key, indexed
    - sos_id: Integer, foreign key to sos_signals.id, not null
    - volunteer_id: Integer, foreign key to volunteers.id, not null
    - status: String, default "en_route" (values: en_route, on_scene, completed, aborted)
    - notes: String, default empty
    - claimed_at: DateTime, default UTC
    - completed_at: DateTime, nullable
    - route_polyline: Text, nullable (encoded polyline)
    - eta_seconds: Integer, nullable (seconds)
    - distance_meters: Integer, nullable (meters)
  - Relationships:
    - sos_signal: relationship to SOSSignal (back_populates)
    - volunteer: relationship to Volunteer (back_populates)

Constraints and indexes:
- Primary keys: id on all three tables
- Foreign keys:
  - sos_signals.volunteer_id → volunteers.id
  - rescue_missions.sos_id → sos_signals.id
  - rescue_missions.volunteer_id → volunteers.id
- Indexes:
  - All primary keys are indexed by default
  - Additional indexes recommended for:
    - sos_signals.latitude, sos_signals.longitude (geospatial)
    - sos_signals.status
    - sos_signals.priority_score
    - sos_signals.created_at
    - sos_signals.updated_at
    - volunteers.is_active
    - volunteers.latitude, volunteers.longitude
    - rescue_missions.status
    - rescue_missions.claimed_at

Validation and business rules:
- SOS status transitions:
  - Initial: active
  - Claimed: when a volunteer claims the SOS (via router logic)
  - Resolved: when the rescue is completed
- Volunteer availability:
  - is_active filters active volunteers
  - is_on_mission prevents volunteers from being assigned to multiple concurrent missions
- Mission lifecycle:
  - En route → On scene → Completed or Aborted
- Priority scoring:
  - Composite score 0–100 computed from severity, time decay, proximity, and risk zone bonus
- Geospatial:
  - Coordinates stored as floats; routing and clustering services compute distances and routes

**Section sources**
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)

## Architecture Overview
The database architecture centers on three core entities with explicit foreign key relationships. SOS signals are created by victims and prioritized using severity and proximity metrics. Volunteers claim SOS signals and become associated with RescueMission entries. Routing and clustering services support real-time navigation and hotspot identification.

```mermaid
erDiagram
SOSSIGNALS {
integer id PK
float latitude
float longitude
string message
integer severity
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
integer volunteer_id FK
text route_polyline
integer eta_seconds
integer distance_meters
timestamp created_at
timestamp updated_at
}
VOLUNTEERS {
integer id PK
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
integer id PK
integer sos_id FK
integer volunteer_id FK
string status
string notes
timestamp claimed_at
timestamp completed_at
text route_polyline
integer eta_seconds
integer distance_meters
}
SOSSIGNALS ||--o{ RESCUE_MISSIONS : "has"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "claims"
VOLUNTEERS ||--o{ SOSSIGNALS : "claims"
```

**Diagram sources**
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)

## Detailed Component Analysis

### SOS Signal Entity
Key responsibilities:
- Capture victim SOS with geolocation and multilingual support
- Store severity classification and priority score
- Track voice transcripts and translations
- Maintain route tracking fields for victim visibility
- Timestamps for audit and time-based scoring

Operational patterns:
- Creation pipeline integrates severity AI and priority engine
- Background tasks handle translation and WebSocket broadcasting
- Listing endpoints filter by status and sort by priority

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant Router as "SOS Router"
participant DB as "Database"
participant SEV as "SeverityAI"
participant PRI as "PriorityEngine"
participant WS as "WebSocket Hub"
Client->>Router : POST /api/sos/
Router->>SEV : classify(message)
SEV-->>Router : severity score/label
Router->>DB : insert SOSSignal (status=active)
DB-->>Router : SOSSignal(id, created_at)
Router->>PRI : calculate(priority inputs)
PRI-->>Router : priority_score
Router->>DB : update priority_score
Router->>WS : broadcast {type : "new_sos", data}
Router-->>Client : SOSSignal JSON
```

**Diagram sources**
- [sos_router.py:92-146](file://backend/routers/sos.py#L92-L146)
- [severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)

**Section sources**
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [sos_router.py:92-146](file://backend/routers/sos.py#L92-L146)
- [severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)

### Volunteer Entity
Key responsibilities:
- Track volunteer registration, specialty, and availability
- Maintain live GPS position and movement metadata
- Prevent duplicate mission assignments via is_on_mission flag

Operational patterns:
- Registration endpoint sets initial state
- Location updates refresh last_seen and broadcast movement
- Status toggles enable/disable availability

```mermaid
sequenceDiagram
participant Client as "Volunteer App/Dashboard"
participant Router as "Volunteer Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
Client->>Router : POST /api/volunteer/register
Router->>DB : insert Volunteer (is_active=True)
DB-->>Router : Volunteer(id, registered_at)
Router->>WS : broadcast {type : "volunteer_joined", data}
Client->>Router : PATCH /api/volunteer/{id}/location
Router->>DB : update latitude, longitude, last_seen
DB-->>Router : OK
Router->>WS : broadcast {type : "volunteer_moved", data}
```

**Diagram sources**
- [volunteer_router.py:41-89](file://backend/routers/volunteer.py#L41-L89)

**Section sources**
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [volunteer_router.py:41-89](file://backend/routers/volunteer.py#L41-L89)

### Rescue Mission Entity
Key responsibilities:
- Record SOS-volunteer pairing and mission status
- Track route data and timing for navigation
- Enforce mission lifecycle and duplicate prevention

Operational patterns:
- Mission creation links SOS and volunteer
- Status transitions reflect mission progression
- Route updates integrate with routing service

```mermaid
sequenceDiagram
participant Client as "Dashboard/Volunteer"
participant Router as "Rescue Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
Client->>Router : POST /api/rescue/claim/{sos_id}
Router->>DB : create RescueMission (status=en_route)
DB-->>Router : Mission(id, claimed_at)
Router->>WS : broadcast {type : "sos_claimed", data}
Client->>Router : PATCH /api/rescue/{id}/status
Router->>DB : update status (on_scene/completed/aborted)
DB-->>Router : OK
Router->>WS : broadcast {type : "sos_resolved", data}
```

**Diagram sources**
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos_router.py:334-344](file://backend/routers/sos.py#L334-L344)

**Section sources**
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos_router.py:334-344](file://backend/routers/sos.py#L334-L344)

### SOS Tracking and Routing
Real-time tracking for victims:
- Endpoint returns SOS status, assigned volunteer, mission, and route data
- Route polyline, ETA, and distance are calculated and persisted
- Integration with OSRM for turn-by-turn directions and ETA

```mermaid
sequenceDiagram
participant Client as "Victim Tracker"
participant Router as "SOS Router"
participant DB as "Database"
participant ROUTE as "RoutingService"
Client->>Router : GET /api/sos/{sos_id}/tracking
Router->>DB : fetch SOSSignal + Volunteer
alt volunteer has location
Router->>ROUTE : calculate_route(volunteer, sos)
ROUTE-->>Router : RouteResult(polyline, distance, duration)
Router->>DB : update sos.route_polyline, sos.eta_seconds, sos.distance_meters
end
Router-->>Client : {status, volunteer, mission, route}
```

**Diagram sources**
- [sos_router.py:234-293](file://backend/routers/sos.py#L234-L293)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

**Section sources**
- [sos_router.py:234-293](file://backend/routers/sos.py#L234-L293)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

### Data Validation and Business Rules
- SOS status management:
  - active → claimed → resolved
  - Duplicate rescue prevention enforced at router level
- Volunteer availability:
  - Only active, non-mission volunteers are considered for proximity scoring
- Priority scoring:
  - Severity, time decay, proximity, and risk zone contribute to a 0–100 score
- Translation:
  - Automatic background translation for voice transcripts when missing English
- Routing:
  - ETA and distance updated on-demand and persisted for victim visibility

**Section sources**
- [sos_router.py:334-344](file://backend/routers/sos.py#L334-L344)
- [priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

## Dependency Analysis
The SOS, Volunteer, and RescueMission models depend on the shared Base class and SQLAlchemy ORM relationships. Routers orchestrate data access and business logic, while services encapsulate AI, routing, and analytics.

```mermaid
graph LR
Base["Base (DeclarativeBase)"]
DB["Async Engine + Session"]
SOS["SOSSignal"]
VOL["Volunteer"]
RESCUE["RescueMission"]
SEV["SeverityAI"]
PRI["PriorityEngine"]
CLU["Clustering"]
ROUTE["RoutingService"]
SMS["SMS Service"]
SOS_R["SOS Router"]
VOL_R["Volunteer Router"]
RESCUE_R["Rescue Router"]
Base --> SOS
Base --> VOL
Base --> RESCUE
SOS --> VOL
RESCUE --> SOS
RESCUE --> VOL
SOS_R --> SOS
VOL_R --> VOL
RESCUE_R --> RESCUE
SOS_R --> SEV
SOS_R --> PRI
SOS_R --> ROUTE
SOS_R --> SMS
VOL_R --> PRI
SOS_R --> CLU
SOS --> DB
VOL --> DB
RESCUE --> DB
```

**Diagram sources**
- [database.py:7-9](file://backend/database.py#L7-L9)
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos_router.py:92-146](file://backend/routers/sos.py#L92-L146)
- [volunteer_router.py:41-89](file://backend/routers/volunteer.py#L41-L89)
- [clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

**Section sources**
- [database.py:1-57](file://backend/database.py#L1-L57)
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)

## Performance Considerations
- Geospatial queries:
  - Recommended indexes on sos_signals.latitude, sos_signals.longitude, volunteers.latitude, volunteers.longitude
  - Use spatial extensions (PostGIS) in production for efficient distance and proximity computations
- Sorting and filtering:
  - Index sos_signals.priority_score for fast priority-sorted lists
  - Index sos_signals.status for frequent filtering
- Time-based operations:
  - Index sos_signals.created_at and sos_signals.updated_at for time decay and stats
- Caching strategies:
  - Cache active SOS list keyed by status and priority score
  - Cache recent volunteer locations for proximity scoring
  - Cache route results per SOS-volunteer pair during active missions
- Asynchronous I/O:
  - Use async SQLAlchemy sessions to minimize latency in high-concurrency emergency scenarios
- Routing service reliability:
  - Fallback to cached route data when external OSRM is unavailable
- Batch operations:
  - Seed demo data in batches to reduce transaction overhead

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- SOS not appearing on dashboard:
  - Verify WebSocket broadcast is active and clients are connected
  - Confirm SOS status is active and within listing filters
- Volunteer location not updating:
  - Ensure PATCH /api/volunteer/{id}/location is called with valid coordinates
  - Check last_seen timestamp reflects recent updates
- Route calculation failures:
  - Confirm OSRM service is reachable and profile is valid
  - Validate coordinates are within acceptable bounds
- Priority score anomalies:
  - Check severity classification and time decay inputs
  - Verify volunteer availability and proximity calculations
- Duplicate rescue assignment:
  - Ensure SOS status is checked before claiming
  - Use atomic update patterns to prevent race conditions

**Section sources**
- [sos_router.py:334-344](file://backend/routers/sos.py#L334-L344)
- [volunteer_router.py:74-89](file://backend/routers/volunteer.py#L74-L89)
- [routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)

## Conclusion
The ResQnet database design centers on three tightly integrated entities—SOSSignal, Volunteer, and RescueMission—optimized for real-time emergency operations. Robust relationships, explicit constraints, and service-layer integrations ensure reliable SOS handling, volunteer coordination, and mission tracking. Recommended indexes, caching strategies, and asynchronous operations support high-throughput emergency scenarios. The design accommodates multilingual SOS handling, geospatial analytics, and offline-first communication pathways.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Sample Data Patterns (Demo Mode)
- SOS signals:
  - Randomly distributed around Chennai, India
  - Mixed statuses: active, claimed, resolved
  - Messages in English, Hindi, Tamil, Telugu, Kannada, Malayalam, Urdu, Marathi, French, Arabic
  - Priority scores computed using severity AI and proximity to volunteers
- Volunteers:
  - Eight volunteers with specialties: general, medical, search, fire
  - Active and available for rescue assignment

**Section sources**
- [seed.py:56-130](file://backend/seed.py#L56-L130)
- [README.md:205-214](file://README.md#L205-L214)

### Data Lifecycle and Retention
- Active SOS lifecycle:
  - Created with status active
  - Claimed by a volunteer (status becomes claimed)
  - Resolved upon mission completion
- Historical retention:
  - Consider archiving resolved SOS records after a configurable period
  - Purging policy for stale active SOS beyond threshold time
- Risk zone and clustering:
  - Historical SOS data can inform risk zone polygons for future predictions

[No sources needed since this section provides general guidance]

### Security and Access Control
- Environment configuration:
  - Database URL and credentials managed via environment variables
  - Twilio credentials for SMS integration
- CORS and middleware:
  - Configured for development; adjust origins in production
- Data protection:
  - Sensitive fields (phone numbers) should be masked in public APIs
  - Access logs and audit trails for SOS and mission events
- Authentication:
  - Implement role-based access control for dashboard and administrative endpoints

**Section sources**
- [config.py:6-16](file://backend/config.py#L6-L16)
- [main.py:85-91](file://backend/main.py#L85-L91)