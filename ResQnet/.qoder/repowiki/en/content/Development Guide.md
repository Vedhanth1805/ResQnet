# Development Guide

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/seed.py](file://backend/seed.py)
- [docker-compose.yml](file://docker-compose.yml)
- [start.sh](file://start.sh)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Testing Strategies](#testing-strategies)
9. [Contribution Guidelines](#contribution-guidelines)
10. [Demo Seeding and Local Development](#demo-seeding-and-local-development)
11. [Extending the Platform](#extending-the-platform)
12. [Code Quality and Documentation Standards](#code-quality-and-documentation-standards)
13. [Release Procedures](#release-procedures)
14. [Troubleshooting Guide](#troubleshooting-guide)
15. [Conclusion](#conclusion)

## Introduction
This development guide helps contributors understand the ResQnet codebase and streamline local development. It covers environment setup, code structure, architectural patterns, testing strategies, contribution workflows, demo seeding, debugging, and extension points tailored for humanitarian software development.

## Project Structure
ResQnet is organized into a backend (FastAPI + SQLAlchemy) and a frontend composed of multiple web apps and dashboards. The backend exposes REST APIs and WebSockets, integrates AI services for severity classification and priority scoring, and supports SMS fallback for offline communication.

```mermaid
graph TB
subgraph "Backend"
M["main.py"]
CFG["config.py"]
DB["database.py"]
SOSR["routers/sos.py"]
VOLR["routers/volunteer.py"]
RESR["routers/rescue.py"]
WSR["routers/websocket_router.py"]
SEV["services/severity_ai.py"]
PRI["services/priority_engine.py"]
ROUTE["services/routing_service.py"]
SMS["services/sms_service.py"]
SEED["seed.py"]
end
subgraph "Frontend"
FA["victim-app/"]
FD["volunteer-dashboard/"]
FM["mobile/"]
end
M --> SOSR
M --> VOLR
M --> RESR
M --> WSR
M --> DB
M --> CFG
SOSR --> SEV
SOSR --> PRI
SOSR --> SMS
SOSR --> ROUTE
RESR --> ROUTE
VOLR --> WSR
RESR --> WSR
M --> FA
M --> FD
M --> FM
DB --> SEED
```

**Diagram sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:1-40](file://backend/routers/sos.py#L1-L40)
- [backend/routers/volunteer.py:1-20](file://backend/routers/volunteer.py#L1-L20)
- [backend/routers/rescue.py:1-25](file://backend/routers/rescue.py#L1-L25)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/database.py:1-31](file://backend/database.py#L1-L31)
- [backend/seed.py](file://backend/seed.py)

**Section sources**
- [README.md:30-45](file://README.md#L30-L45)
- [backend/main.py:100-123](file://backend/main.py#L100-L123)

## Core Components
- Application entrypoint and lifecycle: FastAPI app with CORS, static mounts for frontend apps, and startup hooks for database initialization and demo seeding.
- Configuration: Environment-driven settings for database, routing, SMS, demo mode, and supported languages.
- Database: Asynchronous SQLAlchemy setup with dynamic migrations for backward compatibility.
- Routers: SOS, Volunteer, Rescue, Analytics, and WebSocket routers implementing domain-specific endpoints.
- Services: AI/ML and integrations for severity classification, priority scoring, routing, and SMS.

**Section sources**
- [backend/main.py:46-73](file://backend/main.py#L46-L73)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:11-31](file://backend/database.py#L11-L31)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)

## Architecture Overview
ResQnet follows a layered architecture:
- Presentation: FastAPI routers expose REST endpoints and WebSocket events.
- Domain: Routers orchestrate model persistence and service integrations.
- Persistence: Asynchronous SQLAlchemy models and sessions.
- Integrations: External services for routing, SMS, and AI/ML.

```mermaid
graph TB
Client["Client Apps<br/>Victim App, Volunteer Dashboard, Mobile"] --> API["FastAPI REST API"]
API --> DB["SQLAlchemy Async ORM"]
API --> WS["WebSocket Hub"]
API --> SEV["Severity AI"]
API --> PRI["Priority Engine"]
API --> ROUTE["Routing Service"]
API --> SMS["SMS Service"]
DB --> PG["PostgreSQL/SQLite"]
ROUTE --> OSRM["OSRM"]
SMS --> TW["Twilio"]
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)

## Detailed Component Analysis

### SOS Workflow
End-to-end SOS submission, severity classification, priority scoring, broadcasting, optional SMS confirmation, and background translation.

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant API as "SOS Router"
participant AI as "Severity AI"
participant PRI as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant SMS as "SMS Service"
Client->>API : POST /api/sos/
API->>AI : classify(message)
AI-->>API : severity score/label
API->>DB : create SOSSignal
API->>PRI : calculate(priority inputs)
PRI-->>API : priority_score
API->>WS : broadcast "new_sos"
alt phone provided
API->>SMS : send confirmation
end
opt voice transcript missing English
API->>API : schedule background translation
end
API-->>Client : SOS payload
```

**Diagram sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)

**Section sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)

### Volunteer Registration and Location Updates
Registration and periodic GPS updates with WebSocket notifications.

```mermaid
sequenceDiagram
participant Client as "Volunteer App/Dashboard"
participant API as "Volunteer Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
Client->>API : POST /api/volunteer/register
API->>DB : create Volunteer
API->>WS : broadcast "volunteer_joined"
API-->>Client : Volunteer payload
Client->>API : PATCH /api/volunteer/{id}/location
API->>DB : update GPS + last_seen
API->>WS : broadcast "volunteer_moved"
API-->>Client : {status : updated}
```

**Diagram sources**
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)

**Section sources**
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)

### Rescue Claim and Mission Lifecycle
Duplicate-rescue prevention, route calculation, live tracking, and mission status transitions.

```mermaid
sequenceDiagram
participant Client as "Volunteer App/Dashboard"
participant API as "Rescue Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant ROUTE as "Routing Service"
Client->>API : POST /api/rescue/claim/{sos_id}?volunteer_id=...
API->>DB : fetch SOS/Volunteer
API->>ROUTE : calculate_route(vols coords -> victim)
ROUTE-->>API : route polyline/distance/time
API->>DB : mark SOS claimed + create RescueMission
API->>WS : broadcast "sos_claimed" + "victim_update"
API-->>Client : mission payload
Client->>API : PATCH /api/rescue/{mission_id}/status
API->>DB : update status + free volunteer if completed/aborted
API->>WS : broadcast "mission_update"
API-->>Client : mission payload
```

**Diagram sources**
- [backend/routers/rescue.py:30-158](file://backend/routers/rescue.py#L30-L158)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)

**Section sources**
- [backend/routers/rescue.py:30-158](file://backend/routers/rescue.py#L30-L158)

### Duplicate Rescue Prevention Logic
A guard against simultaneous claims ensures data consistency.

```mermaid
flowchart TD
Start(["Claim Request"]) --> FetchSOS["Fetch SOS by ID"]
FetchSOS --> Exists{"Exists?"}
Exists --> |No| NotFound["HTTP 404"]
Exists --> |Yes| CheckStatus["Check SOS.status"]
CheckStatus --> IsFree{"status in ['claimed','resolved']?"}
IsFree --> |Yes| Conflict["HTTP 409 Duplicate Prevention"]
IsFree --> |No| Proceed["Proceed to claim"]
Conflict --> End(["Exit"])
NotFound --> End
Proceed --> End
```

**Diagram sources**
- [backend/routers/rescue.py:36-44](file://backend/routers/rescue.py#L36-L44)

**Section sources**
- [backend/routers/rescue.py:36-44](file://backend/routers/rescue.py#L36-L44)

### Database Schema and Relationships
Core entities and their relationships.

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
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "rescue_missions"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "rescue_missions"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

## Dependency Analysis
- Backend runtime and libraries are declared in requirements.
- Environment variables configure database, routing, SMS, and demo mode.
- Docker Compose provisions PostGIS and the backend service.

```mermaid
graph LR
REQ["requirements.txt"] --> APP["backend/main.py"]
CFG["backend/config.py"] --> APP
DC["docker-compose.yml"] --> APP
APP --> DB["PostgreSQL/SQLite"]
APP --> OSRM["OSRM"]
APP --> TW["Twilio"]
```

**Diagram sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [docker-compose.yml:30-42](file://docker-compose.yml#L30-L42)

**Section sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)
- [docker-compose.yml:30-42](file://docker-compose.yml#L30-L42)

## Performance Considerations
- Asynchronous I/O: Use of async SQLAlchemy and FastAPI minimizes blocking during I/O-bound operations.
- Background tasks: Non-blocking translation and SMS confirmations prevent request latency.
- Route recalculation: On-demand recalculations reduce unnecessary compute; cache route data per SOS/mission.
- Database migrations: Safe column additions avoid downtime and preserve data integrity.
- Caching and broadcasting: WebSocket hub reduces polling overhead for dashboards.

[No sources needed since this section provides general guidance]

## Testing Strategies
- Unit tests
  - Model validation and serialization: Validate to_dict and to_dict_slim outputs for SOS, Volunteer, and RescueMission.
  - Service functions: Mock external providers (routing, translation, SMS) to assert behavior deterministically.
  - Router endpoints: Test happy paths, error conditions (404/409), and side effects (broadcasts).
- Integration tests
  - End-to-end SOS submission pipeline: Verify severity classification, priority scoring, and WebSocket emissions.
  - Rescue lifecycle: Claim, live tracking updates, and status transitions with route recalculations.
  - SMS webhook: Parse incoming messages, create SOS, and alert nearby volunteers.
- End-to-end emergency scenarios
  - Simulate high-volume SOS bursts and verify rate-limiting and graceful degradation.
  - Validate offline-first flows: local storage queue and background sync behavior in victim app.
  - Mesh network readiness: Prepare extension points for Bluetooth/WiFi Direct in future builds.

[No sources needed since this section provides general guidance]

## Contribution Guidelines
- Branching and commits
  - Use feature branches prefixed with feature/, fix/, or chore/.
  - Keep commits small and focused; reference related issues.
- Code review
  - Open pull requests early; include screenshots for UI changes.
  - Ensure new endpoints include docs_url and tags; add analytics endpoints if relevant.
- Issue reporting
  - Provide environment details, steps to reproduce, and expected vs. actual behavior.
- Feature development workflow
  - Add new routers under backend/routers/ and integrate with WebSocket hub.
  - Extend services under backend/services/ and mock external integrations in tests.
  - Update README API reference and demo scenario coverage as needed.

[No sources needed since this section provides general guidance]

## Demo Seeding and Local Development
- Quick start
  - Copy .env.example to .env and run the start script to set up a Python virtual environment, install dependencies, and launch the backend.
- Demo mode
  - On first startup with DEMO_MODE enabled, the system seeds realistic SOS signals and volunteers for demonstration.
- Local database
  - SQLite is default; switch to PostgreSQL using DATABASE_URL and add asyncpg to requirements.
- Docker
  - Use docker-compose to provision PostGIS and the backend service; configure environment variables for Twilio if needed.

**Section sources**
- [README.md:7-27](file://README.md#L7-L27)
- [README.md:171-186](file://README.md#L171-L186)
- [README.md:205-213](file://README.md#L205-L213)
- [start.sh:15-39](file://start.sh#L15-L39)
- [backend/main.py:52-59](file://backend/main.py#L52-L59)
- [backend/config.py:6-19](file://backend/config.py#L6-L19)
- [docker-compose.yml:30-35](file://docker-compose.yml#L30-L35)

## Extending the Platform
- Adding new languages
  - Update SUPPORTED_LANGUAGES in configuration and ensure translation endpoints handle new codes.
  - Extend UI translations and keyword vocabularies for severity classification.
- Integrating additional services
  - Routing: Add new routing provider behind routing_service abstraction.
  - SMS: Implement provider-specific adapters in sms_service and update webhook parsing.
  - AI/ML: Wrap new classifiers in severity_ai and maintain label compatibility.
- Customizing emergency workflows
  - Modify priority_engine calculations and SOS status transitions in routers.
  - Introduce new mission states and enforce constraints in rescue router.

**Section sources**
- [backend/config.py:25-37](file://backend/config.py#L25-L37)
- [backend/routers/sos.py:189-231](file://backend/routers/sos.py#L189-L231)
- [backend/routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

## Code Quality and Documentation Standards
- Naming conventions
  - Modules: snake_case (e.g., severity_ai.py).
  - Classes: PascalCase (e.g., SOSSignal).
  - Variables: snake_case; constants: UPPER_SNAKE_CASE.
- Code style
  - Follow PEP 8; use black/isort for formatting; add type hints.
- Documentation
  - API endpoints: Include descriptive docstrings and Pydantic models.
  - README: Keep API reference and feature matrices up to date.
- Logging and observability
  - Use structured logs; emit meaningful events via WebSocket hub.

[No sources needed since this section provides general guidance]

## Release Procedures
- Pre-release checklist
  - Run unit and integration tests; verify demo seeding and Docker compose.
  - Confirm environment variables for routing, SMS, and database are documented.
- Packaging
  - Build Docker images for backend; tag releases semantically.
- Post-release
  - Update README highlights and changelog entries.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Database connectivity
  - Verify DATABASE_URL and driver availability; ensure asyncpg is present for PostgreSQL.
- Routing failures
  - Confirm OSRM_BASE_URL and profile; check network access to routing service.
- SMS webhook
  - Validate Twilio credentials and webhook URL; inspect TwiML responses and logs.
- WebSocket disconnects
  - Ensure CORS middleware allows connections; verify client-side connection URLs.
- Demo seeding errors
  - Check DEMO_MODE and seed permissions; review logs for exceptions during seeding.

**Section sources**
- [backend/config.py:6-16](file://backend/config.py#L6-L16)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/routers/sos.py:352-406](file://backend/routers/sos.py#L352-L406)
- [backend/main.py:85-91](file://backend/main.py#L85-L91)

## Conclusion
This guide provides a practical roadmap for contributing to ResQnet. By following the setup instructions, understanding the architecture and component interactions, and adhering to testing and quality practices, contributors can confidently extend the platform for humanitarian emergencies while maintaining reliability and accessibility.