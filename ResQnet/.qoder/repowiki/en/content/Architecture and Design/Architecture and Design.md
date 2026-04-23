# Architecture and Design

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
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
ResQnet is an AI-powered, geospatial rescue coordination platform designed to operate effectively during emergencies, including periods with limited or no internet connectivity. It combines a FastAPI backend with multiple frontend applications to support victim reporting, volunteer coordination, and real-time situational awareness. The system emphasizes offline-first capabilities, real-time WebSocket updates, multilingual support, and geospatial analytics for clustering and risk zone prediction.

## Project Structure
The repository is organized into a backend and a frontend directory. The backend is a FastAPI application that exposes REST endpoints and WebSocket channels, integrates AI services for severity classification and priority scoring, and manages persistence with an asynchronous SQLAlchemy engine. The frontend includes multiple single-page applications (PWA-based for victim apps and dashboards) served statically by the backend.

```mermaid
graph TB
subgraph "Backend"
A_main["backend/main.py"]
A_config["backend/config.py"]
A_db["backend/database.py"]
A_ws["backend/routers/websocket_router.py"]
A_sos["backend/routers/sos.py"]
A_vol["backend/routers/volunteer.py"]
A_rescue["backend/routers/rescue.py"]
A_analytics["backend/routers/analytics.py"]
A_models["backend/models/*"]
A_services["backend/services/*"]
end
subgraph "Frontend"
F_victim_app["frontend/victim-app/*"]
F_victim_dashboard["frontend/victim-dashboard/*"]
F_volunteer_dashboard["frontend/volunteer-dashboard/*"]
F_mobile["frontend/mobile/*"]
F_dashboard["frontend/dashboard/*"]
F_landing["frontend/landing/index.html"]
end
subgraph "Infrastructure"
I_db["PostgreSQL + PostGIS"]
I_osrm["OSRM Routing Service"]
I_twilio["Twilio SMS Gateway"]
end
A_main --> A_sos
A_main --> A_vol
A_main --> A_rescue
A_main --> A_analytics
A_main --> A_ws
A_sos --> A_models
A_vol --> A_models
A_rescue --> A_models
A_analytics --> A_models
A_sos --> A_services
A_rescue --> A_services
A_analytics --> A_services
A_config --> I_db
A_config --> I_osrm
A_config --> I_twilio
A_main --> F_victim_app
A_main --> F_victim_dashboard
A_main --> F_volunteer_dashboard
A_main --> F_mobile
A_main --> F_dashboard
A_main --> F_landing
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [backend/routers/rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [backend/routers/analytics.py:1-170](file://backend/routers/analytics.py#L1-L170)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)
- [backend/main.py:76-124](file://backend/main.py#L76-L124)

## Core Components
- FastAPI Application: Central entrypoint managing lifecycle, CORS, static mounts for frontend apps, and inclusion of routers for SOS, volunteer, rescue, analytics, and WebSocket.
- Database Layer: Asynchronous SQLAlchemy engine configured via environment variables; supports SQLite for development and PostgreSQL for production; schema migrations handled safely.
- Routers and Services: Modularized endpoints for SOS submission and management, volunteer registration and location updates, rescue mission handling, analytics, and real-time broadcasting. AI services include severity classification, priority scoring, clustering, risk zone prediction, routing, and SMS integration.
- Models: ORM entities for SOS signals, volunteers, and rescue missions with fields supporting voice transcripts, route tracking, and status management.
- Infrastructure: PostgreSQL with PostGIS for spatial data, optional OSRM for routing, and Twilio for SMS fallback.

**Section sources**
- [backend/main.py:76-124](file://backend/main.py#L76-L124)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/database.py:11-44](file://backend/database.py#L11-L44)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [backend/models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

## Architecture Overview
ResQnet follows a microservices-style backend composed of cohesive routers and services, with a unified FastAPI application. The system boundary separates:
- Internal: Backend API, WebSocket hub, AI services, and database.
- External: Victim and volunteer frontend apps, OSRM routing, Twilio SMS, and PostGIS spatial database.

```mermaid
graph TB
subgraph "External Integrations"
Ext_SMS["Twilio SMS"]
Ext_OSRM["OSRM Routing"]
Ext_DB["PostGIS Database"]
end
subgraph "Backend"
API["FastAPI App"]
WS["WebSocket Hub"]
Svc_Severity["Severity AI"]
Svc_Priority["Priority Engine"]
Svc_Cluster["Clustering"]
Svc_Route["Routing Service"]
Svc_SMS["SMS Service"]
R_SOS["SOS Router"]
R_Vol["Volunteer Router"]
R_Rescue["Rescue Router"]
R_Ana["Analytics Router"]
M_SOS["SOSSignal Model"]
M_Vol["Volunteer Model"]
M_Rescue["RescueMission Model"]
end
subgraph "Frontends"
FE_Victim["Victim App"]
FE_VolDash["Volunteer Dashboard"]
FE_VictimDash["Victim Dashboard"]
FE_Mobile["Mobile App"]
FE_Dash["Dashboard"]
end
FE_Victim --> API
FE_VolDash --> API
FE_VictimDash --> API
FE_Mobile --> API
FE_Dash --> API
API --> R_SOS
API --> R_Vol
API --> R_Rescue
API --> R_Ana
API --> WS
R_SOS --> M_SOS
R_Vol --> M_Vol
R_Rescue --> M_Rescue
R_Ana --> M_SOS
R_Ana --> M_Vol
R_Ana --> M_Rescue
R_SOS --> Svc_Severity
R_SOS --> Svc_Priority
R_SOS --> Svc_SMS
R_SOS --> Svc_Route
R_Rescue --> Svc_Route
R_Ana --> Svc_Cluster
R_Ana --> Svc_Route
API --> Ext_DB
API --> Ext_OSRM
API --> Ext_SMS
```

**Diagram sources**
- [backend/main.py:93-98](file://backend/main.py#L93-L98)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/routers/sos.py:21-22](file://backend/routers/sos.py#L21-L22)
- [backend/routers/rescue.py:19-20](file://backend/routers/rescue.py#L19-L20)
- [backend/routers/analytics.py:14](file://backend/routers/analytics.py#L14)
- [backend/models/sos.py:40-41](file://backend/models/sos.py#L40-L41)
- [backend/models/volunteer.py:27-28](file://backend/models/volunteer.py#L27-L28)
- [backend/models/rescue.py:24-25](file://backend/models/rescue.py#L24-L25)
- [backend/services/routing_service.py:12](file://backend/services/routing_service.py#L12)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)

## Detailed Component Analysis

### SOS Workflow: Submission, Severity Classification, Priority Scoring, and Real-Time Broadcasting
This sequence illustrates the SOS submission flow from the victim app to backend services and real-time dashboards.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant API as "SOS Router"
participant Severity as "Severity AI"
participant Priority as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant SMS as "SMS Service"
Victim->>API : "POST /api/sos/"
API->>Severity : "classify(message)"
Severity-->>API : "score, label"
API->>DB : "create SOSSignal"
API->>Priority : "calculate(priority inputs)"
Priority-->>API : "priority_score"
API->>WS : "broadcast new_sos"
alt "Phone provided"
API->>SMS : "send confirmation"
SMS-->>Victim : "confirmation"
end
API-->>Victim : "SOS created"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/websocket_router.py:132-135](file://backend/routers/websocket_router.py#L132-L135)
- [backend/routers/sos.py:137-140](file://backend/routers/sos.py#L137-L140)

**Section sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)

### Volunteer Registration and GPS Tracking with Real-Time Updates
Volunteer registration and periodic location updates trigger real-time broadcasts to dashboards.

```mermaid
sequenceDiagram
participant VolApp as "Volunteer Dashboard"
participant API as "Volunteer Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
VolApp->>API : "POST /api/volunteer/register"
API->>DB : "create Volunteer"
API->>WS : "broadcast volunteer_joined"
VolApp->>API : "PATCH /api/volunteer/{id}/location"
API->>DB : "update position"
API->>WS : "broadcast volunteer_moved"
API-->>VolApp : "updated"
```

**Diagram sources**
- [backend/routers/volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [backend/routers/volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)

**Section sources**
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)

### Rescue Claim and Live Tracking with Route Calculation
This flow covers volunteer claiming an SOS, creating a mission, calculating routes, and broadcasting updates for victim tracking.

```mermaid
sequenceDiagram
participant VolApp as "Volunteer Dashboard"
participant API as "Rescue Router"
participant DB as "Database"
participant Route as "Routing Service"
participant WS as "WebSocket Hub"
VolApp->>API : "POST /api/rescue/claim/{sos_id}"
API->>DB : "fetch SOS/Volunteer"
API->>Route : "calculate_route(vols, sos)"
Route-->>API : "route data"
API->>DB : "mark SOS claimed, create RescueMission"
API->>WS : "broadcast sos_claimed"
API->>WS : "broadcast victim_update"
API-->>VolApp : "mission created"
```

**Diagram sources**
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

**Section sources**
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)

### Real-Time WebSocket Communication
The WebSocket hub maintains active connections, supports subscription to specific SOS updates for victims, and broadcasts system-wide dashboard counts.

```mermaid
sequenceDiagram
participant Client as "Dashboard/Victim Client"
participant WS as "WebSocket Router"
participant Hub as "ConnectionManager"
Client->>WS : "connect /ws"
WS->>Hub : "connect(websocket)"
Hub-->>Client : "welcome + dashboard_count"
Client->>WS : "subscribe_sos {sos_id}"
WS->>Hub : "subscribe_to_sos"
Client->>WS : "ping"
WS-->>Client : "pong"
Client-->>WS : "disconnect"
WS->>Hub : "disconnect(websocket)"
Hub-->>AllClients : "broadcast dashboard_count"
```

**Diagram sources**
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)

### Geospatial Processing: Clustering and Risk Zones
Analytics endpoints compute spatial clusters and risk zones to inform resource allocation and situational awareness.

```mermaid
flowchart TD
Start(["Request Analytics"]) --> Fetch["Fetch SOS records"]
Fetch --> Cluster["Cluster SOS signals<br/>DBSCAN-based"]
Cluster --> Heatmap["Build heatmap points"]
Heatmap --> Risk["Grid density analysis<br/>Risk zone polygons"]
Risk --> Response["Return clusters + zones"]
Response --> End(["Done"])
```

**Diagram sources**
- [backend/routers/analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [backend/services/clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

**Section sources**
- [backend/routers/analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

### Data Models and Relationships
The entity-relationship model connects SOS signals, volunteers, and rescue missions, enabling priority scoring, route tracking, and mission lifecycle management.

```mermaid
classDiagram
class SOSSignal {
+int id
+float latitude
+float longitude
+int severity
+string severity_label
+string status
+float priority_score
+string language
+string phone
+int? volunteer_id
+string? route_polyline
+int? eta_seconds
+int? distance_meters
+datetime created_at
+datetime updated_at
+to_dict()
+to_dict_slim()
}
class Volunteer {
+int id
+string name
+float? latitude
+float? longitude
+string? phone
+string specialty
+bool is_active
+bool is_on_mission
+float? heading
+float? speed
+datetime registered_at
+datetime last_seen
+to_dict()
}
class RescueMission {
+int id
+int sos_id
+int volunteer_id
+string status
+string notes
+datetime claimed_at
+datetime completed_at
+string? route_polyline
+int? eta_seconds
+int? distance_meters
+to_dict()
}
Volunteer "1" <-- "many" RescueMission : "claims"
SOSSignal "1" <-- "many" RescueMission : "has"
Volunteer "1" <-- "many" SOSSignal : "claimed"
```

**Diagram sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

**Section sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

### Conceptual Overview
The system’s offline-first strategy ensures resilience by queuing submissions locally and syncing when connectivity returns. SMS acts as a fallback channel for SOS reporting. Real-time dashboards receive live updates via WebSocket, while geospatial analytics provide heatmaps and risk zones for informed decision-making.

```mermaid
graph TB
Offline["Offline Queue (Service Worker)"] --> LocalSync["Background Sync"]
LocalSync --> API["FastAPI Backend"]
API --> DB["PostGIS Database"]
API --> WS["WebSocket Hub"]
API --> OSRM["OSRM Routing"]
API --> Twilio["Twilio SMS"]
WS --> Dashboards["Volunteer & Victim Dashboards"]
Analytics["Analytics Service"] --> Dashboards
Dashboards --> Users["Emergency Responders & Victims"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis
The backend exhibits clear modularization:
- Routers depend on models and services.
- Services encapsulate domain logic (routing, clustering, SMS).
- Database configuration is centralized and environment-driven.
- WebSocket hub is decoupled from business logic via a shared manager.

```mermaid
graph LR
Config["Config"] --> DB["Database"]
Config --> OSRM["OSRM"]
Config --> Twilio["Twilio"]
Main["Main App"] --> Routers["Routers"]
Routers --> Models["Models"]
Routers --> Services["Services"]
Services --> DB
Services --> OSRM
Services --> Twilio
Main --> WS["WebSocket Router"]
```

**Diagram sources**
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/database.py:11-22](file://backend/database.py#L11-L22)
- [backend/main.py:93-98](file://backend/main.py#L93-L98)
- [backend/routers/websocket_router.py:86-87](file://backend/routers/websocket_router.py#L86-L87)

**Section sources**
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/database.py:11-22](file://backend/database.py#L11-L22)
- [backend/main.py:93-98](file://backend/main.py#L93-L98)

## Performance Considerations
- Asynchronous I/O: The use of an async SQLAlchemy engine and FastAPI minimizes blocking during I/O-bound operations such as routing and SMS.
- Caching and Batch Operations: Consider caching frequently accessed analytics results and batching background tasks for translation to reduce overhead.
- Database Scaling: For high-load emergency scenarios, scale PostgreSQL vertically and horizontally, enable read replicas, and optimize queries with appropriate indexes on SOS and volunteer tables.
- WebSocket Scalability: For many concurrent dashboards, deploy behind a reverse proxy and consider horizontal scaling with sticky sessions or a pub/sub bridge.
- Routing Latency: Tune OSRM timeouts and consider pre-warming route caches for high-density areas.
- Offline Queue Efficiency: Ensure the victim app’s service worker efficiently batches and deduplicates submissions to minimize network bursts upon reconnect.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Health Checks: Use the health endpoint to verify backend availability.
- Database Initialization: Confirm database readiness and schema creation on startup.
- Environment Variables: Verify database URL, OSRM base URL, and Twilio credentials.
- WebSocket Connectivity: Validate client subscriptions and handle disconnects gracefully.
- Duplicate Claims: Ensure database-level constraints prevent simultaneous claims.

**Section sources**
- [backend/main.py:126-128](file://backend/main.py#L126-L128)
- [backend/database.py:33-44](file://backend/database.py#L33-L44)
- [backend/config.py:6-16](file://backend/config.py#L6-L16)
- [backend/routers/websocket_router.py:130-135](file://backend/routers/websocket_router.py#L130-L135)
- [backend/routers/rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)

## Conclusion
ResQnet’s architecture blends a modular FastAPI backend with robust offline-first capabilities, real-time WebSocket updates, and geospatial analytics. Its design supports scalable emergency response operations through clear component boundaries, asynchronous processing, and resilient integrations with OSRM and Twilio. The system is production-ready with Docker Compose and can be extended for mesh networking and advanced AI features.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### System Context Diagram
This diagram shows the relationships between victim apps, volunteer dashboards, backend services, and external integrations.

```mermaid
graph TB
subgraph "Users"
U1["Victims"]
U2["Volunteers"]
end
subgraph "Frontends"
F1["Victim App"]
F2["Volunteer Dashboard"]
F3["Victim Dashboard"]
F4["Mobile App"]
F5["Dashboard"]
end
subgraph "Backend"
B1["FastAPI App"]
B2["WebSocket Hub"]
B3["Analytics"]
B4["Routing Service"]
B5["Clustering"]
B6["SMS Service"]
end
subgraph "External"
E1["PostGIS"]
E2["OSRM"]
E3["Twilio"]
end
U1 --> F1
U2 --> F2
U1 --> F3
U1 --> F4
U2 --> F5
F1 --> B1
F2 --> B1
F3 --> B1
F4 --> B1
F5 --> B1
B1 --> B2
B1 --> B3
B1 --> B4
B1 --> B5
B1 --> B6
B3 --> E1
B4 --> E2
B6 --> E3
```

[No sources needed since this diagram shows conceptual relationships, not specific code structure]

### Technology Stack
- Backend: FastAPI, SQLAlchemy (async), Python
- Database: PostgreSQL with PostGIS (via asyncpg)
- Routing: OSRM integration
- Real-time: WebSocket with a central hub
- SMS: Twilio integration
- Frontend: Multiple SPA/PWA apps served by the backend

**Section sources**
- [README.md:171-187](file://README.md#L171-L187)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [backend/services/routing_service.py:12](file://backend/services/routing_service.py#L12)
- [backend/main.py:100-111](file://backend/main.py#L100-L111)