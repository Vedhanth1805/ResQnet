# Technology Stack

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/Dockerfile](file://backend/Dockerfile)
- [docker-compose.yml](file://docker-compose.yml)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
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
This document presents the complete technology stack powering ResQnet’s disaster response platform. It covers the backend built on FastAPI with asynchronous SQLAlchemy, the database layer using PostgreSQL with PostGIS, the frontend’s Progressive Web Apps (PWAs) and mapping capabilities, real-time communication via WebSocket, external service integrations (Twilio, OSRM), and production deployment using Docker and docker-compose. It also outlines development and testing considerations for logging, monitoring, and CI/CD readiness.

## Project Structure
ResQnet is organized into a backend service and a frontend directory containing multiple applications:
- Backend: FastAPI application, SQLAlchemy ORM models, routers, services, and deployment artifacts
- Frontend: Multiple web apps including victim-facing PWAs and volunteer dashboards
- Infrastructure: Dockerfile and docker-compose for containerized deployment

```mermaid
graph TB
subgraph "Backend"
M["main.py"]
CFG["config.py"]
DB["database.py"]
MOD_SOS["models/sos.py"]
MOD_RES["models/rescue.py"]
MOD_VOL["models/volunteer.py"]
WS["routers/websocket_router.py"]
SMS["services/sms_service.py"]
REQ["requirements.txt"]
DK["Dockerfile"]
end
subgraph "Frontend"
VICTIM_MAN["victim-app/manifest.json"]
MOBILE_MAN["mobile/manifest.json"]
VICTIM_SW["victim-app/sw.js"]
MOBILE_SW["mobile/sw.js"]
end
subgraph "Infrastructure"
DC["docker-compose.yml"]
end
M --> DB
M --> WS
M --> SMS
M --> CFG
DB --> MOD_SOS
DB --> MOD_RES
DB --> MOD_VOL
DK --> REQ
DC --> DK
DC --> CFG
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

## Core Components
- Backend framework: FastAPI for high-performance ASGI API with automatic OpenAPI docs and CORS support
- Database ORM: SQLAlchemy 2.x with async engine and declarative base
- Database: PostgreSQL via asyncpg; PostGIS image used in docker-compose for spatial extensibility
- Real-time: WebSocket router with broadcast and per-SOS subscription support
- SMS: Twilio integration with fallback simulation mode and multilingual parsing
- PWA frontends: Manifest-driven PWAs with service workers for offline-first behavior
- Routing: OSRM base URL configured for navigation services
- Containerization: Python slim base image, exposed port 8000, orchestrated by docker-compose

**Section sources**
- [backend/main.py:76-91](file://backend/main.py#L76-L91)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)

## Architecture Overview
The system integrates a FastAPI backend with a PostgreSQL database (PostGIS-capable), real-time WebSocket feeds, and multiple frontend applications. SMS ingestion via Twilio complements the primary API and offline queues handled by service workers.

```mermaid
graph TB
subgraph "Clients"
VICTIM["Victim PWA"]
VOLUNTEER["Volunteer Dashboard"]
end
subgraph "Backend"
API["FastAPI App"]
WS["WebSocket Hub"]
SMS["Twilio SMS Parser"]
DB["SQLAlchemy ORM"]
end
subgraph "External Services"
TWILIO["Twilio"]
OSRM["OSRM Router"]
PG["PostgreSQL + PostGIS"]
end
VICTIM --> |"HTTP/S"| API
VOLUNTEER --> |"HTTP/S"| API
API --> DB
API --> WS
API --> SMS
SMS --> |"Inbound SMS"| TWILIO
API --> OSRM
DB --> PG
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [docker-compose.yml:4-20](file://docker-compose.yml#L4-L20)

## Detailed Component Analysis

### Backend: FastAPI Application
- Application lifecycle manages database initialization and demo seeding
- CORS enabled for broad compatibility
- Static mounts for multiple frontend apps
- Health check endpoint and root redirect behavior
- Uvicorn ASGI server with optional TLS cert loading

```mermaid
sequenceDiagram
participant Client as "Client"
participant App as "FastAPI App"
participant DB as "init_db()"
participant Seed as "seed_demo_data()"
participant WS as "WebSocket Hub"
Client->>App : GET /
App->>DB : initialize database
DB-->>App : ready
App->>Seed : seed demo data (if enabled)
Seed-->>App : seeded
App-->>Client : redirect to dashboard or status
Client->>WS : Connect /ws
WS-->>Client : Welcome + dashboard count
```

**Diagram sources**
- [backend/main.py:46-73](file://backend/main.py#L46-L73)
- [backend/main.py:113-123](file://backend/main.py#L113-L123)
- [backend/routers/websocket_router.py:90-105](file://backend/routers/websocket_router.py#L90-L105)

**Section sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)

### Database Layer: SQLAlchemy ORM
- Asynchronous engine creation with environment-driven URL
- SQLite-friendly connection args and async session factory
- Dynamic schema migrations with safe column addition
- Model definitions for SOS signals, rescue missions, and volunteers

```mermaid
classDiagram
class Base {
+"Declarative base"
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
Base <|-- SOSSignal
Base <|-- RescueMission
Base <|-- Volunteer
SOSSignal --> Volunteer : "claims"
RescueMission --> SOSSignal : "references"
RescueMission --> Volunteer : "assigns"
```

**Diagram sources**
- [backend/database.py:7-57](file://backend/database.py#L7-L57)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)

**Section sources**
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)

### Real-Time Communication: WebSocket Router
- Connection manager maintains active connections and SOS-specific subscriptions
- Broadcasts and targeted messages to subscribed victims
- Ping/pong keepalive and subscription lifecycle management

```mermaid
sequenceDiagram
participant Client as "Dashboard/Victim Client"
participant Hub as "ConnectionManager"
participant WS as "WebSocket Endpoint"
Client->>WS : Connect /ws
WS->>Hub : connect()
Hub-->>Client : {"type" : "connected","data" : {"active_dashboards" : N}}
Client->>WS : {"type" : "subscribe_sos","sos_id" : X}
WS->>Hub : subscribe_to_sos(websocket, X)
loop Live Updates
Client->>WS : ping
WS->>Client : pong
Note over Hub : broadcast()/broadcast_to_sos_subscribers()
end
Client-->>WS : disconnect
WS->>Hub : disconnect()
Hub-->>All : dashboard_count decrement
```

**Diagram sources**
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)
- [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)

### SMS Integration: Twilio Service
- Parses inbound SMS into SOS records with multilingual keyword detection
- Supports GPS coordinates, city names, and fallback defaults
- Sends confirmation and volunteer alerts with TwiML responses
- Simulation mode when credentials are missing

```mermaid
flowchart TD
Start(["Inbound SMS"]) --> DetectLang["Detect language keywords"]
DetectLang --> ExtractCoords{"Coordinates present?"}
ExtractCoords --> |Yes| BuildPayload["Build SOS payload with lat/lng"]
ExtractCoords --> |No| CityLookup["Lookup city in known list"]
CityLookup --> FoundCity{"City found?"}
FoundCity --> |Yes| BuildPayload
FoundCity --> |No| DefaultCoords["Default to Chennai"]
BuildPayload --> ValidateMsg["Strip SOS keyword + sanitize"]
DefaultCoords --> ValidateMsg
ValidateMsg --> SendConfirm["Send confirmation SMS"]
SendConfirm --> AlertVolunteer["Send volunteer alert SMS"]
AlertVolunteer --> End(["Done"])
```

**Diagram sources**
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/services/sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)

**Section sources**
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/config.py:12-16](file://backend/config.py#L12-L16)

### Frontend Technologies: PWAs and Offline Operation
- Manifests define installability and standalone display modes for victim and mobile apps
- Service workers implement network-first caching for static assets and offline queuing for SOS submissions
- Background sync flushes queued SOS requests when connectivity returns

```mermaid
sequenceDiagram
participant User as "User"
participant PWA as "PWA App"
participant SW as "Service Worker"
participant API as "Backend API"
User->>PWA : Tap SOS
PWA->>SW : POST /api/sos (queued if offline)
SW->>SW : Cache request + notify UI
SW->>API : Attempt network fetch
alt Online
API-->>SW : 200 OK
SW->>SW : Remove from cache
SW->>PWA : Notify synced
else Offline
SW-->>PWA : Queued response
SW->>SW : Store in CacheDB under /__sos_queue/*
end
note over SW : On reconnect (sync event)
SW->>API : Flush queued SOS requests
API-->>SW : Responses
SW->>SW : Remove successful entries
SW->>PWA : Notify synced
```

**Diagram sources**
- [frontend/victim-app/sw.js:58-104](file://frontend/victim-app/sw.js#L58-L104)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

**Section sources**
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)

### Navigation and Spatial Operations
- OSRM base URL and profile configured for routing
- PostgreSQL + PostGIS image in docker-compose supports spatial extensions
- SOS and rescue models include route fields for encoded polylines and ETA/distance metrics

**Section sources**
- [backend/config.py:8-10](file://backend/config.py#L8-L10)
- [docker-compose.yml:4-20](file://docker-compose.yml#L4-L20)
- [backend/models/sos.py:32-35](file://backend/models/sos.py#L32-L35)
- [backend/models/rescue.py:19-22](file://backend/models/rescue.py#L19-L22)

### Containerization and Orchestration
- Python 3.11 slim base image with libpq-dev for Postgres
- Exposes port 8000 and runs Uvicorn via CMD
- docker-compose defines PostGIS service, backend service, environment variables, and volume mounts

```mermaid
graph TB
DK["backend/Dockerfile"] --> IMG["Python 3.11 slim"]
IMG --> DEPS["Installed deps from requirements.txt"]
DC["docker-compose.yml"] --> DB["postgis/postgis:16-3.4"]
DC --> BE["backend service (Uvicorn)"]
BE --> ENV["Environment vars (DATABASE_URL, Twilio, DEMO_MODE)"]
DB --> DATA["Volume pgdata"]
```

**Diagram sources**
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

**Section sources**
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

## Dependency Analysis
- Backend runtime dependencies include FastAPI, Uvicorn, SQLAlchemy asyncio, asyncpg, websockets, Pydantic, scikit-learn, numpy, scipy, Twilio SDK, httpx, python-dotenv, geojson, and polyline
- Database selection is controlled by DATABASE_URL; defaults to sqlite+aiosqlite but can target PostgreSQL via asyncpg
- WebSocket and SMS services integrate with external providers (Twilio) and routing (OSRM)

```mermaid
graph LR
FastAPI["FastAPI"] --> Uvicorn["Uvicorn"]
FastAPI --> Routers["Routers"]
Routers --> WS["WebSocket Router"]
Routers --> SMS["SMS Service"]
FastAPI --> DB["SQLAlchemy Async"]
DB --> Engine["Async Engine"]
Engine --> Driver["asyncpg / aiosqlite"]
SMS --> TwilioSDK["Twilio SDK"]
Config["Config"] --> OSRM["OSRM Base URL"]
Config --> DBURL["DATABASE_URL"]
```

**Diagram sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [backend/routers/websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)

**Section sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

## Performance Considerations
- Asynchronous database operations reduce blocking and improve throughput under concurrent load
- WebSocket broadcast loops iterate active connections; consider connection limits and cleanup strategies
- Service worker offline queuing avoids repeated network failures and reduces backend spikes during outages
- OSRM requests should be rate-limited and cached where appropriate to minimize latency and cost
- Container resource limits and autoscaling should be considered for production deployments

## Troubleshooting Guide
- Logging: Basic logging is configured at INFO level with structured messages; extend handlers for production monitoring
- Database migrations: Safe column additions prevent breaking changes; verify schema updates on startup
- Twilio credentials: If missing or invalid, the system operates in simulation mode; check environment variables and webhook URLs
- WebSocket disconnects: Connection manager removes dead sockets; ensure clients handle reconnection and subscription resubmission
- Docker compose: Confirm PostGIS healthcheck passes and backend waits for the database before serving traffic

**Section sources**
- [backend/main.py:21-22](file://backend/main.py#L21-L22)
- [backend/database.py:47-57](file://backend/database.py#L47-L57)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/routers/websocket_router.py:34-49](file://backend/routers/websocket_router.py#L34-L49)
- [docker-compose.yml:16-20](file://docker-compose.yml#L16-L20)

## Conclusion
ResQnet’s technology stack combines a modern, asynchronous backend with robust real-time capabilities, resilient offline-first frontends, and pragmatic integrations for SMS and navigation. The use of PostgreSQL with PostGIS, WebSocket broadcasting, and containerized deployment positions the platform for scalable, production-grade disaster response operations.