# Technology Stack

<cite>
**Referenced Files in This Document**
- [backend/main.py](file://backend/main.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/Dockerfile](file://backend/Dockerfile)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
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
This document presents the complete technology stack powering ResQnet, covering backend, frontend, AI/ML, and deployment components. It explains the backend built on FastAPI with asynchronous SQLAlchemy, PostgreSQL with PostGIS support, and async programming patterns. The frontend leverages Progressive Web App (PWA) architecture with service workers, caching strategies, and mapping integrations. AI/ML components include keyword-based NLP severity classification, priority scoring, and clustering services. Deployment is containerized using Docker Compose with a PostGIS-enabled database and production-ready configuration.

## Project Structure
The repository is organized into a backend and a frontend directory. The backend exposes APIs, manages data models, orchestrates services, and integrates with external systems. The frontend includes multiple web apps and dashboards, each packaged as a PWA with service workers for offline resilience.

```mermaid
graph TB
subgraph "Backend"
A_main["backend/main.py"]
A_cfg["backend/config.py"]
A_db["backend/database.py"]
A_req["backend/requirements.txt"]
A_dkr["backend/Dockerfile"]
A_models["backend/models/*"]
A_routers["backend/routers/*"]
A_services["backend/services/*"]
end
subgraph "Frontend"
F_mobile_sw["frontend/mobile/sw.js"]
F_victim_sw["frontend/victim-app/sw.js"]
F_mobile_manifest["frontend/mobile/manifest.json"]
F_victim_manifest["frontend/victim-app/manifest.json"]
end
subgraph "Deployment"
D_compose["docker-compose.yml"]
end
A_main --> A_routers
A_main --> A_models
A_main --> A_services
A_main --> A_db
A_main --> A_cfg
A_routers --> A_services
A_models --> A_db
A_services --> A_cfg
D_compose --> A_dkr
D_compose --> A_req
F_mobile_sw --> A_main
F_victim_sw --> A_main
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)

**Section sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

## Core Components
- Backend framework: FastAPI with lifespan management, CORS middleware, static file mounting for multiple frontend apps, and WebSocket integration.
- Data persistence: Asynchronous SQLAlchemy engine configured for SQLite or PostgreSQL via environment variable; automatic schema creation and safe migrations.
- Services: Severity classification (NLP), priority scoring, clustering, routing via OSRM, SMS via Twilio, and routing utilities.
- Frontend: PWA manifests and service workers enabling offline-first behavior and background sync for SOS submissions.
- Deployment: Dockerfile and docker-compose for containerized backend and PostGIS-enabled database.

**Section sources**
- [backend/main.py:76-128](file://backend/main.py#L76-L128)
- [backend/database.py:11-35](file://backend/database.py#L11-L35)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [docker-compose.yml:22-42](file://docker-compose.yml#L22-L42)

## Architecture Overview
The backend is an asynchronous FastAPI application exposing REST endpoints and WebSocket channels. Data models define SOS signals, rescue missions, and volunteers. Services encapsulate domain logic: severity classification, priority scoring, clustering, routing, and SMS. The frontend apps are mounted under static routes and communicate with the backend via HTTP and WebSocket. The deployment stack runs the backend and a PostGIS-enabled database in separate containers.

```mermaid
graph TB
Client_Victim["Victim App<br/>PWA + Service Worker"]
Client_Mobile["Mobile App<br/>PWA + Service Worker"]
Client_Dashboard["Volunteer Dashboard<br/>Static SPA"]
Client_Tracker["Victim Tracker<br/>Static SPA"]
API["FastAPI Backend<br/>REST + WebSocket"]
DB["PostgreSQL + PostGIS<br/>Async SQLAlchemy"]
OSRM["OSRM Routing Service"]
Twilio["Twilio SMS"]
Client_Victim --> |HTTP/WebSocket| API
Client_Mobile --> |HTTP/WebSocket| API
Client_Dashboard --> |HTTP/WebSocket| API
Client_Tracker --> |HTTP/WebSocket| API
API --> |SQLAlchemy| DB
API --> |HTTPX| OSRM
API --> |SMS| Twilio
```

**Diagram sources**
- [backend/main.py:100-123](file://backend/main.py#L100-L123)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [docker-compose.yml:4-21](file://docker-compose.yml#L4-L21)

## Detailed Component Analysis

### Backend: FastAPI Application
- Lifespan initialization sets up the database and seeds demo data when enabled.
- CORS middleware allows cross-origin requests.
- Static file mounts serve multiple frontend apps under distinct paths.
- Health check and root endpoints provide operational status.

```mermaid
sequenceDiagram
participant Client as "Client"
participant API as "FastAPI App"
participant DB as "Async SQLAlchemy"
participant Seed as "Seed Demo Data"
Client->>API : GET /
API-->>Client : Redirect to dashboard/ or status
Client->>API : GET /health
API-->>Client : {"status" : "ok"}
API->>DB : init_db()
DB-->>API : Ready
API->>Seed : seed_demo_data() (when DEMO_MODE)
Seed-->>API : Seeded
```

**Diagram sources**
- [backend/main.py:46-73](file://backend/main.py#L46-L73)
- [backend/database.py:33-35](file://backend/database.py#L33-L35)

**Section sources**
- [backend/main.py:76-128](file://backend/main.py#L76-L128)

### Data Layer: SQLAlchemy Models and Async Engine
- Base declarative class and async engine configured based on DATABASE_URL.
- Safe migration helper adds new columns without data loss.
- Models define SOS signals, rescue missions, and relationships.

```mermaid
classDiagram
class Base {
<<DeclarativeBase>>
}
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
+string voice_note_b64
+string voice_transcript
+string voice_transcript_en
+int volunteer_id
+string route_polyline
+int eta_seconds
+int distance_meters
+datetime created_at
+datetime updated_at
+to_dict()
+to_dict_slim()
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
+to_dict()
}
SOSSignal --> RescueMission : "back_populates"
```

**Diagram sources**
- [backend/database.py:7-22](file://backend/database.py#L7-L22)
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

**Section sources**
- [backend/database.py:11-57](file://backend/database.py#L11-L57)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)

### SOS Workflow: Submission, Translation, Priority, and Routing
- Endpoint accepts SOS submissions, classifies severity, computes priority, broadcasts updates, optionally sends SMS confirmation, and triggers background translation.
- Routing service calculates ETA and route polyline for victim tracking and navigation.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant SOS as "SOS Router"
participant Severity as "Severity AI"
participant Priority as "Priority Engine"
participant WS as "WebSocket Manager"
participant SMS as "SMS Service"
participant DB as "Async SQLAlchemy"
participant Route as "Routing Service"
Victim->>SOS : POST /api/sos
SOS->>Severity : classify(message)
Severity-->>SOS : severity_result
SOS->>DB : create SOSSignal
SOS->>Priority : calculate(priority inputs)
Priority-->>SOS : priority_score
SOS->>WS : broadcast new_sos
alt phone provided
SOS->>SMS : send confirmation
end
SOS->>DB : update priority_score
SOS-->>Victim : sos.to_dict()
Victim->>SOS : GET /api/sos/{id}/tracking
SOS->>Route : calculate_route(volunteer, victim)
Route-->>SOS : route_result
SOS->>DB : persist route data
SOS-->>Victim : tracking info
```

