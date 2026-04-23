# Troubleshooting and FAQ

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
- [backend/requirements.txt](file://backend/requirements.txt)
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
This Troubleshooting and FAQ section focuses on diagnosing and resolving common issues in ResQnet, including Docker configuration, database connectivity, environment variables, performance under high volume, memory management, WebSocket connectivity, real-time communication debugging, offline-first behavior, multi-language support, SMS integration, geospatial query performance, priority scoring accuracy, monitoring/logging, error handling and recovery, and upgrade/migration guidance. The content is grounded in the repository’s backend, frontend, and deployment configurations.

## Project Structure
ResQnet comprises:
- A FastAPI backend with asynchronous SQLAlchemy, WebSocket broadcasting, and AI-driven services (clustering, priority scoring, SMS).
- A frontend with victim and volunteer dashboards, mobile PWA, and offline-first service workers.
- Docker Compose for PostGIS-backed production deployment.

```mermaid
graph TB
subgraph "Backend"
M["main.py"]
C["config.py"]
DB["database.py"]
WS["websocket_router.py"]
SMS["sms_service.py"]
CL["clustering.py"]
PE["priority_engine.py"]
SOS["models/sos.py"]
end
subgraph "Frontend"
VM["victim-app/sw.js"]
MM["mobile/sw.js"]
VManifest["victim-app/manifest.json"]
MManifest["mobile/manifest.json"]
end
DC["docker-compose.yml"]
DC --> DB
DC --> M
M --> WS
M --> SMS
M --> CL
M --> PE
M --> SOS
VM --> M
MM --> M
```

**Diagram sources**
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)
- [docker-compose.yml](file://docker-compose.yml)

**Section sources**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)

## Core Components
- Configuration and environment variables: database URL, OSRM routing, Twilio credentials, demo mode, API host/port, supported languages.
- Database initialization and migrations: async engine, session factory, safe column additions.
- WebSocket hub: connection lifecycle, broadcast, per-SOS subscription, ping/pong.
- SMS service: inbound parsing, TwiML replies, simulation mode fallback.
- Clustering and risk zones: DBSCAN-based clustering and grid-based risk prediction.
- Priority scoring: severity, time decay, proximity, risk zone bonus.
- Models: SOS signal schema and serialization helpers.
- Frontend PWA and offline strategies: caching, background sync, manifest metadata.

**Section sources**
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)

