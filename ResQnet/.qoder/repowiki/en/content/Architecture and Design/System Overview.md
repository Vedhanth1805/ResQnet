# System Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [docker-compose.yml](file://docker-compose.yml)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)
- [frontend/volunteer-dashboard/index.html](file://frontend/volunteer-dashboard/index.html)
- [frontend/mobile/index.html](file://frontend/mobile/index.html)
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
ResQnet is a unified disaster response platform designed to coordinate SOS signals, rescue missions, and volunteer logistics during emergencies. It operates as an offline-first system that remains functional even without internet connectivity, while still enabling real-time coordination via WebSocket updates and robust analytics for prioritization and risk prediction. The platform supports multiple frontends: victim-facing apps (including Progressive Web Apps), a volunteer dashboard, and auxiliary interfaces. Backed by a FastAPI service layer, ResQnet integrates AI-driven severity classification, priority scoring, spatial clustering, and optional SMS fallback for SOS ingestion.

## Project Structure
The repository is organized into a backend and a frontend, with clear separation of concerns:
- Backend: FastAPI application with SQLAlchemy models, routers, services, and a WebSocket hub for real-time updates.
- Frontend: Multiple single-page applications (PWA and static HTML/CSS/JS) for victims, volunteers, and auxiliary interfaces.
- Infrastructure: Docker Compose for PostGIS-backed production deployment.

```mermaid
graph TB
subgraph "Backend"
A["FastAPI App<br/>backend/main.py"]
B["Config<br/>backend/config.py"]
C["Database Layer<br/>backend/database.py"]
D["Models<br/>models/*.py"]
E["Routers<br/>routers/*.py"]
F["Services<br/>services/*.py"]
end
subgraph "Frontend"
G["Victim App<br/>frontend/victim-app/*"]
H["Volunteer Dashboard<br/>frontend/volunteer-dashboard/*"]
I["Mobile Helper<br/>frontend/mobile/*"]
end
subgraph "Infrastructure"
J["PostGIS DB<br/>docker-compose.yml"]
end
A --> E
A --> F
A --> C
C --> D
A --> G
A --> H
A --> I
A -. "HTTP/WebSocket" .-> G
A -. "HTTP/WebSocket" .-> H
A -. "HTTP/WebSocket" .-> I
A -. "SQL" .-> J
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

**Section sources**
- [README.md:30-45](file://README.md#L30-L45)
- [backend/main.py:100-124](file://backend/main.py#L100-L124)
- [docker-compose.yml:22-42](file://docker-compose.yml#L22-L42)

## Core Components
- Unified backend API built with FastAPI, exposing REST endpoints for SOS, volunteers, rescue missions, analytics, and WebSocket real-time updates.
- Data models for SOS signals, volunteers, and rescue missions with geospatial and temporal attributes.
- AI/ML services for severity classification, priority scoring, spatial clustering, and risk zone prediction.
- Frontend applications:
  - Victim-facing PWA with offline-first behavior, voice SOS, multilingual UI, and tracking.
  - Volunteer dashboard for live map, heatmap overlays, priority lists, and mission controls.
  - Mobile helper interface for simplified SOS submission and tracking.
- Real-time communication via WebSocket hub broadcasting SOS events and volunteer movements.
- Production-grade persistence using PostgreSQL with PostGIS support via Docker Compose.

**Section sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)

## Architecture Overview
ResQnet’s architecture centers on a FastAPI backend that serves both REST APIs and WebSocket connections. The backend persists SOS signals, volunteers, and rescue missions in a relational database, with optional PostGIS for advanced geospatial analytics. The system exposes:
- REST endpoints for SOS submission, listing, resolution, volunteer registration and location updates, rescue mission claims and status updates, and analytics (heatmap, risk zones, priority list).
- WebSocket endpoints for real-time broadcasting of SOS events, rescue updates, and volunteer movement, with per-SOS subscription for victim tracking.

```mermaid
graph TB
subgraph "Clients"
V["Victim App<br/>PWA"]
M["Mobile Helper"]
D["Volunteer Dashboard"]
end
subgraph "Backend"
API["FastAPI REST API"]
WS["WebSocket Hub"]
DB["Database"]
S1["Severity AI"]
S2["Priority Engine"]
S3["Clustering/Risk Zones"]
end
V --> |"HTTP/SMS"| API
M --> |"HTTP"| API
D --> |"HTTP"| API
D --> |"WebSocket"| WS
V --> |"WebSocket"| WS
API --> DB
API --> S1
API --> S2
API --> S3
WS --> |"Broadcast"| D
WS --> |"Broadcast"| V
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)

## Detailed Component Analysis

### Backend API and Mount Points
- The FastAPI application registers routers for SOS, volunteers, rescue missions, analytics, and WebSocket endpoints. It also mounts multiple frontend directories under distinct paths (/mobile, /dashboard, /victim, /mission, /victim-tracker) to serve PWA and static dashboards.
- CORS middleware is enabled for broad compatibility. Health and root endpoints provide operational checks and redirections.

```mermaid
sequenceDiagram
participant Client as "Client"
participant API as "FastAPI App"
participant Router as "Routers"
participant DB as "Database"
Client->>API : "HTTP Request"
API->>Router : "Route to SOS/Volunteer/Rescue/Analytics"
Router->>DB : "Read/Write"
DB-->>Router : "Result"
Router-->>API : "Response"
API-->>Client : "HTTP Response"
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/main.py:100-111](file://backend/main.py#L100-L111)

**Section sources**
- [backend/main.py:76-83](file://backend/main.py#L76-L83)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/main.py:100-111](file://backend/main.py#L100-L111)

### Data Model Relationships
The SOS signal, volunteer, and rescue mission entities define the core domain model. SOS signals are geotagged, scored for severity and priority, and linked to volunteers and rescue missions. Volunteers carry specialty and navigation metadata and are linked to SOS and missions. Rescue missions track status and route metrics.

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
+int volunteer_id
+string route_polyline
+int eta_seconds
+int distance_meters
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
}
class RescueMission {
+int id
+int sos_id
+int volunteer_id
+string status
+string notes
+string route_polyline
+int eta_seconds
+int distance_meters
}
SOSSignal --> Volunteer : "claimed_by"
SOSSignal --> RescueMission : "generates"
Volunteer --> RescueMission : "claims"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

### Real-Time Communication (WebSocket)
The WebSocket router maintains a connection manager that:
- Accepts connections and tracks active clients.
- Broadcasts global events (e.g., new SOS, volunteer moved, dashboard count).
- Supports per-SOS subscriptions for victim tracking endpoints.
- Handles ping/pong keepalive and subscription lifecycle.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant WS as "WebSocket Hub"
participant Dash as "Volunteer Dashboard"
Victim->>WS : "Connect / Subscribe to SOS"
WS-->>Victim : "Welcome + Connection Count"
Note over Victim,WS : "Client sends 'ping' keepalive"
WS-->>Victim : "'pong'"
Dash->>WS : "Connect"
WS-->>Dash : "Welcome + Connection Count"
WS-->>Dash : "Event : new_sos / sos_claimed / sos_resolved / volunteer_moved"
WS-->>Victim : "Event : sos_claimed / volunteer_moved / sos_resolved"
```

**Diagram sources**
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

**Section sources**
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

### AI/ML Services
- Severity AI: Keyword-based classifier returning a severity score and confidence across multiple languages.
- Priority Engine: Composite scoring combining severity, time decay, proximity to available volunteers, and risk zone bonuses.
- Clustering/Risk Zones: DBSCAN-based spatial clustering for heatmap generation and risk zone prediction via grid density.

```mermaid
flowchart TD
Start(["Incoming SOS"]) --> Classify["Severity AI<br/>Keyword match + confidence"]
Classify --> Score["Priority Engine<br/>Severity + Time Decay + Proximity + Risk Zone"]
Score --> Cluster["Clustering/Risk Zones<br/>DBSCAN + Heatmap + Risk Polygons"]
Cluster --> Output(["Priority-sorted SOS list<br/>Heatmap + Risk overlays"])
```

**Diagram sources**
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)