**Diagram sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

**Section sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)

### Rescue Workflow: Claim, Live Tracking, and Status Updates
- Volunteers claim SOS signals, preventing duplicates, calculating initial route, and recording a rescue mission.
- Live updates adjust ETA and route as volunteers move; status transitions update SOS and free up volunteers upon completion or abort.

```mermaid
sequenceDiagram
participant Vol as "Volunteer App"
participant Rescue as "Rescue Router"
participant DB as "Async SQLAlchemy"
participant Route as "Routing Service"
participant WS as "WebSocket Manager"
Vol->>Rescue : POST /api/rescue/claim/{sos_id}
Rescue->>DB : validate SOS/volunteer
Rescue->>Route : calculate_route(volunteer, victim)
Route-->>Rescue : route_result
Rescue->>DB : mark SOS claimed, create mission
Rescue->>WS : broadcast sos_claimed + victim_update
Rescue-->>Vol : mission details
Vol->>Rescue : POST /api/rescue/{mission_id}/update-location
Rescue->>Route : recalculate route
Route-->>Rescue : route_result
Rescue->>DB : update mission + sos route data
Rescue->>WS : broadcast victim_update
Rescue-->>Vol : updated status
```

**Diagram sources**
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

**Section sources**
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)

### AI/ML Components
- Severity AI: Keyword-based classification across multiple languages with confidence scoring and labels.
- Priority Engine: Composite scoring combining severity, time decay, proximity to nearest available volunteer, and risk zone bonuses.
- Clustering Service: DBSCAN-based spatial clustering for SOS signals with fallback when ML libraries are unavailable; risk zone aggregation.

```mermaid
flowchart TD
Start(["SOS Received"]) --> Classify["Severity AI: classify(message)"]
Classify --> Severity["Severity Score (1-5)"]
Start --> Volunteers["Fetch Active Volunteers"]
Start --> RiskZones["Load Risk Zones"]
Volunteers --> Proximity["Proximity Score (nearest volunteer)"]
RiskZones --> RiskBonus["Risk Zone Bonus"]
Severity --> Priority["Priority Engine: combine components"]
Proximity --> Priority
RiskBonus --> Priority
Priority --> Score["Final Priority Score (0-100)"]
Score --> Urgency["Urgency Label"]
Urgency --> End(["Dispatch/Display"])
```

**Diagram sources**
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

**Section sources**
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)

### Frontend: PWA Architecture and Service Workers
- Mobile app: minimal service worker precaches core assets and serves them offline.
- Victim app: advanced service worker with network-first strategy for assets, offline queue for SOS submissions, background sync to retry failed SOS posts, and broadcast messages to clients.