## Architecture Overview
High-level runtime flows for common operations and failure points.

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant SW as "Service Worker"
participant API as "FastAPI Backend"
participant DB as "PostgreSQL (PostGIS)"
participant SMS as "Twilio"
Client->>SW : "POST /api/sos"
SW->>SW : "networkOrQueue()"
alt Online
SW->>API : "Forward request"
API->>DB : "Insert SOS"
API-->>SW : "201/202"
SW-->>Client : "Success"
else Offline
SW->>SW : "Cache to __sos_queue"
SW-->>Client : "202 queued"
note over Client : "Background sync will flush later"
end
Client->>API : "GET /api/sos"
API->>DB : "Query SOS list"
DB-->>API : "Rows"
API-->>Client : "JSON list"
Client->>API : "POST /api/sos/sms-webhook"
API->>SMS : "Parse inbound SMS"
API->>DB : "Create SOS"
API-->>Client : "OK"
```

**Diagram sources**
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)

## Detailed Component Analysis

### WebSocket Troubleshooting
Common symptoms:
- Clients disconnect unexpectedly.
- No real-time updates on the dashboard.
- Ping/pong not acknowledged.

Root causes and fixes:
- Connection cleanup: ensure disconnect removes subscriptions and updates counts.
- Broadcast resilience: handle send exceptions and remove dead sockets.
- Client-side subscriptions: verify subscribe/unsubscribe messages and SOS ID correctness.
- Ping/pong: clients must send periodic ping; server responds pong.

```mermaid
sequenceDiagram
participant Client as "Dashboard/Victim Client"
participant Hub as "ConnectionManager"
participant WS as "WebSocket Endpoint"
Client->>WS : "Connect /ws"
WS->>Hub : "connect()"
Hub-->>Client : "connected + dashboard_count"
Client->>WS : "{type : 'ping'}"
WS->>Client : "{type : 'pong'}"
Client->>WS : "{type : 'subscribe_sos', sos_id}"
WS->>Hub : "subscribe_to_sos()"
Hub-->>Client : "subscribed"
Client--/X : "disconnect"
WS->>Hub : "disconnect()"
Hub-->>All : "broadcast dashboard_count"
```

**Diagram sources**
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)

**Section sources**
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)

### SMS Integration Problems
Symptoms:
- No SOS created from inbound SMS.
- TwiML errors or missing replies.
- Simulation mode logs overwhelming production traffic.

Root causes and fixes:
- Credentials: ensure SID, token, and sender number are set; otherwise simulation mode activates.
- Parsing: verify inbound format supports SOS keywords, optional GPS, city names, and multilingual keywords.
- TwiML: build safe TwiML responses to avoid malformed XML.
- Logging: review SMS service logs for parse outcomes and send results.

```mermaid
flowchart TD
Start(["Inbound SMS"]) --> Detect["Detect language and SOS keyword"]
Detect --> HasCoords{"GPS present?"}
HasCoords --> |Yes| UseCoords["Use lat/lng"]
HasCoords --> |No| CityCoords["Lookup city coordinates"]
CityCoords --> Default{"City found?"}
Default --> |No| Chennai["Default to Chennai"]
Default --> |Yes| UseCoords
UseCoords --> BuildMsg["Build SOS payload"]
BuildMsg --> Send["Send SMS confirmation/alert"]
Send --> End(["Done"])
```

**Diagram sources**
- [backend/services/sms_service.py](file://backend/services/sms_service.py)

**Section sources**
- [backend/services/sms_service.py](file://backend/services/sms_service.py)

### Geospatial Query Performance and Risk Zones
Symptoms:
- Slow analytics endpoints.
- Out-of-memory errors during clustering.
- Incorrect risk zone boundaries.

Root causes and fixes:
- Clustering: DBSCAN requires scikit-learn/numpy; if unavailable, falls back to per-point heatmap. Install dependencies for optimal performance.
- Memory: limit input sizes for clustering and heatmap; process in batches for large datasets.
- Risk zones: grid aggregation is O(n); tune grid size and pre-filter by bounds.

**Section sources**
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/requirements.txt](file://backend/requirements.txt)

### Priority Scoring Accuracy
Symptoms:
- Unexpected priority scores.
- Proximity scoring not reflecting volunteer availability.

Root causes and fixes:
- Severity scaling: ensure severity 1–5 maps to 0–40 points.
- Time decay: logarithmic scaling caps at 25 points after two hours.
- Proximity: only considers active, available volunteers with GPS; ensure volunteers are properly tracked.
- Risk zone: bonus applies only if SOS falls within a known risk polygon.

**Section sources**
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)

### Database Connectivity and Migration Failures
Symptoms:
- Startup fails with database errors.
- Missing columns after upgrades.
- SQLite vs. PostgreSQL mismatch.

Root causes and fixes:
- Engine selection: async engine configured differently for SQLite; ensure correct driver installed.
- Environment: DATABASE_URL must match the selected backend (SQLite or PostgreSQL).
- Migrations: safe column additions prevent data loss; verify schema changes succeeded.

**Section sources**
- [backend/database.py](file://backend/database.py)
- [backend/config.py](file://backend/config.py)

### Docker Configuration Errors
Symptoms:
- Backend cannot connect to DB.
- Ports already in use.
- Services not healthy.

Root causes and fixes:
- Network: backend references db by hostname; ensure service names align.
- Health checks: PostGIS service healthcheck validates readiness.
- Environment: pass DATABASE_URL and Twilio vars via compose; verify .env is loaded.
- Port mapping: backend and DB ports exposed; adjust if colliding.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml)

### Frontend Offline-First and PWA Issues
Symptoms:
- SOS not sent offline.
- Background sync does not flush.
- PWA install prompts not appearing.

Root causes and fixes:
- Service worker: victim-app SW queues POST /api/sos when offline and flushes on sync.
- Cache strategy: API responses are not cached; HTML/CSS/JS are network-first with cache fallback.
- Manifest: ensure icons and scope are correct for installability.

**Section sources**
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)

### Multi-Language Support Challenges
Symptoms:
- SMS parsing ignores non-English keywords.
- UI language not applied.

Root causes and fixes:
- SMS: SOS keywords include multilingual terms; detection prioritizes known languages.
- Config: SUPPORTED_LANGUAGES lists voice-enabled languages; ensure frontend UI supports the target locales.

**Section sources**
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/config.py](file://backend/config.py)

## Dependency Analysis
External dependencies and their roles:
- FastAPI/Uvicorn: ASGI server and API framework.
- SQLAlchemy (async): ORM and async sessions.
- scikit-learn/numpy: spatial clustering and math operations.
- Twilio: inbound/outbound SMS.
- geojson/polyline: data interchange and route encoding.

```mermaid
graph LR
FA["FastAPI"] --> SQLA["SQLAlchemy (async)"]
FA --> WS["WebSocket"]
FA --> SMS["Twilio"]
CL["Clustering"] --> SK["scikit-learn"]
CL --> NP["numpy"]
PE["Priority Engine"] --> Math["math"]
FA --> GEO["geojson"]
FA --> PL["polyline"]
```

**Diagram sources**
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/main.py](file://backend/main.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)

**Section sources**
- [backend/requirements.txt](file://backend/requirements.txt)

## Performance Considerations
- High-volume emergency scenarios:
  - Batch analytics queries; paginate SOS lists.
  - Use DB indexes on frequently filtered fields (status, created_at).
  - Offload heavy computations (clustering) to background tasks.
- Memory management:
  - Limit clustering input size; stream/process SOS lists.
  - Avoid sending large voice blobs in list views; use slim serialization.
- WebSocket scalability:
  - Monitor active connection counts and prune dead connections.
  - Use per-SOS subscriptions to reduce broadcast payload.

**Section sources**
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)

## Troubleshooting Guide

### Setup and Environment
- Database URL mismatch:
  - Symptom: startup errors or connection refused.
  - Fix: set DATABASE_URL to PostgreSQL with asyncpg or use SQLite for dev.
- Twilio credentials missing:
  - Symptom: SMS confirmation not sent; simulation logs appear.
  - Fix: configure SID, token, and sender number; ensure outbound permissions.
- Demo mode:
  - Symptom: unexpected demo data on startup.
  - Fix: set DEMO_MODE=false to disable seeding.

**Section sources**
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/main.py](file://backend/main.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)

### Docker and Deployment
- Container health:
  - Symptom: backend waits indefinitely for DB.
  - Fix: ensure DB healthcheck passes; verify credentials and port mapping.
- Port conflicts:
  - Symptom: containers fail to start.
  - Fix: change mapped ports or stop conflicting services.
- Environment propagation:
  - Symptom: Twilio not working in compose.
  - Fix: export env vars or define them in compose; verify substitution.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml)

### Real-Time Communication
- WebSocket disconnects:
  - Symptom: dashboard count not updating; no live updates.
  - Fix: check server logs for exceptions; ensure client sends ping and subscribes correctly.
- Broadcast storms:
  - Symptom: slow UI updates.
  - Fix: throttle frequent updates; use per-SOS channels.

**Section sources**
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)

### Offline-First Functionality
- SOS not queued:
  - Symptom: immediate failure when offline.
  - Fix: verify SW intercepts POST /api/sos; check cache keys and sync tag.
- Background sync not firing:
  - Symptom: queued SOS remains unprocessed.
  - Fix: ensure browser allows background sync; verify service worker activation.

**Section sources**
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)

### Multi-Language and SMS
- SMS not parsed:
  - Symptom: inbound ignored.
  - Fix: ensure message contains SOS keyword; include GPS or city.
- Language detection:
  - Symptom: wrong language detected.
  - Fix: verify keyword presence; SMS keywords include multiple languages.

**Section sources**
- [backend/services/sms_service.py](file://backend/services/sms_service.py)

### Geospatial and Priority
- Clustering slow or failing:
  - Symptom: timeouts or empty clusters.
  - Fix: install scikit-learn and numpy; reduce input size; tune eps/min_samples.
- Risk zones incorrect:
  - Symptom: missing or misaligned zones.
  - Fix: verify SOS list completeness; adjust grid size.

**Section sources**
- [backend/services/clustering.py](file://backend/services/clustering.py)

### Monitoring and Logging
- Enable structured logging:
  - Use INFO/ERROR levels; correlate WebSocket disconnects and DB errors.
- Health endpoints:
  - Use GET /health for basic uptime checks.
- Frontend diagnostics:
  - Listen for SOS_QUEUED/SOS_SYNCED messages in victim-app SW.

**Section sources**
- [backend/main.py](file://backend/main.py)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)

### Error Handling and Recovery
- Duplicate rescue prevention:
  - Symptom: 409 when claiming an already-claimed SOS.
  - Fix: enforce database-level atomic updates; coordinate client-side UI.
- Graceful degradation:
  - Symptom: analytics endpoints slow.
  - Fix: fallback clustering; cache computed risk zones.

**Section sources**
- [README.md](file://README.md)
- [backend/services/clustering.py](file://backend/services/clustering.py)

### Migration and Upgrade Guidance
- Version upgrades:
  - Backward compatibility: rely on safe column additions; verify schema changes.
  - Dependencies: ensure asyncpg for PostgreSQL; scikit-learn for clustering.
- Deprecation notices:
  - Review model changes and adjust client expectations accordingly.
- Data safety:
  - Always backup before migrations; test in staging.

**Section sources**
- [backend/database.py](file://backend/database.py)
- [backend/requirements.txt](file://backend/requirements.txt)

## Conclusion
This guide consolidates actionable steps to resolve common ResQnet issues across setup, real-time communication, offline-first behavior, SMS, geospatial analytics, and performance. Use the referenced files and sections to diagnose quickly and apply targeted fixes grounded in the repository’s implementation.

## Appendices

### Known Limitations
- Browser compatibility:
  - WebSocket and Service Worker APIs vary by browser; test across supported browsers.
- Mobile PWA constraints:
  - Background sync and push notifications depend on platform support; verify manifest and HTTPS.
- External service dependencies:
  - Twilio for SMS; OSRM for routing; ensure credentials and network access.

**Section sources**
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/config.py](file://backend/config.py)