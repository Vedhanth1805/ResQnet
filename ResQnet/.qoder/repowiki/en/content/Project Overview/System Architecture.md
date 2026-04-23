# System Architecture

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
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
This document describes the ResQnet system architecture with a focus on the high-level design and component relationships. ResQnet is an offline-first disaster response platform that coordinates SOS submissions, real-time volunteer dashboards, and automated SMS fallback. It integrates AI-driven severity classification, priority scoring, spatial clustering, and routing services, and runs in containers with a PostGIS-enabled database.

## Project Structure
ResQnet is organized into a backend API service, a database layer, and multiple frontend applications. The backend exposes REST APIs and WebSocket hubs, mounts static frontend apps, and orchestrates AI services. The frontend includes Progressive Web Apps (PWAs) with service workers implementing offline-first strategies.

```mermaid
graph TB
subgraph "Backend"
M["FastAPI App<br/>backend/main.py"]
RWS["WebSocket Router<br/>backend/routers/websocket_router.py"]
RSOS["SOS Router<br/>backend/routers/sos.py"]
CFG["Config<br/>backend/config.py"]
DB["Database Engine<br/>backend/database.py"]
end
subgraph "Services"
PRI["Priority Engine<br/>backend/services/priority_engine.py"]
CLU["Clustering<br/>backend/services/clustering.py"]
ROUTE["Routing Service<br/>backend/services/routing_service.py"]
SMS["SMS Service<br/>backend/services/sms_service.py"]
end
subgraph "Models"
MSOS["SOSSignal<br/>backend/models/sos.py"]
MRES["RescueMission<br/>backend/models/rescue.py"]
end
subgraph "Frontend"
SW1["Mobile SW<br/>frontend/mobile/sw.js"]
SW2["Victim App SW<br/>frontend/victim-app/sw.js"]
FE1["Mobile App"]
FE2["Victim App"]
FE3["Volunteer Dashboard"]
end
subgraph "Infrastructure"
DC["Docker Compose<br/>docker-compose.yml"]
PG["PostGIS DB"]
end
M --> RWS
M --> RSOS
RSOS --> PRI
RSOS --> CLU
RSOS --> ROUTE
RSOS --> SMS
RSOS --> DB
DB --> MSOS
DB --> MRES
FE1 --> M
FE2 --> M
FE3 --> M
SW1 --> FE1
SW2 --> FE2
DC --> PG
DC --> M
CFG --> M
CFG --> ROUTE
CFG --> SMS
```

