# Project Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)
- [frontend/volunteer-dashboard/index.html](file://frontend/volunteer-dashboard/index.html)
- [frontend/mobile/index.html](file://frontend/mobile/index.html)
- [docker-compose.yml](file://docker-compose.yml)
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
ResQNet is an AI-powered, offline-first emergency coordination platform designed to operate even when internet connectivity is unavailable. It unifies SOS signals, rescue missions, and volunteer coordination into a cohesive workflow, enabling rapid response during disasters. The system integrates:
- Geospatial intelligence for clustering and risk zone prediction
- Real-time communication via WebSocket for live dashboards and victim tracking
- AI-driven severity classification and priority scoring
- Multi-language support for both UI and voice/SMS interactions
- Offline-first mobile experiences with background sync and fallback pathways

Stakeholders can understand ResQNet as a unified command-and-control system that turns distress signals into actionable rescue missions, while developers can leverage a modular backend built on FastAPI and a set of purpose-built frontend applications.

## Project Structure
The repository is organized into a backend (FastAPI + SQLAlchemy) and multiple frontend applications, plus orchestration via Docker Compose.

```mermaid
graph TB
subgraph "Backend"
A["FastAPI App<br/>backend/main.py"]
B["Config<br/>backend/config.py"]
C["Database<br/>backend/database.py"]
D["Models<br/>models/*.py"]
E["Routers<br/>routers/*.py"]
F["Services<br/>services/*.py"]
end
subgraph "Frontend"
G["Victim App<br/>frontend/victim-app/index.html"]
H["Volunteer Dashboard<br/>frontend/volunteer-dashboard/index.html"]
I["Mobile Helper<br/>frontend/mobile/index.html"]
end
subgraph "Orchestration"
J["Docker Compose<br/>docker-compose.yml"]
end
A --> E
A --> F
E --> D
F --> D
A --> B
A --> C
G --> A
H --> A
I --> A
J --> A
J --> C
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/database.py:1-57](file://backend/database.py#L1-L57)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

**Section sources**
- [README.md:30-45](file://README.md#L30-L45)
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [docker-compose.yml:1-46](file://docker-compose.yml#L1-L46)

## Core Components
- Backend API (FastAPI): Provides REST endpoints for SOS, rescue missions, volunteers, analytics, and WebSocket hub. It mounts multiple frontend apps and exposes Swagger/OpenAPI docs.
- Data Models: Define SOS signals, rescue missions, and volunteers with geospatial and operational fields.
- Services:
  - Severity AI: Keyword-based multilingual severity classification.
  - Priority Engine: Composite scoring combining severity, time decay, proximity, and risk zone.
  - Clustering: DBSCAN-based spatial clustering and risk zone prediction.
  - Routing: Route calculation and ETA updates for live tracking.
  - SMS: Twilio integration for SMS-based SOS ingestion and alerts.
- Frontends:
  - Victim App: Offline-first PWA with SOS, voice recording, and tracking.
  - Volunteer Dashboard: Command center with map, heatmap, and mission controls.
  - Mobile Helper: Companion interface for helpers to report and track SOS.

**Section sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)

## Architecture Overview
ResQNet’s architecture blends a FastAPI backend with multiple frontends and a PostGIS-backed database. The backend orchestrates SOS ingestion, AI scoring, real-time broadcasting, and mission lifecycle management. Frontends consume APIs and WebSocket events to deliver responsive emergency workflows.

```mermaid
graph TB
subgraph "Clients"
VA["Victim App"]
VD["Volunteer Dashboard"]
MH["Mobile Helper"]
end
subgraph "Backend"
API["FastAPI App"]
WS["WebSocket Hub"]
DB["PostGIS Database"]
S1["Severity AI"]
S2["Priority Engine"]
S3["Clustering"]
S4["Routing"]
S5["SMS Service"]
end
VA --> API
VD --> API
MH --> API
API --> S1
API --> S2
API --> S3
API --> S4
API --> S5
API --> DB
API --> WS
WS --> VD
WS --> VA
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-89](file://backend/routers/volunteer.py#L41-L89)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/database.py:33-45](file://backend/database.py#L33-L45)

## Detailed Component Analysis

### SOS Signal Lifecycle
End-to-end SOS handling integrates severity classification, priority scoring, real-time broadcasting, and optional SMS confirmation. The flow below maps the SOS submission process to downstream actions.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant API as "SOS Router"
participant AI as "Severity AI"
participant PRI as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant SMS as "SMS Service"
Victim->>API : "POST /api/sos/"
API->>AI : "classify(message)"
AI-->>API : "SeverityResult"
API->>DB : "Create SOSSignal"
API->>PRI : "calculate(priority components)"
PRI-->>API : "priority_score"
API->>DB : "Update SOS with priority"
API->>WS : "Broadcast new_sos"
alt "Phone provided"
API->>SMS : "send_sos_confirmation()"
end
API-->>Victim : "SOS payload"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/routers/sos.py:131-140](file://backend/routers/sos.py#L131-L140)

**Section sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)

### Rescue Mission Workflow
Volunteer claim and live tracking updates demonstrate real-time coordination and duplicate prevention.

```mermaid
sequenceDiagram
participant Dash as "Volunteer Dashboard"
participant API as "Rescue Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant RT as "Routing Service"
Dash->>API : "POST /api/rescue/claim/{sos_id}"
API->>DB : "Validate SOS status"
API->>RT : "calculate_route(vols->SOS)"
RT-->>API : "Route data"
API->>DB : "Mark SOS claimed, create RescueMission"
API->>WS : "Broadcast sos_claimed + victim_update"
loop "Live updates"
API->>DB : "Update volunteer location"
API->>RT : "Recalculate route"
API->>WS : "Broadcast victim_update"
end
Dash->>API : "PATCH /api/rescue/{mission_id}/status"
API->>DB : "Update mission + SOS status"
API->>WS : "Broadcast mission_update"
```

**Diagram sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/rescue.py:172-240](file://backend/routers/rescue.py#L172-L240)
- [backend/routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/rescue.py:172-240](file://backend/routers/rescue.py#L172-L240)

### Data Model Relationships
The SOS, RescueMission, and Volunteer entities define the core domain model for emergency coordination.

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
+float priority_score
+bool is_crowd_reported
+bool is_auto_triggered
+string route_polyline
+int eta_seconds
+int distance_meters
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
class Volunteer {
+int id
+string name
+float latitude
+float longitude
+string phone
+string specialty
+bool is_active
+bool is_on_mission
+float heading
+float speed
}
SOSSignal "1" <-- "0..*" RescueMission : "back_populates"
Volunteer "1" <-- "0..*" RescueMission : "back_populates"
Volunteer "1" <-- "0..*" SOSSignal : "back_populates"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)

### AI and Analytics Pipeline
The AI pipeline computes severity and priority, while clustering and risk zone prediction inform resource allocation and situational awareness.

```mermaid
flowchart TD
Start(["Incoming SOS"]) --> Classify["Severity AI<br/>Keyword-based classification"]
Classify --> Priority["Priority Engine<br/>Weighted scoring"]
Priority --> Broadcast["WebSocket Broadcast"]
Broadcast --> Dashboard["Volunteer Dashboard"]
Start --> Cluster["Clustering Service<br/>DBSCAN + Heatmap"]
Start --> Risk["Risk Zone Prediction<br/>Grid density analysis"]
Cluster --> Dashboard
Risk --> Dashboard
Dashboard --> Action["Volunteer Claims & Live Tracking"]
```

**Diagram sources**
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/routers/sos.py:131-136](file://backend/routers/sos.py#L131-L136)

**Section sources**
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)

### Frontend Applications Overview
- Victim App: One-tap SOS, voice recording, offline queueing, and tracking.
- Volunteer Dashboard: Live feed, map with heatmap/risk zones, and mission controls.
- Mobile Helper: Companion interface for helpers to report SOS and track progress.

```mermaid
graph LR
VA["Victim App<br/>frontend/victim-app/index.html"] --> API["FastAPI Backend"]
VD["Volunteer Dashboard<br/>frontend/volunteer-dashboard/index.html"] --> API
MH["Mobile Helper<br/>frontend/mobile/index.html"] --> API
API --> WS["WebSocket Events"]
API --> DB["PostGIS Database"]
```

**Diagram sources**
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [backend/main.py:101-111](file://backend/main.py#L101-L111)

**Section sources**
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)

## Dependency Analysis
The backend composes routers, services, and models to implement SOS, rescue, and analytics workflows. The database supports asynchronous sessions and safe migrations. Docker Compose provisions PostGIS and the backend service.

```mermaid
graph TB
CFG["Config<br/>backend/config.py"] --> APP["App<br/>backend/main.py"]
DB["Database<br/>backend/database.py"] --> MODELS["Models<br/>models/*.py"]
R_SOS["SOS Router<br/>routers/sos.py"] --> MODELS
R_RES["Rescue Router<br/>routers/rescue.py"] --> MODELS
R_VOL["Volunteer Router<br/>routers/volunteer.py"] --> MODELS
SVC_AI["Severity AI<br/>services/severity_ai.py"] --> R_SOS
SVC_PRI["Priority Engine<br/>services/priority_engine.py"] --> R_SOS
SVC_CLU["Clustering<br/>services/clustering.py"] --> R_SOS
APP --> R_SOS
APP --> R_RES
APP --> R_VOL
APP --> DB
COMPOSE["docker-compose.yml"] --> APP
COMPOSE --> DB
```

**Diagram sources**
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/main.py:13-19](file://backend/main.py#L13-L19)
- [backend/database.py:16-31](file://backend/database.py#L16-L31)
- [backend/routers/sos.py:17-22](file://backend/routers/sos.py#L17-L22)
- [backend/routers/rescue.py:15-21](file://backend/routers/rescue.py#L15-L21)
- [backend/routers/volunteer.py:13-16](file://backend/routers/volunteer.py#L13-L16)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-128)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-164)
- [docker-compose.yml:22-42](file://docker-compose.yml#L22-L42)

**Section sources**
- [backend/main.py:13-19](file://backend/main.py#L13-L19)
- [backend/database.py:16-31](file://backend/database.py#L16-L31)
- [docker-compose.yml:22-42](file://docker-compose.yml#L22-L42)

## Performance Considerations
- Asynchronous database operations reduce latency under load.
- Lightweight priority scoring avoids heavy ML inference in the hot path; replace with a trained model as needed.
- DBSCAN clustering is efficient for moderate datasets; consider spatial indexing and grid partitioning for larger deployments.
- WebSocket broadcasting minimizes polling overhead for live dashboards.
- Background tasks handle non-critical work (translation) to keep request paths fast.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Health checks: Verify backend and database containers are healthy via Docker Compose.
- Database URL: Ensure DATABASE_URL matches the environment and driver availability.
- Demo mode: On first run, demo data seeds realistic SOS and volunteers for immediate testing.
- SMS webhook: Confirm Twilio credentials and webhook URL alignment with deployment.

**Section sources**
- [docker-compose.yml:16-20](file://docker-compose.yml#L16-L20)
- [backend/config.py:6-16](file://backend/config.py#L6-L16)
- [backend/main.py:52-60](file://backend/main.py#L52-L60)
- [README.md:190-202](file://README.md#L190-L202)

## Conclusion
ResQNet delivers a robust, offline-first emergency response platform that connects victims, volunteers, and command centers through AI-powered insights and real-time coordination. Its modular backend and purpose-built frontends enable scalable deployment in disaster scenarios, while multilingual support and fallback mechanisms ensure accessibility and resilience.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Practical Examples
- Submitting an SOS: Use the Victim App to send a location-enabled SOS. The backend classifies severity, computes priority, and broadcasts updates to dashboards.
- Claiming a rescue: A volunteer claims an SOS via the dashboard; the system prevents duplicates and calculates live route/ETA.
- SMS fallback: Text a supported format to the Twilio number; the backend converts it to an SOS and alerts nearby responders.

**Section sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [README.md:190-202](file://README.md#L190-L202)

### Multi-language Support
- UI languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, Urdu, Marathi, French, Arabic.
- Voice SOS: Supports multiple locales; transcripts are translated to English for cross-language coordination.

**Section sources**
- [backend/config.py:25-37](file://backend/config.py#L25-L37)
- [frontend/victim-app/index.html:47-55](file://frontend/victim-app/index.html#L47-L55)
- [backend/routers/sos.py:57-87](file://backend/routers/sos.py#L57-L87)