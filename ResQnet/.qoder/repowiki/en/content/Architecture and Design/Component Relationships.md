# Component Relationships

<cite>
**Referenced Files in This Document**
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/config.py](file://backend/config.py)
- [backend/seed.py](file://backend/seed.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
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
This document explains how ResQnet’s architectural components interact and communicate. It traces the end-to-end data flow from victim applications (including SMS and SPA frontends) through FastAPI routers, the SQLAlchemy ORM layer, and external services, and then to real-time WebSocket channels. It also documents the service layer architecture, dependency injection patterns, and event-driven updates that power volunteer assignment and live tracking.

## Project Structure
The backend is organized into clear layers:
- Application entry and lifecycle: FastAPI app initialization, middleware, CORS, static mounts, and health endpoints
- Data persistence: SQLAlchemy asynchronous engine and session management
- Domain models: SQLAlchemy declarative models for SOS signals, volunteers, and rescue missions
- API routers: Feature-based routers for SOS, rescue, volunteer, analytics, and WebSocket
- Services: Business logic modules for severity classification, priority scoring, routing, SMS, and clustering
- Configuration and seeding: Environment-driven configuration and demo data initialization

```mermaid
graph TB
subgraph "FastAPI Application Layer"
A_main["backend/main.py"]
A_ws["backend/routers/websocket_router.py"]
end
subgraph "Persistence Layer"
P_db["backend/database.py"]
P_cfg["backend/config.py"]
end
subgraph "Domain Models"
M_sos["backend/models/sos.py"]
M_rescue["backend/models/rescue.py"]
M_volunteer["backend/models/volunteer.py"]
end
subgraph "Routers"
R_sos["backend/routers/sos.py"]
R_rescue["backend/routers/rescue.py"]
R_volunteer["backend/routers/volunteer.py"]
end
subgraph "Services"
S_sev["backend/services/severity_ai.py"]
S_pri["backend/services/priority_engine.py"]
S_rt["backend/services/routing_service.py"]
S_sms["backend/services/sms_service.py"]
S_clu["backend/services/clustering.py"]
end
A_main --> R_sos
A_main --> R_rescue
A_main --> R_volunteer
A_main --> A_ws
R_sos --> M_sos
R_rescue --> M_rescue
R_volunteer --> M_volunteer
R_sos --> S_sev
R_sos --> S_pri
R_rescue --> S_rt
R_sos --> S_sms
R_sos --> A_ws
R_rescue --> A_ws
R_volunteer --> A_ws
M_sos --> P_db
M_rescue --> P_db
M_volunteer --> P_db
P_db --> P_cfg
```

**Diagram sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)

**Section sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

## Core Components
- FastAPI application and lifecycle: Initializes CORS, registers routers, mounts static SPAs, and manages startup/shutdown via lifespan
- Database and sessions: Asynchronous SQLAlchemy engine and session factory with dependency-injected session provider
- Models: SOSSignal, Volunteer, and RescueMission define domain entities and relationships
- Routers: SOS submission and tracking, rescue claiming and status updates, volunteer registration and location updates, and WebSocket broadcasting
- Services: Severity classification, priority scoring, routing, SMS, and optional clustering for analytics

Key integration points:
- Dependency injection: Routers depend on get_db for AsyncSession
- Event-driven updates: Routers broadcast to WebSocket manager for real-time dashboards and victim tracking
- External integrations: OSRM for routing, MyMemory for translation, Twilio for SMS

**Section sources**
- [backend/main.py:46-74](file://backend/main.py#L46-L74)
- [backend/database.py:25-31](file://backend/database.py#L25-L31)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)

## Architecture Overview
The system follows a layered architecture:
- Presentation: FastAPI routers expose REST endpoints and WebSocket endpoints
- Application: Routers orchestrate service calls, persist state, and publish events
- Persistence: SQLAlchemy models map to relational tables; sessions are injected via dependency
- External services: Routing, translation, and SMS providers integrate via service modules

```mermaid
graph TB
Client["SPA / Mobile App / SMS Client"] --> API["FastAPI App"]
API --> CORS["CORS Middleware"]
API --> Routers["Routers (SOS/Rescue/Volunteer/WebSocket)"]
Routers --> Services["Services (Severity/Priority/Routing/SMS)"]
Routers --> DB["SQLAlchemy ORM"]
DB --> Engine["Async Engine"]
Services --> Ext1["OSRM Routing"]
Services --> Ext2["MyMemory Translation"]
Services --> Ext3["Twilio SMS"]
Routers --> WS["WebSocket Manager"]
WS --> Dashboards["Real-time Dashboards"]
```

**Diagram sources**
- [backend/main.py:85-98](file://backend/main.py#L85-L98)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/database.py:16-31](file://backend/database.py#L16-L31)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)

## Detailed Component Analysis

### SOS Submission Pipeline and Volunteer Assignment
This sequence shows how an SOS submission triggers severity classification, priority scoring, database persistence, SMS confirmation, background translation, and real-time broadcasting to dashboards and victim tracking channels.

```mermaid
sequenceDiagram
participant Victim as "Victim App / SMS"
participant API as "SOS Router"
participant Severity as "SeverityAI Service"
participant Priority as "PriorityEngine Service"
participant DB as "SQLAlchemy Session"
participant SMS as "SMS Service"
participant WS as "WebSocket Manager"
Victim->>API : "POST /api/sos/"
API->>Severity : "classify(message)"
Severity-->>API : "score, label, confidence"
API->>DB : "create SOSSignal"
DB-->>API : "persisted SOS"
API->>Priority : "calculate(sos_lat, sos_lon, severity, volunteers)"
Priority-->>API : "priority_score"
API->>DB : "update priority_score"
API->>WS : "broadcast {type : new_sos, data : sos}"
alt "phone provided"
API->>SMS : "send_sos_confirmation(phone, lat, lon, sos_id)"
end
opt "voice transcript present but no English translation"
API->>API : "background task schedule"
API-->>API : "translate_sos_background(sos_id)"
end
API-->>Victim : "SOS JSON"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/sms_service.py:96-104](file://backend/services/sms_service.py#L96-L104)
- [backend/routers/websocket_router.py:34-44](file://backend/routers/websocket_router.py#L34-L44)

**Section sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/sms_service.py:96-104](file://backend/services/sms_service.py#L96-L104)
- [backend/routers/websocket_router.py:34-44](file://backend/routers/websocket_router.py#L34-L44)

### Real-time Updates and Observer Pattern via WebSockets
The WebSocket manager acts as a central broadcaster. Routers publish events (new SOS, SOS claimed, mission updates, volunteer moved/joined) to all connected dashboards. Victim-specific channels allow targeted updates for tracking.

```mermaid
sequenceDiagram
participant Router as "Any Router"
participant WS as "ConnectionManager"
participant Clients as "Dashboard Clients"
Router->>WS : "broadcast({type, data})"
WS->>Clients : "send_json(message) to all"
WS-->>Clients : "remove dead connections"
Note over WS,Clients : "Optional SOS-specific subscriptions"
```

**Diagram sources**
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/routers/sos.py:131-136](file://backend/routers/sos.py#L131-L136)
- [backend/routers/rescue.py:93-122](file://backend/routers/rescue.py#L93-L122)
- [backend/routers/volunteer.py:55](file://backend/routers/volunteer.py#L55)

**Section sources**
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/routers/sos.py:131-136](file://backend/routers/sos.py#L131-L136)
- [backend/routers/rescue.py:93-122](file://backend/routers/rescue.py#L93-L122)
- [backend/routers/volunteer.py:55](file://backend/routers/volunteer.py#L55)

### Rescue Claiming and Live Tracking
This flow covers volunteer claiming an SOS, calculating route, updating mission and SOS state, and broadcasting updates for both dashboards and victim tracking.

```mermaid
sequenceDiagram
participant Dashboard as "Volunteer Dashboard"
participant Rescue as "Rescue Router"
participant RT as "Routing Service"
participant DB as "SQLAlchemy Session"
participant WS as "WebSocket Manager"
Dashboard->>Rescue : "POST /api/rescue/claim/{sos_id}"
Rescue->>DB : "load SOS, Volunteer"
Rescue->>RT : "calculate_route(volunteer.lat, volunteer.lon, sos.lat, sos.lon)"
RT-->>Rescue : "RouteResult"
Rescue->>DB : "mark SOS claimed, update route fields"
Rescue->>DB : "create RescueMission"
Rescue->>WS : "broadcast {type : sos_claimed, ...}"
Rescue->>WS : "broadcast {type : victim_update, sos_id, ...}"
Rescue-->>Dashboard : "mission details"
```

**Diagram sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/routers/websocket_router.py:66-80](file://backend/routers/websocket_router.py#L66-L80)

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/routers/websocket_router.py:66-80](file://backend/routers/websocket_router.py#L66-L80)

### Data Model Relationships
The SOS, Volunteer, and RescueMission entities define the core domain relationships. SOS belongs to a Volunteer (optional) and has many RescueMissions; RescueMission belongs to SOS and Volunteer.

```mermaid
classDiagram
class SOSSignal {
+int id
+float latitude
+float longitude
+string message
+int severity
+string severity_label
+string status
+string language
+string phone
+float priority_score
+boolean is_crowd_reported
+boolean is_auto_triggered
+string route_polyline
+int eta_seconds
+int distance_meters
+datetime created_at
+datetime updated_at
}
class Volunteer {
+int id
+string name
+float latitude
+float longitude
+string phone
+string specialty
+boolean is_active
+boolean is_on_mission
+float heading
+float speed
+datetime registered_at
+datetime last_seen
}
class RescueMission {
+int id
+int sos_id
+int volunteer_id
+string status
+string notes
+datetime claimed_at
+datetime completed_at
+string route_polyline
+int eta_seconds
+int distance_meters
}
SOSSignal "1" <-- "0..*" RescueMission : "belongs to"
Volunteer "1" <-- "0..*" RescueMission : "belongs to"
Volunteer "1" <-- "0..*" SOSSignal : "claimed by"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)

### Frontend SPA Integration and Static File Serving
The FastAPI app mounts multiple frontend directories under distinct paths, enabling separate SPAs for mobile, dashboards, victim apps, and trackers. The root endpoint redirects to the primary dashboard SPA when available.

```mermaid
flowchart TD
Start(["App Startup"]) --> Mounts["Mount Static Directories"]
Mounts --> Mobile["/mobile -> frontend/mobile"]
Mounts --> Dashboard["/dashboard -> frontend/dashboard"]
Mounts --> VictimTracker["/victim-tracker -> frontend/victim-tracker"]
Mounts --> Mission["/mission -> frontend/volunteer-dashboard"]
Mounts --> Victim["/victim -> frontend/victim-app"]
Mounts --> RootRedirect["GET / -> redirect to SPA"]
RootRedirect --> End(["Ready"])
```

**Diagram sources**
- [backend/main.py:100-123](file://backend/main.py#L100-L123)

**Section sources**
- [backend/main.py:100-123](file://backend/main.py#L100-L123)

### Dependency Injection and Service Layer Architecture
- Database sessions: get_db dependency yields AsyncSession scoped per request
- Service composition: Routers call service modules for business logic, keeping presentation and persistence decoupled
- External integrations: Services encapsulate OSRM, translation, and SMS calls behind simple interfaces

```mermaid
graph LR
Router["Routers"] --> |Depends on| DB["get_db()"]
Router --> |Calls| Services["Services"]
Services --> |Uses| Config["config.py"]
Services --> |External| Ext["OSRM / Twilio / Translation APIs"]
```

**Diagram sources**
- [backend/database.py:25-31](file://backend/database.py#L25-L31)
- [backend/routers/sos.py:17-22](file://backend/routers/sos.py#L17-L22)
- [backend/routers/rescue.py:15-20](file://backend/routers/rescue.py#L15-L20)
- [backend/routers/volunteer.py:13-15](file://backend/routers/volunteer.py#L13-L15)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)

**Section sources**
- [backend/database.py:25-31](file://backend/database.py#L25-L31)
- [backend/routers/sos.py:17-22](file://backend/routers/sos.py#L17-L22)
- [backend/routers/rescue.py:15-20](file://backend/routers/rescue.py#L15-L20)
- [backend/routers/volunteer.py:13-15](file://backend/routers/volunteer.py#L13-L15)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)

## Dependency Analysis
- Routers depend on database sessions via get_db and on service modules for business logic
- Models depend on Base and SQLAlchemy ORM constructs
- WebSocket manager is a singleton dependency shared across routers
- Services depend on configuration values for external endpoints and credentials
- Demo seeding depends on models and services to populate initial data

```mermaid
graph TB
R_sos["routers/sos.py"] --> S_sev["services/severity_ai.py"]
R_sos --> S_pri["services/priority_engine.py"]
R_sos --> S_sms["services/sms_service.py"]
R_rescue["routers/rescue.py"] --> S_rt["services/routing_service.py"]
R_volunteer["routers/volunteer.py"] --> WS["routers/websocket_router.py"]
R_sos --> WS
R_rescue --> WS
R_sos --> DB["database.py"]
R_rescue --> DB
R_volunteer --> DB
DB --> CFG["config.py"]
Seed["seed.py"] --> DB
Seed --> S_sev
Seed --> S_pri
```

**Diagram sources**
- [backend/routers/sos.py:17-22](file://backend/routers/sos.py#L17-L22)
- [backend/routers/rescue.py:15-20](file://backend/routers/rescue.py#L15-L20)
- [backend/routers/volunteer.py:13-15](file://backend/routers/volunteer.py#L13-L15)
- [backend/routers/websocket_router.py:86-87](file://backend/routers/websocket_router.py#L86-L87)
- [backend/database.py:16-31](file://backend/database.py#L16-L31)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/seed.py:10-14](file://backend/seed.py#L10-L14)

**Section sources**
- [backend/routers/sos.py:17-22](file://backend/routers/sos.py#L17-L22)
- [backend/routers/rescue.py:15-20](file://backend/routers/rescue.py#L15-L20)
- [backend/routers/volunteer.py:13-15](file://backend/routers/volunteer.py#L13-L15)
- [backend/routers/websocket_router.py:86-87](file://backend/routers/websocket_router.py#L86-L87)
- [backend/database.py:16-31](file://backend/database.py#L16-L31)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/seed.py:10-14](file://backend/seed.py#L10-L14)

## Performance Considerations
- Asynchronous I/O: SQLAlchemy async engine and httpx-based external calls minimize blocking
- Background tasks: Translation and SMS confirmations run off the request path
- Caching and routing: Reuse route results where possible; avoid recalculating routes unnecessarily
- Connection management: WebSocket manager removes dead connections automatically
- Database migrations: Safe column additions prevent downtime during upgrades

## Troubleshooting Guide
Common issues and diagnostics:
- Database connectivity: Verify DATABASE_URL and engine configuration; ensure migrations are applied
- External service failures: Check OSRM availability and routing profile; verify Twilio credentials; monitor translation provider responses
- WebSocket disconnections: Inspect connection cleanup and subscription handling
- SMS delivery: Confirm Twilio credentials and phone number formatting; review TwiML responses
- Demo data: Validate DEMO_MODE and seed script execution

Operational endpoints:
- Health check: GET /health
- Root redirect: GET /
- API docs: /api/docs and /api/redoc

**Section sources**
- [backend/main.py:126-128](file://backend/main.py#L126-L128)
- [backend/main.py:113-123](file://backend/main.py#L113-L123)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/services/routing_service.py:56-94](file://backend/services/routing_service.py#L56-L94)
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)

## Conclusion
ResQnet’s architecture cleanly separates concerns across presentation, application, persistence, and external services. The SOS submission pipeline demonstrates robust integration of severity classification, priority scoring, database persistence, SMS confirmations, background processing, and real-time broadcasting. The WebSocket manager enables an event-driven architecture that powers live dashboards and victim tracking. Dependency injection and modular services ensure maintainability and testability, while static file mounting simplifies frontend deployment and routing.