**Diagram sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/config.py:6-38](file://backend/config.py#L6-L38)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)
- [backend/main.py:100-124](file://backend/main.py#L100-L124)
- [docker-compose.yml:3-42](file://docker-compose.yml#L3-L42)

## Core Components
- Backend API (FastAPI): Central entrypoint exposing REST endpoints and mounting frontend apps as static assets. It initializes the database, sets CORS, and defines core routers for SOS, volunteers, rescues, analytics, and WebSocket hubs.
- Database Layer: Asynchronous SQLAlchemy engine configured for either SQLite or PostgreSQL/PostGIS via environment variables. Schema migrations safely add new columns without data loss.
- Services:
  - Priority Engine: Computes a composite priority score combining severity, time decay, proximity to available volunteers, and risk zone bonus.
  - Clustering: DBSCAN-based spatial clustering for heatmap generation and hotspot identification.
  - Routing Service: Integrates with OSRM to compute routes, ETAs, and turn-by-turn directions.
  - SMS Service: Twilio integration for SOS confirmations and alerts; falls back to simulation mode when credentials are missing.
- Frontend Applications: Multiple PWAs (mobile, victim app, volunteer dashboard) with service workers implementing offline-first strategies and background sync.
- Infrastructure: Docker Compose provisions PostGIS and the backend service, enabling containerized deployment.

**Section sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/services/priority_engine.py:16-128](file://backend/services/priority_engine.py#L16-L128)
- [backend/services/clustering.py:18-164](file://backend/services/clustering.py#L18-L164)
- [backend/services/routing_service.py:17-233](file://backend/services/routing_service.py#L17-L233)
- [backend/services/sms_service.py:55-229](file://backend/services/sms_service.py#L55-L229)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)
- [docker-compose.yml:3-42](file://docker-compose.yml#L3-L42)

## Architecture Overview
ResQnet follows a microservices-like architecture within a single containerized backend process:
- Backend API: Exposes REST endpoints and WebSocket hubs for real-time updates.
- Database Layer: Supports both local SQLite and PostGIS-enabled PostgreSQL for spatial analytics.
- AI/Service Layer: Priority scoring, clustering, routing, and SMS services integrated into request handlers.
- Frontend Layer: Multiple PWAs with service workers for offline-first behavior and background sync.

```mermaid
graph TB
Client["Client Apps<br/>Mobile/Victim/Volunteer Dashboards"] --> API["FastAPI Backend<br/>REST + WebSocket"]
API --> DB["Database<br/>SQLAlchemy Async"]
API --> PRI["Priority Engine"]
API --> CLU["Clustering"]
API --> ROUTE["Routing Service"]
API --> SMS["SMS Service"]
DB --> Models["ORM Models"]
Client -. "Service Workers<br/>Offline Queue + Sync" .-> Client
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)

## Detailed Component Analysis

### Backend API and Routers
- Entry point initializes CORS, mounts frontend apps, and registers routers for SOS, volunteers, rescues, analytics, and WebSocket hubs.
- SOS router handles submission, priority scoring, severity classification, translation, SMS confirmation, and broadcasting via WebSocket.
- WebSocket router manages real-time connections, supports global and SOS-specific subscriptions, and tracks connection counts.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant API as "SOS Router"
participant PRI as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Manager"
Client->>API : "POST /api/sos/"
API->>PRI : "calculate(sos_lat, sos_lon, severity, volunteers)"
PRI-->>API : "priority_score"
API->>DB : "persist SOS + score"
API->>WS : "broadcast new_sos"
API-->>Client : "SOS response"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [backend/main.py:94-124](file://backend/main.py#L94-L124)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

### Database Design and PostGIS
- Asynchronous SQLAlchemy engine configured via environment variables.
- Safe migration helper adds new columns without data loss.
- Models define SOS signals, rescue missions, and relationships. SOS model includes voice transcription fields and route tracking attributes.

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
datetime created_at
datetime updated_at
}
RESCUE_MISSIONS {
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
VOLUNTEERS {
int id PK
string name
string phone
boolean is_active
boolean is_on_mission
float latitude
float longitude
float heading
float speed
}
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "claims"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "claims"
VOLUNTEERS ||--o{ SOS_SIGNALS : "claimed_by"
```

**Diagram sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

**Section sources**
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

### Offline-First Strategy and Service Worker Queue
- Victim App service worker:
  - Network-first caching for static assets.
  - Offline queue for SOS POST requests stored in Cache Storage.
  - Background sync to flush queued SOS when connectivity is restored.
- Mobile App service worker:
  - Basic caching for static assets.

```mermaid
flowchart TD
Start(["SOS POST Request"]) --> Online{"Network Available?"}
Online --> |Yes| Fetch["Fetch to /api/sos"]
Fetch --> OK{"HTTP 200 OK?"}
OK --> |Yes| Respond["Respond with SOS result"]
OK --> |No| Queue["Store in Cache under /__sos_queue/<ts>"]
Online --> |No| Queue
Queue --> Notify["Notify UI: SOS_QUEUED"]
Notify --> Respond
Sync["Background Sync Event"] --> Flush["Iterate queued items"]
Flush --> ReFetch["POST queued item to /api/sos/"]
ReFetch --> Delete["Delete successful item from cache"]
Delete --> Report["Report SOS_SYNCED to UI"]
```

**Diagram sources**
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)

**Section sources**
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-18)

### Real-Time Communication Pattern (WebSocket Hubs)
- Global hub broadcasts SOS events to all connected dashboards.
- Dedicated per-SOS channel allows victims to track their assigned volunteer.
- Connection manager maintains active connections and SOS subscriptions, periodically broadcasting dashboard counts.

```mermaid
sequenceDiagram
participant WSClient as "Dashboard/Victim Client"
participant Hub as "WebSocket Router"
participant DB as "Database"
participant Dash as "Volunteer Dashboard"
WSClient->>Hub : "Connect /ws or /ws/victim/{sos_id}"
Hub->>WSClient : "Welcome + dashboard_count"
Note over Hub : "Broadcast dashboard_count"
DB-->>Hub : "New SOS persisted"
Hub->>Dash : "broadcast new_sos"
WSClient->>Hub : "subscribe_sos { sos_id }"
Hub->>WSClient : "subscribed"
Hub->>WSClient : "volunteer_moved / sos_resolved"
```

**Diagram sources**
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

**Section sources**
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)

### Data Flow: SOS Submission to Volunteer Assignment
- Submission: Severity classification, persistence, priority scoring, optional SMS confirmation, and WebSocket broadcast.
- Priority Scoring: Severity, time decay, proximity to nearest available volunteer, and risk zone bonus.
- Volunteer Assignment: Volunteers claim SOS via dedicated endpoints; duplicate prevention enforced at database level.
- Tracking: Real-time route calculation and ETA updates; victim can track progress via dedicated WebSocket channel.

```mermaid
flowchart TD
Submit["SOS Submitted"] --> Classify["Severity Classification"]
Classify --> Persist["Persist SOS Signal"]
Persist --> Score["Calculate Priority Score"]
Score --> Broadcast["Broadcast new_sos"]
Persist --> RouteCalc["Optional: Calculate Route"]
RouteCalc --> UpdateSOS["Update SOS route fields"]
Broadcast --> Assign["Volunteer Claims SOS"]
Assign --> Mission["Create Rescue Mission"]
Mission --> Track["Real-time Updates via WS"]
Track --> ETA["ETA/Destination Info"]
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [backend/routers/sos.py:92-344](file://backend/routers/sos.py#L92-L344)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/routing_service.py:27-135](file://backend/services/routing_service.py#L27-L135)

### Container Orchestration with Docker Compose
- PostGIS service configured with health checks and persistent volume.
- Backend service built from Dockerfile, exposing port 8000, setting DATABASE_URL, DEMO_MODE, and Twilio credentials.
- Backend depends on database health before starting.

```mermaid
graph TB
DC["docker-compose.yml"]
DB["postgis/postgis:16-3.4<br/>Port 5432"]
BE["ResQnet Backend<br/>Uvicorn on 8000"]
DC --> DB
DC --> BE
BE --> DB
```

**Diagram sources**
- [docker-compose.yml:3-42](file://docker-compose.yml#L3-L42)

**Section sources**
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

### External Service Integrations
- Twilio: SMS confirmation to victims and alerts to nearby volunteers; fallback to simulation mode when credentials are absent. Inbound webhook parses SOS messages and converts them to SOS signals.
- OSRM: Routing service calculates optimal routes, ETAs, and turn-by-turn directions; includes nearest road snapping.

```mermaid
graph TB
SMS["Twilio SMS Service"] --> IN["Inbound Webhook"]
IN --> SOS["Create SOS Signal"]
SMS --> OUT["Outbound Confirmation/Alerts"]
ROUTE["OSRM Routing Service"] --> NAV["Turn-by-Turn + ETA"]
SOS --> PRI["Priority Engine"]
SOS --> ROUTE
```

**Diagram sources**
- [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

**Section sources**
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [backend/services/sms_service.py:55-229](file://backend/services/sms_service.py#L55-L229)
- [backend/services/routing_service.py:12-135](file://backend/services/routing_service.py#L12-L135)

## Dependency Analysis
- Backend API depends on routers, services, and database configuration. Routers depend on services and WebSocket manager. Models encapsulate persistence and relationships.
- Frontend service workers depend on browser Cache and Sync APIs; they enqueue SOS submissions and flush them on reconnect.
- Infrastructure dependencies include PostGIS for spatial analytics and OSRM for routing.

```mermaid
graph LR
API["backend/main.py"] --> Routers["routers/*"]
Routers --> Services["services/*"]
Services --> Config["backend/config.py"]
Services --> DB["backend/database.py"]
DB --> Models["models/*"]
Frontend["frontend/*"] --> SW["service workers"]
SW --> API
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/services/sms_service.py:17-17](file://backend/services/sms_service.py#L17-L17)
- [backend/services/routing_service.py:12-12](file://backend/services/routing_service.py#L12-L12)
- [backend/database.py:16-22](file://backend/database.py#L16-L22)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)

**Section sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/services/sms_service.py:17-17](file://backend/services/sms_service.py#L17-L17)
- [backend/services/routing_service.py:12-12](file://backend/services/routing_service.py#L12-L12)
- [backend/database.py:16-22](file://backend/database.py#L16-L22)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)

## Performance Considerations
- Asynchronous I/O: SQLAlchemy async sessions and HTTPX clients minimize blocking during database and external API calls.
- Caching and Background Sync: Service workers reduce repeated network requests and queue offline submissions to avoid data loss.
- Spatial Analytics: DBSCAN clustering and risk zone aggregation rely on efficient distance computations; fallback logic ensures operation without scikit-learn.
- Routing: OSRM calls are asynchronous with timeouts; nearest road snapping provides robustness for off-road coordinates.

## Troubleshooting Guide
- Database initialization failures: Verify DATABASE_URL and PostGIS availability; ensure migrations succeed.
- Twilio issues: Confirm credentials and webhook URL; SMS service falls back to simulation mode when missing credentials.
- OSRM unavailability: Routing endpoints return 503 when service is unreachable; verify OSRM_BASE_URL and profile.
- Duplicate rescue claims: Database-level atomic updates prevent race conditions; handle 409 responses on claim attempts.
- WebSocket disconnections: Connection manager removes dead sockets and rebroadcasts dashboard counts; clients should reconnect automatically.

**Section sources**
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)
- [backend/services/routing_service.py:56-94](file://backend/services/routing_service.py#L56-L94)
- [backend/routers/sos.py:334-344](file://backend/routers/sos.py#L334-L344)
- [backend/routers/websocket_router.py:34-50](file://backend/routers/websocket_router.py#L34-L50)

## Conclusion
ResQnet’s architecture combines a modular backend API, robust database layer, and offline-first frontend experiences to deliver resilient disaster response coordination. The integration of AI services, real-time WebSocket hubs, and external providers enables scalable, low-latency operations even in challenging environments. Containerization with Docker Compose simplifies deployment and maintenance.