**Section sources**
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)

### Technology Stack
- Backend: FastAPI, SQLAlchemy (async), Uvicorn ASGI server, Python.
- Database: SQLite (default) or PostgreSQL with PostGIS (via Docker Compose).
- Real-time: WebSocket hub for live updates.
- Frontend: PWA and static HTML/CSS/JS dashboards for victim and volunteer experiences.
- Optional integrations: Twilio SMS webhook for SOS ingestion.

**Section sources**
- [backend/main.py:131-136](file://backend/main.py#L131-L136)
- [docker-compose.yml:4-21](file://docker-compose.yml#L4-L21)
- [backend/config.py:6-16](file://backend/config.py#L6-L16)

## Dependency Analysis
The backend orchestrates routers, services, and models, while the WebSocket hub is decoupled but invoked by routers to emit events. The database layer abstracts engine configuration and migrations. Frontend applications depend on backend HTTP and WebSocket endpoints.

```mermaid
graph LR
Main["backend/main.py"] --> Routers["routers/*"]
Main --> Services["services/*"]
Main --> DBLayer["backend/database.py"]
DBLayer --> Models["models/*.py"]
Routers --> WS["websocket_router.py"]
WS --> Clients["Frontend Apps"]
```

**Diagram sources**
- [backend/main.py:13-19](file://backend/main.py#L13-L19)
- [backend/database.py:11-31](file://backend/database.py#L11-L31)
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)

**Section sources**
- [backend/main.py:13-19](file://backend/main.py#L13-L19)
- [backend/database.py:11-31](file://backend/database.py#L11-L31)
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)

## Performance Considerations
- Use PostgreSQL with PostGIS in production for scalable geospatial queries and clustering.
- Enable async database sessions and keep WebSocket broadcasts minimal to reduce latency.
- Cache frequently accessed analytics (heatmap, risk zones) to avoid recomputation.
- Optimize frontend assets and leverage PWA caching for offline resilience.

## Troubleshooting Guide
- Health checks: Use the health endpoint to confirm backend availability.
- Database initialization: Ensure migrations are applied on startup; the database initializer creates tables and safely adds new columns.
- WebSocket connectivity: Verify client subscriptions and ping/pong handling; the hub removes dead connections and updates dashboard counts.
- SMS fallback: Confirm Twilio credentials and webhook URL if using SMS ingestion.

**Section sources**
- [backend/main.py:126-128](file://backend/main.py#L126-L128)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/config.py:12-16](file://backend/config.py#L12-L16)

## Conclusion
ResQnet unifies emergency response through a resilient backend, AI-enhanced prioritization, and real-time coordination. Its modular design supports victim-facing PWAs, volunteer dashboards, and auxiliary tools, while the WebSocket hub ensures live updates across clients. The system’s offline-first approach, combined with optional SMS and mesh networking architecture, makes it suitable for challenging environments.