```mermaid
flowchart TD
A["Install Event"] --> B["Skip Waiting"]
B --> C["Activate Event"]
C --> D["Delete Old Caches"]
D --> E["Claim Clients"]
E --> F{"Request Method?"}
F --> |POST /api/sos| G["networkOrQueue()"]
F --> |/api/*| H["Always Network (503 offline)"]
F --> |GET| I["Network-First with Cache Fallback"]
G --> J{"Network OK?"}
J --> |Yes| K["Return Network Response"]
J --> |No| L["Queue in Cache + Notify Clients"]
I --> M{"Network OK?"}
M --> |Yes| N["Cache Fresh Response"]
M --> |No| O["Serve from Cache or /"]
```

**Diagram sources**
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

**Section sources**
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)

### Deployment Stack: Docker and Production Configuration
- Backend container builds Python 3.11 slim image, installs system dependencies, copies requirements, and runs Uvicorn on port 8000.
- docker-compose defines:
  - PostGIS service with health checks and persistent volume.
  - Backend service depending on healthy DB, exposing port 8000, and setting DATABASE_URL to PostgreSQL with asyncpg.
- Environment variables enable Twilio integration and demo mode.

```mermaid
graph TB
subgraph "Compose"
DB["PostGIS Container<br/>postgis/postgis:16-3.4"]
BE["Backend Container<br/>Python 3.11 + Uvicorn"]
end
DB --> |"5432:5432"| Host["Host"]
BE --> |"8000:8000"| Host
BE --> DB
BE -.-> Env["Environment Variables<br/>DATABASE_URL, DEMO_MODE, Twilio"]
```

**Diagram sources**
- [docker-compose.yml:4-42](file://docker-compose.yml#L4-L42)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)

**Section sources**
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)

## Dependency Analysis
- Backend runtime dependencies include FastAPI, Uvicorn, SQLAlchemy asyncio, asyncpg, Pydantic, scikit-learn, NumPy, SciPy, Twilio SDK, HTTPX, python-dotenv, geojson, and polyline.
- Database selection is controlled by DATABASE_URL; defaults to SQLite but configured to PostgreSQL in compose.
- Routing relies on OSRM via HTTPX; SMS relies on Twilio credentials from environment variables.
- Frontend PWAs depend on service workers and manifests for offline availability and installation.

```mermaid
graph LR
FastAPI["FastAPI"] --> SQLA["SQLAlchemy (async)"]
FastAPI --> Websockets["Websockets"]
FastAPI --> Pydantic["Pydantic"]
SQLA --> AsyncPG["asyncpg (PostgreSQL)"]
SQLA --> Aiosqlite["aiosqlite (SQLite)"]
FastAPI --> HTTPX["HTTPX"]
HTTPX --> OSRM["OSRM"]
FastAPI --> Twilio["Twilio SDK"]
FastAPI --> GeoJSON["geojson"]
FastAPI --> Polyline["polyline"]
FastAPI --> Sklearn["scikit-learn"]
Sklearn --> Numpy["NumPy"]
Sklearn --> Scipy["SciPy"]
```

**Diagram sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [backend/services/routing_service.py:9-12](file://backend/services/routing_service.py#L9-L12)

**Section sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

## Performance Considerations
- Asynchronous I/O: SQLAlchemy asyncio and HTTPX enable concurrent database and external API calls, reducing latency under load.
- Caching and offline-first: Service workers minimize network requests and enable immediate UI responsiveness.
- Route computation: OSRM calls are bounded by timeouts; route decoding and ETA formatting are lightweight.
- Database migrations: Safe column addition avoids downtime and data loss during upgrades.
- Recommendations:
  - Use connection pooling and limit concurrent OSRM calls.
  - Cache frequently accessed SOS stats and clustering results.
  - Monitor Twilio rate limits and implement exponential backoff.
  - Enable gzip/brotli compression at the reverse proxy for static assets.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Database connectivity:
  - Verify DATABASE_URL matches the running PostGIS container and credentials.
  - Confirm asyncpg is installed for PostgreSQL; aiosqlite for SQLite fallback.
- OSRM routing failures:
  - Check OSRM_BASE_URL and profile; ensure network accessibility and timeouts.
- Twilio SMS issues:
  - Validate Twilio credentials and phone number; review webhook URLs and response formats.
- Service worker offline behavior:
  - Inspect cache names and queue entries for queued SOS submissions; confirm background sync tag handling.
- WebSocket updates:
  - Ensure WebSocket router is included and broadcasting messages to connected clients.

**Section sources**
- [backend/config.py:6-16](file://backend/config.py#L6-L16)
- [backend/services/routing_service.py:56-93](file://backend/services/routing_service.py#L56-L93)
- [frontend/victim-app/sw.js:80-104](file://frontend/victim-app/sw.js#L80-L104)

## Conclusion
ResQnet’s technology stack combines a modern asynchronous backend with robust data modeling, AI/ML-driven prioritization and clustering, and resilient frontend experiences through PWAs and service workers. The deployment is containerized with a PostGIS-enabled database, ensuring scalability and production readiness. Clear separation of concerns across routers, services, and models supports maintainability and extensibility.