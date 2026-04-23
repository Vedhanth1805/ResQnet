# Deployment and Operations

<cite>
**Referenced Files in This Document**
- [docker-compose.yml](file://docker-compose.yml)
- [backend/Dockerfile](file://backend/Dockerfile)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/seed.py](file://backend/seed.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [start.sh](file://start.sh)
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
This document provides production-grade deployment and operations guidance for ResQnet. It covers Docker-based deployment using docker-compose for PostgreSQL with PostGIS and the FastAPI backend, production configuration (container orchestration, volumes, networking), scaling and load balancing strategies, monitoring and logging, health checks and alerting, backup and disaster recovery, database maintenance, security hardening, operational runbooks, performance tuning, capacity planning, and cost optimization tailored for humanitarian deployments in resource-constrained environments.

## Project Structure
ResQnet consists of:
- A FastAPI backend with asynchronous SQLAlchemy ORM and WebSockets
- A PostgreSQL database with PostGIS support for geospatial data
- Optional demo seeding and static frontend mounts
- Docker packaging for backend and docker-compose orchestration

```mermaid
graph TB
subgraph "Compose Stack"
DB["PostGIS Container<br/>Port 5432"]
BE["FastAPI Backend Container<br/>Port 8000"]
end
subgraph "Volumes"
PGDATA["Named Volume pgdata"]
end
subgraph "Environment"
ENV[".env (via compose env)<br/>DATABASE_URL, DEMO_MODE,<br/>Twilio vars"]
end
BE --> |"Connects to"| DB
DB --- PGDATA
BE -.-> ENV
```

**Diagram sources**
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

**Section sources**
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/seed.py:1-134](file://backend/seed.py#L1-L134)

## Core Components
- PostgreSQL with PostGIS: Stores SOS signals, volunteers, rescue missions, and geospatial fields. Health-checked and persisted via a named volume.
- FastAPI backend: Asynchronous API with routers for SOS, volunteer, rescue, analytics, and WebSockets; serves static frontend apps; exposes a health endpoint.
- Environment-driven configuration: Database URL, demo mode, API host/port, and optional Twilio credentials.
- Demo seeding: Optional population of realistic demo data during startup when enabled.

Key production configuration touchpoints:
- Compose services define images, ports, environment, volumes, healthchecks, and restart policies.
- Backend Dockerfile installs system dependencies and Python packages, exposes port 8000, and runs Uvicorn.
- Config module reads environment variables and sets runtime defaults.
- Database module initializes schema and performs safe migrations.

**Section sources**
- [docker-compose.yml:3-42](file://docker-compose.yml#L3-L42)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/config.py:6-24](file://backend/config.py#L6-L24)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)

## Architecture Overview
The production stack comprises two primary containers orchestrated by docker-compose:
- Database service with PostGIS and health checks
- Backend service built from the FastAPI app, exposing HTTP and WebSocket endpoints

```mermaid
graph TB
Client["Clients<br/>Victims / Volunteers / Dashboards"] --> LB["Optional Load Balancer"]
LB --> API["FastAPI Backend<br/>HTTP + WebSocket"]
API --> DB["PostgreSQL with PostGIS"]
API --> ENV[".env / Secrets"]
DB --- VOL["Volume: pgdata"]
```

**Diagram sources**
- [docker-compose.yml:3-42](file://docker-compose.yml#L3-L42)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)

## Detailed Component Analysis

### Database Service (PostgreSQL + PostGIS)
- Image: postgis/postgis:16-3.4
- Ports: host 5432 mapped to container 5432
- Environment: database name, user, password
- Health check: uses pg_isready to verify connectivity
- Persistence: named volume pgdata mounted to /var/lib/postgresql/data

Operational notes:
- Use a persistent volume for durability.
- Consider adding replicas and read-replicas for HA and scale-out analytics.
- Apply PostGIS extensions automatically with the chosen image.

**Section sources**
- [docker-compose.yml:4-21](file://docker-compose.yml#L4-L21)

### Backend Service (FastAPI)
- Build context: ./backend with Dockerfile
- Ports: host 8000 mapped to container 8000
- Environment:
  - DATABASE_URL pointing to PostGIS
  - DEMO_MODE toggle for seeding
  - Twilio credentials for SMS integration
- Dependencies: FastAPI, Uvicorn, SQLAlchemy asyncio, asyncpg, websockets, twilio, httpx, scikit-learn, numpy, scipy, geojson, polyline
- Startup lifecycle:
  - Initializes database and applies safe migrations
  - Optionally seeds demo data
  - Serves HTTP and WebSocket endpoints
- Health endpoint: GET /health
- Static mounts: victim app, volunteer dashboard, mobile, etc.

**Section sources**
- [docker-compose.yml:22-42](file://docker-compose.yml#L22-L42)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/main.py:46-74](file://backend/main.py#L46-L74)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)
- [backend/config.py:6-24](file://backend/config.py#L6-L24)

### Data Model Overview
Core entities and relationships:
- SOSSignal: emergency signals with severity, status, multilingual voice transcripts, route tracking, and foreign keys to volunteers and missions
- Volunteer: responder profiles with specialty, GPS, heading, speed, and relationships to SOS and missions
- RescueMission: rescue operations linking SOS and volunteers with route tracking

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
VOLUNTEERS ||--o{ SOS_SIGNALS : "claims"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "generates"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "performs"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)

### Health Checks and Readiness
- Database health check: pg_isready verifies service readiness
- Backend health endpoint: GET /health returns a simple status payload
- Compose depends_on condition: waits for db to be healthy before starting backend

```mermaid
sequenceDiagram
participant Compose as "docker-compose"
participant DB as "PostGIS Container"
participant Backend as "FastAPI Backend"
Compose->>DB : Start service
DB->>DB : Health check (pg_isready)
DB-->>Compose : Healthy
Compose->>Backend : Start after db healthy
Backend->>Backend : Initialize DB and seed (optional)
Backend-->>Compose : Ready
```

**Diagram sources**
- [docker-compose.yml:16-20](file://docker-compose.yml#L16-L20)
- [docker-compose.yml:36-38](file://docker-compose.yml#L36-L38)
- [backend/main.py:46-74](file://backend/main.py#L46-L74)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)

**Section sources**
- [docker-compose.yml:16-20](file://docker-compose.yml#L16-L20)
- [docker-compose.yml:36-38](file://docker-compose.yml#L36-L38)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)

### Scaling and Horizontal Scaling
- Stateless backend: scale horizontally behind a reverse proxy/load balancer
- Shared PostGIS database: ensure single writer; consider read replicas for reporting/analytics queries
- WebSocket connections: stateful; use sticky sessions or centralized pub/sub for fan-out
- Queuing for SMS/webhooks: offload external integrations to minimize backend load spikes
- Geo-intensive analytics: precompute heatmaps and risk zones to reduce per-request compute

[No sources needed since this section provides general guidance]

### Load Balancing Strategies
- Reverse proxy (Nginx/Traefik/Caddy) in front of multiple backend instances
- Sticky sessions for WebSocket traffic if not using centralized messaging
- Health checks against /health to drain failing nodes
- Rate limiting and circuit breakers for SMS providers

[No sources needed since this section provides general guidance]

### Monitoring and Logging
- Application logs: configure Uvicorn/ASGI logging; stream to stdout/stderr for container log collection
- Metrics: expose Prometheus metrics endpoint (custom instrumentation) for latency, throughput, and error rates
- Distributed tracing: OpenTelemetry SDK for request traces across services
- Alerting: threshold-based alerts for error rate, latency p95, DB connection pool exhaustion, and disk pressure
- Frontend monitoring: Sentry for JS errors; backend structured logs for correlation

[No sources needed since this section provides general guidance]

### Backup and Disaster Recovery
- Database backups:
  - Scheduled logical backups using pg_dump (or physical backups with replication slots)
  - Store backups in secure, offsite storage or cloud object storage
  - Test restoration procedures regularly
- Point-in-time recovery (PITR): enable WAL archiving and retention
- Multi-region DR: replicate standby database and automate failover
- Restore verification: periodic restore tests to ensure backup integrity

[No sources needed since this section provides general guidance]

### Security Hardening
- Secrets management: store DATABASE_URL, Twilio credentials in environment/secrets manager
- Network isolation: place backend and DB in internal networks; restrict ingress to trusted CIDRs
- TLS termination: terminate TLS at reverse proxy; enforce HTTPS
- Least privilege: database user with minimal required permissions
- Input validation and sanitization: protect against injection and malformed requests
- Dependency hygiene: pin versions and scan for vulnerabilities regularly

[No sources needed since this section provides general guidance]

### Operational Runbooks

#### Routine Maintenance
- Update backend:
  - Build new image and roll out with zero-downtime strategy (rolling updates)
  - Verify /health and basic API endpoints post-deploy
- Update database:
  - Run schema migrations in a maintenance window
  - Back up before migration; monitor for long-running ALTER TABLE operations

#### Emergency Response Procedures
- High-load incident:
  - Scale backend pods behind load balancer
  - Enable read replicas for analytics queries
  - Queue non-critical tasks (SMS confirmations) and process later
- Database outage:
  - Failover to standby if configured
  - Serve degraded mode (read-only analytics) until restored
- Network partition:
  - Continue operating with local caching and offline queues
  - Resume sync when connectivity returns

[No sources needed since this section provides general guidance]

## Dependency Analysis
Runtime dependencies and relationships:
- Backend depends on PostGIS for geospatial data persistence
- Backend reads configuration from environment variables
- Database initialization is performed at startup and includes safe migrations
- Demo seeding is conditional based on environment flag

```mermaid
graph LR
ENV["Environment Variables"] --> CFG["Config Module"]
CFG --> DB["Database Engine"]
DB --> MIG["Safe Migrations"]
MIG --> APP["FastAPI App"]
APP --> WS["WebSocket Router"]
APP --> R_SOS["SOS Router"]
APP --> R_VOL["Volunteer Router"]
APP --> R_RES["Rescue Router"]
APP --> R_ANA["Analytics Router"]
```

**Diagram sources**
- [backend/config.py:6-24](file://backend/config.py#L6-L24)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/websocket_router.py:90-164](file://backend/routers/websocket_router.py#L90-L164)

**Section sources**
- [backend/config.py:6-24](file://backend/config.py#L6-L24)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/websocket_router.py:90-164](file://backend/routers/websocket_router.py#L90-L164)

## Performance Considerations
- Database:
  - Use asyncpg for async connections
  - Tune connection pool size and timeouts
  - Index geospatial columns and frequently filtered fields
  - Consider partitioning historical tables by date
- Backend:
  - Use async I/O for all database and external API calls
  - Cache hot-path analytics (heatmaps, risk zones) with invalidation
  - Limit concurrent WebSocket broadcasts for large dashboards
- Networking:
  - Place a reverse proxy to handle TLS termination and compression
  - Use keep-alive and HTTP/2 for improved throughput
- Cost optimization:
  - Right-size VMs for expected peak QPS and concurrent WebSocket connections
  - Use reserved instances or preemptibles for background jobs
  - Monitor and resize autoscaling groups based on CPU/memory and connection counts

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Backend cannot connect to database:
  - Verify DATABASE_URL and credentials
  - Confirm PostGIS container health and logs
- Database not initializing:
  - Check migration steps and permissions
  - Review logs for constraint or type errors
- Demo data not seeding:
  - Ensure DEMO_MODE is enabled and seed script executes
- WebSocket disconnects:
  - Validate reverse proxy supports WebSocket upgrades
  - Check for idle timeouts and ping/pong handling
- Health checks failing:
  - Inspect /health endpoint and underlying service readiness

**Section sources**
- [docker-compose.yml:16-20](file://docker-compose.yml#L16-L20)
- [backend/main.py:46-74](file://backend/main.py#L46-L74)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)
- [backend/seed.py:56-130](file://backend/seed.py#L56-L130)

## Conclusion
ResQnet’s production deployment centers on a robust docker-compose stack with PostgreSQL+PostGIS and a FastAPI backend. By applying sound containerization practices, health checks, persistent volumes, and environment-driven configuration, you can operate reliably in emergency response scenarios. Scale horizontally, monitor proactively, back up diligently, and harden security to ensure availability and resilience in challenging environments.

## Appendices

### Production Deployment Checklist
- [ ] Define environment variables and secrets
- [ ] Provision persistent storage for PostGIS
- [ ] Configure reverse proxy and TLS
- [ ] Set up health checks and alerting
- [ ] Plan backup and DR procedures
- [ ] Test scaling and load testing
- [ ] Document runbooks for updates and incidents

[No sources needed since this section provides general guidance]

### API and Endpoint Reference
- Health: GET /health
- Static mounts: /mobile, /dashboard, /victim, /mission, /victim-tracker
- WebSocket: /ws, /ws/victim/{sos_id}

**Section sources**
- [backend/main.py:100-111](file://backend/main.py#L100-L111)
- [backend/main.py:126-129](file://backend/main.py#L126-L129)
- [backend/routers/websocket_router.py:90-164](file://backend/routers/websocket_router.py#L90-L164)