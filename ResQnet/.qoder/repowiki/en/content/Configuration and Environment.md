# Configuration and Environment

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/config.py](file://backend/config.py)
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/Dockerfile](file://backend/Dockerfile)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/seed.py](file://backend/seed.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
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
This document explains how to configure and manage the ResQnet environment across development and production deployments. It covers environment variables, database configuration (SQLite for development and PostgreSQL with PostGIS for production), SMS integration via Twilio, feature toggles like DEMO_MODE, Docker deployment settings, scaling considerations, security configurations, and operational practices such as backups, monitoring, and maintenance.

## Project Structure
ResQnet’s backend is a FastAPI application with SQLAlchemy ORM, integrated with AI services for severity classification and priority scoring. The repository includes:
- A configuration module that reads environment variables
- A database initializer that supports SQLite and PostgreSQL
- A Dockerized production stack with PostGIS
- A Twilio SMS service with simulation fallback
- A demo seeding script controlled by DEMO_MODE

```mermaid
graph TB
subgraph "Backend"
CFG["config.py<br/>Environment variables"]
DB["database.py<br/>Engine + sessions"]
APP["main.py<br/>FastAPI app + lifecycle"]
SMS["services/sms_service.py<br/>Twilio + fallback"]
SEED["seed.py<br/>Demo data"]
MODELS["models/*.py<br/>ORM models"]
end
subgraph "Deployment"
DC["docker-compose.yml<br/>PostGIS + backend"]
DF["Dockerfile<br/>Python runtime"]
REQ["requirements.txt<br/>Dependencies"]
end
CFG --> APP
CFG --> DB
CFG --> SMS
APP --> DB
APP --> MODELS
APP --> SMS
APP --> SEED
DC --> APP
DF --> APP
REQ --> DF
```

**Diagram sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/seed.py:1-134](file://backend/seed.py#L1-L134)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)

**Section sources**
- [README.md:1-242](file://README.md#L1-L242)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)

## Core Components
- Environment configuration and defaults:
  - Database URL with SQLite as default and PostgreSQL override
  - OSRM routing base URL and profile
  - Twilio credentials and emergency contact
  - Demo mode toggle
  - API host and port
  - Supported languages for voice SOS
- Application lifecycle:
  - Database initialization and migrations
  - Demo data seeding when enabled
  - CORS middleware and static mounts
  - Health endpoint and root redirect behavior
- SMS service:
  - Twilio client initialization with simulation fallback
  - Parsing inbound SMS into SOS records
  - Sending confirmation and alert messages
- Database engine:
  - Async engine selection based on URL scheme
  - SQLite-specific connection args
  - Safe migration helper for adding columns

**Section sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/main.py:46-74](file://backend/main.py#L46-L74)
- [backend/main.py:85-91](file://backend/main.py#L85-L91)
- [backend/main.py:126-128](file://backend/main.py#L126-L128)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/database.py:11-22](file://backend/database.py#L11-L22)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)

## Architecture Overview
The configuration and environment orchestrate three primary areas:
- Environment variables define runtime behavior (database, SMS, routing, demo mode, API host/port)
- The backend initializes the database and serves APIs and websockets
- Docker Compose provisions PostgreSQL with PostGIS and runs the backend

```mermaid
graph TB
ENV[".env/.env.example<br/>Environment variables"]
CFG["config.py<br/>Reads env vars"]
APP["main.py<br/>App + lifecycle"]
DB["database.py<br/>Async engine + migrations"]
SMS["sms_service.py<br/>Twilio + fallback"]
DC["docker-compose.yml<br/>PostGIS + backend"]
DF["Dockerfile<br/>Runtime image"]
ENV --> CFG
CFG --> APP
CFG --> DB
CFG --> SMS
DC --> APP
DF --> APP
APP --> DB
APP --> SMS
```

**Diagram sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)

## Detailed Component Analysis

### Environment Variables and Defaults
Key environment variables and their roles:
- DATABASE_URL: Controls database backend. Defaults to SQLite; override with PostgreSQL for production.
- OSRM_BASE_URL and OSRM_PROFILE: Routing service configuration for directions.
- TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, EMERGENCY_CONTACT: SMS integration and contact info.
- DEMO_MODE: Enables seeding of demo data on startup.
- API_HOST and API_PORT: Bind host and port for the API server.
- SUPPORTED_LANGUAGES: Language support for voice SOS parsing.

Validation and behavior:
- Missing Twilio credentials activate simulation mode for SMS.
- DEMO_MODE triggers seeding during app startup.
- SQLite is auto-detected and configured with thread allowance for async usage.

Practical examples:
- Set DATABASE_URL to a PostgreSQL connection string for production.
- Provide Twilio credentials to enable real SMS delivery.
- Enable DEMO_MODE to populate realistic SOS and volunteer data.

**Section sources**
- [backend/config.py:6-37](file://backend/config.py#L6-L37)
- [backend/main.py:46-74](file://backend/main.py#L46-L74)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/database.py:13-14](file://backend/database.py#L13-L14)

### Database Configuration: SQLite vs PostgreSQL + PostGIS
- Development (SQLite):
  - Default DATABASE_URL points to a local SQLite file.
  - Async engine configured for SQLite with thread allowance.
- Production (PostgreSQL + PostGIS):
  - Use a PostgreSQL connection string with asyncpg.
  - docker-compose defines a PostGIS service with health checks.
  - Migrations safely add new columns without data loss.

Operational notes:
- Ensure asyncpg is installed for PostgreSQL connections.
- Persist PostgreSQL data using named volumes as defined in docker-compose.

**Section sources**
- [backend/config.py:6-6](file://backend/config.py#L6-L6)
- [backend/database.py:11-22](file://backend/database.py#L11-L22)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [docker-compose.yml:4-21](file://docker-compose.yml#L4-L21)
- [docker-compose.yml:30-32](file://docker-compose.yml#L30-L32)
- [backend/requirements.txt:5-5](file://backend/requirements.txt#L5-L5)

### Service Credential Management: SMS, Mapping, and External APIs
- SMS (Twilio):
  - Credentials are read from environment variables.
  - If missing, the service logs and operates in simulation mode.
  - Supports inbound SMS parsing into SOS records with multilingual keywords and coordinate extraction.
- Mapping (OSRM):
  - Base URL and profile are configurable via environment variables.
  - Used for routing calculations in SOS and rescue workflows.
- Emergency Contact:
  - Stored in environment for display and fallback communication.

Security and fallback:
- Twilio credentials are optional in non-production environments.
- Simulation mode avoids external network calls and logs messages locally.

**Section sources**
- [backend/services/sms_service.py:17-17](file://backend/services/sms_service.py#L17-L17)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)

### Deployment Settings: Docker Containers and Scaling
- docker-compose:
  - PostGIS service with health checks and persistent volume.
  - Backend service built from Dockerfile, exposing port 8000.
  - Environment variables passed to backend including DATABASE_URL and Twilio credentials.
  - Backend waits for database readiness before starting.
- Dockerfile:
  - Python slim image with libpq-dev for PostgreSQL support.
  - Installs dependencies from requirements.txt.
  - Exposes port 8000 and runs Uvicorn with host and port from environment.
- Scaling considerations:
  - Run multiple backend replicas behind a reverse proxy.
  - Use a managed PostgreSQL instance for HA and backups.
  - Store secrets externally (e.g., environment files or secret managers) and mount them securely.

**Section sources**
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/main.py:131-136](file://backend/main.py#L131-L136)

### Security Configurations: API Keys, SSL, Access Control
- API keys and secrets:
  - Twilio credentials are environment variables; avoid committing them to source control.
  - Use secure secret storage and CI/CD vaults for production.
- SSL:
  - The backend checks for cert.pem and key.pem and enables SSL if present.
  - For production, terminate TLS at a reverse proxy or load balancer.
- Access control:
  - CORS allows all origins for development; tighten origins in production.
  - Consider adding authentication and rate limiting for public endpoints.

**Section sources**
- [backend/main.py:131-136](file://backend/main.py#L131-L136)
- [backend/main.py:85-91](file://backend/main.py#L85-L91)

### Environment-Specific Optimizations
- Development:
  - SQLite for simplicity; DEMO_MODE for quick iteration.
  - CORS all-allow for local testing.
- Production:
  - PostgreSQL + PostGIS for robust spatial queries.
  - Tightened CORS and TLS termination at ingress.
  - Persistent volumes for database and logs.

**Section sources**
- [backend/config.py:6-6](file://backend/config.py#L6-L6)
- [backend/config.py:18-19](file://backend/config.py#L18-L19)
- [backend/main.py:85-91](file://backend/main.py#L85-L91)
- [docker-compose.yml:14-15](file://docker-compose.yml#L14-L15)

### Practical Examples: Configuration Files and Validation
- Example environment variables:
  - DATABASE_URL: Use a PostgreSQL connection string for production.
  - TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER: Required for SMS.
  - DEMO_MODE: Set to true to seed demo data on startup.
  - API_HOST, API_PORT: Bind host and port for the API server.
- Validation:
  - Twilio credentials presence determines SMS client initialization.
  - DATABASE_URL scheme determines engine configuration (SQLite vs PostgreSQL).
  - Demo seeding is skipped if data already exists.

**Section sources**
- [backend/config.py:6-37](file://backend/config.py#L6-L37)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/database.py:13-14](file://backend/database.py#L13-L14)
- [backend/main.py:52-59](file://backend/main.py#L52-L59)
- [backend/seed.py:56-62](file://backend/seed.py#L56-L62)

### Troubleshooting Common Setup Issues
- Database connectivity:
  - Verify DATABASE_URL matches the target database type.
  - For PostgreSQL, ensure asyncpg is installed and reachable.
- Twilio integration:
  - Confirm credentials are set; otherwise, SMS will operate in simulation mode.
  - Check webhook URL configuration in Twilio console.
- Demo data not seeding:
  - Ensure DEMO_MODE is enabled and database is empty.
- Docker compose issues:
  - Confirm database health check passes before starting backend.
  - Ensure ports 8000 and 5432 are free or mapped correctly.

**Section sources**
- [backend/database.py:13-14](file://backend/database.py#L13-L14)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/main.py:52-59](file://backend/main.py#L52-L59)
- [docker-compose.yml:16-20](file://docker-compose.yml#L16-L20)
- [docker-compose.yml:36-38](file://docker-compose.yml#L36-L38)

### Backup Strategies, Monitoring, and Maintenance
- Backups:
  - Schedule regular logical backups of PostgreSQL using pg_dump.
  - Persist Postgres data using docker volumes as defined in docker-compose.
- Monitoring:
  - Expose metrics endpoints and integrate with Prometheus/Grafana.
  - Log rotation and structured logging for observability.
- Maintenance:
  - Apply schema changes using safe migrations (as demonstrated by the migration helper).
  - Keep dependencies updated per requirements.txt.

**Section sources**
- [docker-compose.yml:14-15](file://docker-compose.yml#L14-L15)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)

## Dependency Analysis
The configuration and environment tie together the backend application, database, and deployment stack.

```mermaid
graph LR
CFG["config.py"]
DB["database.py"]
APP["main.py"]
SMS["services/sms_service.py"]
SEED["seed.py"]
DC["docker-compose.yml"]
DF["Dockerfile"]
REQ["requirements.txt"]
CFG --> APP
CFG --> DB
CFG --> SMS
APP --> DB
APP --> SMS
APP --> SEED
DC --> APP
DF --> APP
REQ --> DF
```

**Diagram sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/seed.py:1-134](file://backend/seed.py#L1-L134)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)

**Section sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/seed.py:1-134](file://backend/seed.py#L1-L134)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)
- [backend/Dockerfile:1-17](file://backend/Dockerfile#L1-L17)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)

## Performance Considerations
- Database:
  - Use PostgreSQL with PostGIS for spatial queries and concurrent writes.
  - Ensure proper indexing on SOS coordinates and timestamps.
- API:
  - Tune Uvicorn workers and keep-alive settings for production traffic.
- Routing:
  - Cache frequently requested routes and consider local OSRM instances for latency reduction.
- SMS:
  - Batch outbound messages and monitor provider quotas.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Environment variables not applied:
  - Confirm .env loading and variable names match config.py.
- Database errors:
  - Verify DATABASE_URL and credentials; check asyncpg installation.
- SMS not delivered:
  - Check Twilio credentials and webhook URL; inspect logs for exceptions.
- Demo data missing:
  - Ensure DEMO_MODE is true and database is empty before seeding.

**Section sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:13-14](file://backend/database.py#L13-L14)
- [backend/services/sms_service.py:81-94](file://backend/services/sms_service.py#L81-L94)
- [backend/main.py:52-59](file://backend/main.py#L52-L59)

## Conclusion
ResQnet’s configuration model cleanly separates environment-specific settings from application logic. By leveraging environment variables, a robust PostgreSQL+PostGIS backend, and Docker-based deployment, teams can deploy reliably across development and production. Security, monitoring, and maintenance practices should be layered for production-grade resilience.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Appendix A: Environment Variable Reference
- DATABASE_URL: Database connection string (default: SQLite)
- OSRM_BASE_URL: Routing service base URL (default: OSRM public router)
- OSRM_PROFILE: Routing profile (default: driving)
- TWILIO_ACCOUNT_SID: Twilio account SID
- TWILIO_AUTH_TOKEN: Twilio auth token
- TWILIO_PHONE_NUMBER: Sender phone number for SMS
- EMERGENCY_CONTACT: Emergency contact info
- DEMO_MODE: Enable demo data seeding (boolean)
- API_HOST: Host binding for API server
- API_PORT: Port binding for API server

**Section sources**
- [backend/config.py:6-37](file://backend/config.py#L6-L37)

### Appendix B: Database Schema Highlights
- SOS signals: Coordinates, severity, status, multilingual fields, voice transcripts, route tracking
- Volunteers: Location, specialty, activity flags, navigation fields
- Rescue missions: SOS-volunteer linkage, status, route tracking

```mermaid
erDiagram
SOS_SIGNALS {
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
VOLUNTEERS ||--o{ SOS_SIGNALS : "claimed_sos"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "rescue_missions"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "rescue_missions"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)