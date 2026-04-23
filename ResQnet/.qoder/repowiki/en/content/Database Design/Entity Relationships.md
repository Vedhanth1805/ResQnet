# Entity Relationships

<cite>
**Referenced Files in This Document**
- [sos.py](file://backend/models/sos.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [rescue.py](file://backend/models/rescue.py)
- [database.py](file://backend/database.py)
- [sos_router.py](file://backend/routers/sos.py)
- [volunteer_router.py](file://backend/routers/volunteer.py)
- [rescue_router.py](file://backend/routers/rescue.py)
- [config.py](file://backend/config.py)
- [main.py](file://backend/main.py)
- [seed.py](file://backend/seed.py)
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
This document explains the entity relationship patterns in the ResQnet database design with a focus on SOS signals, volunteers, and rescue missions. It details foreign key relationships, cardinalities, referential integrity, and how these relationships enable the emergency response workflow from SOS creation through volunteer assignment to mission completion. It also covers query patterns, performance considerations, and how the relationships support real-time tracking and broadcasting.

## Project Structure
The ResQnet backend organizes models, routers, and services around three core entities:
- SOSSignal: Represents an emergency call with severity, priority, and optional voice transcripts.
- Volunteer: Represents a responder with location, specialty, and availability.
- RescueMission: Represents the assignment of a volunteer to a specific SOS, capturing mission status and route metadata.

```mermaid
graph TB
subgraph "Models"
SOS["SOSSignal<br/>Table: sos_signals"]
VOL["Volunteer<br/>Table: volunteers"]
MISSION["RescueMission<br/>Table: rescue_missions"]
end
subgraph "Routers"
SOS_R["SOS Router"]
VOL_R["Volunteer Router"]
MISSION_R["Rescue Router"]
end
SOS --> |"volunteer_id FK"| VOL
MISSION --> |"sos_id FK"| SOS
MISSION --> |"volunteer_id FK"| VOL
SOS_R --> SOS
VOL_R --> VOL
MISSION_R --> MISSION
```

**Diagram sources**
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos_router.py:1-407](file://backend/routers/sos.py#L1-L407)
- [volunteer_router.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [rescue_router.py:1-281](file://backend/routers/rescue.py#L1-L281)

**Section sources**
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [main.py:94-98](file://backend/main.py#L94-L98)

## Core Components
- SOSSignal: Central emergency entity with fields for location, severity, priority, status, and optional voice transcripts. It maintains a foreign key to a Volunteer (who claimed it) and exposes relationships to both Volunteer and RescueMission.
- Volunteer: Responder entity with location, specialty, and availability flags. It maintains relationships to both SOSSignal (claimed SOS) and RescueMission.
- RescueMission: Assignment entity linking SOS signals to volunteers, with status tracking and route metadata. It maintains bidirectional relationships to both SOSSignal and Volunteer.

Key relationship definitions:
- SOSSignal has a foreign key to Volunteer (one-to-many from Volunteer to SOSSignal).
- RescueMission has foreign keys to both SOSSignal and Volunteer (many-to-one to each).
- Back-populated relationships are defined on both sides to enable ORM traversal.

**Section sources**
- [sos.py:29-41](file://backend/models/sos.py#L29-L41)
- [volunteer.py:27-28](file://backend/models/volunteer.py#L27-L28)
- [rescue.py:12-25](file://backend/models/rescue.py#L12-L25)

## Architecture Overview
The ResQnet architecture integrates asynchronous SQLAlchemy ORM with FastAPI routers to support real-time emergency workflows:
- SOS creation triggers severity classification, priority scoring, and broadcasting.
- Volunteers claim SOS signals, creating a RescueMission and updating SOS and Volunteer states.
- Live tracking updates routes and ETA, broadcasting updates to victims and dashboards.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant SOS_R as "SOS Router"
participant DB as "Database Session"
participant VOL_R as "Volunteer Router"
participant MISSION_R as "Rescue Router"
Client->>SOS_R : POST /api/sos (submit SOS)
SOS_R->>DB : Create SOSSignal
SOS_R->>DB : Commit + refresh
SOS_R->>DB : Compute priority score
SOS_R-->>Client : SOS payload
Client->>MISSION_R : POST /api/rescue/claim/{sos_id}
MISSION_R->>DB : Get SOSSignal + Volunteer
MISSION_R->>DB : Create RescueMission
MISSION_R->>DB : Update SOSSignal.status + volunteer_id
MISSION_R->>DB : Update Volunteer.is_on_mission
MISSION_R-->>Client : Mission payload
Client->>MISSION_R : PATCH /api/rescue/{mission_id}/status
MISSION_R->>DB : Update mission status
MISSION_R->>DB : Update Volunteer.is_on_mission
MISSION_R->>DB : Update SOSSignal.status
MISSION_R-->>Client : Updated mission
```

**Diagram sources**
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue_router.py:127-158](file://backend/routers/rescue.py#L127-L158)

## Detailed Component Analysis

### SOSSignal Entity
SOSSignal encapsulates emergency events and links to volunteers and missions:
- Foreign key to Volunteer via volunteer_id.
- Relationships:
  - volunteer: back-populated to Volunteer.claimed_sos.
  - rescue_missions: back-populated to RescueMission.sos_signal.
- Additional fields include location, severity, priority score, status, and optional voice transcripts and route metadata.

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
+bool is_crowd_reported
+bool is_auto_triggered
+text voice_note_b64
+text voice_transcript
+text voice_transcript_en
+text route_polyline
+int eta_seconds
+int distance_meters
+datetime created_at
+datetime updated_at
+int volunteer_id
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
+text route_polyline
+int eta_seconds
+int distance_meters
}
SOSSignal --> Volunteer : "volunteer_id FK"
SOSSignal --> RescueMission : "back_populates"
Volunteer --> SOSSignal : "back_populates"
Volunteer --> RescueMission : "back_populates"
RescueMission --> SOSSignal : "back_populates"
RescueMission --> Volunteer : "back_populates"
```

**Diagram sources**
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

**Section sources**
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)

### Volunteer Entity
Volunteer represents responders with location and availability:
- Relationships:
  - claimed_sos: back-populated to SOSSignal.volunteer.
  - rescue_missions: back-populated to RescueMission.volunteer.
- Fields include personal info, specialty, and live tracking fields.

**Section sources**
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)

### RescueMission Entity
RescueMission captures the assignment of a volunteer to an SOS:
- Foreign keys to both SOSSignal and Volunteer.
- Status lifecycle: en_route, on_scene, completed, aborted.
- Route metadata and timestamps for tracking.

**Section sources**
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

### Relationship Cardinalities and Referential Integrity
- SOSSignal to Volunteer:
  - Many-to-one: Multiple SOS signals can be claimed by one volunteer.
  - Referential integrity: volunteer_id references volunteers.id.
- RescueMission to SOSSignal and Volunteer:
  - Many-to-one to both: Each mission links exactly one SOS and one volunteer.
  - Referential integrity: sos_id references sos_signals.id; volunteer_id references volunteers.id.
- Back-populated relationships:
  - SOSSignal rescue_missions and volunteer.
  - Volunteer claimed_sos and rescue_missions.
  - RescueMission sos_signal and volunteer.

Cascade behaviors:
- No explicit cascade options are defined in the models. Operations affecting parent records (e.g., deleting a Volunteer or SOSSignal) will require careful handling to avoid constraint violations. The routers enforce business rules (e.g., preventing duplicate claims) rather than relying on database cascades.

**Section sources**
- [sos.py:29-41](file://backend/models/sos.py#L29-L41)
- [volunteer.py:27-28](file://backend/models/volunteer.py#L27-L28)
- [rescue.py:12-25](file://backend/models/rescue.py#L12-L25)

### Emergency Workflow Through Relationships
- SOS creation: Router computes severity and priority, persists SOSSignal, and broadcasts updates.
- Volunteer claim: Router validates SOS status, marks SOS as claimed, sets volunteer_id, and creates a RescueMission.
- Mission lifecycle: Router updates mission status, frees volunteer, and resolves/reopens SOS accordingly.
- Real-time tracking: Router recalculates routes and updates SOS and mission route metadata.

```mermaid
flowchart TD
Start(["SOS Created"]) --> Claim["Volunteer Claims SOS"]
Claim --> CreateMission["Create RescueMission"]
CreateMission --> UpdateSOS["Update SOS status + volunteer_id"]
UpdateSOS --> UpdateVolunteer["Set volunteer.is_on_mission = true"]
UpdateVolunteer --> LiveTracking["Periodic Location Updates"]
LiveTracking --> RecalcRoute["Recalculate Route + ETA"]
RecalcRoute --> Broadcast["Broadcast Updates"]
Broadcast --> CompleteOrAbort["Complete or Abort Mission"]
CompleteOrAbort --> FreeVolunteer["Set volunteer.is_on_mission = false"]
FreeVolunteer --> ResolveSOS["Resolve SOS (or reopen if aborted)"]
ResolveSOS --> End(["Workflow Complete"])
```

**Diagram sources**
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue_router.py:127-158](file://backend/routers/rescue.py#L127-L158)

**Section sources**
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue_router.py:127-158](file://backend/routers/rescue.py#L127-L158)

### Query Patterns Enabled by Relationships
- List SOS by status and priority:
  - Filter by status and order by priority_score.
- Retrieve SOS with related data:
  - Access volunteer and rescue_missions via relationships.
- Find active missions:
  - Filter RescueMission by status in en_route/on_scene.
- Locate nearby active volunteers:
  - Filter Volunteer by is_active and optional proximity.
- Track SOS:
  - Join SOS with Volunteer and active RescueMission to compute route and ETA.

These patterns leverage relationships to minimize joins and enable efficient filtering and sorting.

**Section sources**
- [sos_router.py:148-161](file://backend/routers/sos.py#L148-L161)
- [rescue_router.py:161-169](file://backend/routers/rescue.py#L161-L169)
- [sos_router.py:234-292](file://backend/routers/sos.py#L234-L292)
- [volunteer_router.py:59-63](file://backend/routers/volunteer.py#L59-L63)

### Performance Considerations for Relationship-Based Filtering and Sorting
- Indexes:
  - Primary keys are indexed by SQLAlchemy declarative base.
  - Consider adding indexes on frequently filtered/sorted columns: SOSSignal.status, SOSSignal.priority_score, Volunteer.is_active, RescueMission.status.
- Relationship loading:
  - Use joined eager loading for frequently accessed related data (e.g., SOS with volunteer and active mission) to reduce N+1 queries.
  - Lazy loading is suitable for optional or rarely accessed relationships.
- Query optimization:
  - Limit result sets and paginate where appropriate.
  - Use selective field selection (e.g., slim SOS payloads) to reduce payload sizes.
- Asynchronous sessions:
  - Leverage async sessions to handle concurrent requests efficiently.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The routers depend on models to construct queries and enforce business rules. The database module initializes the engine and metadata. Configuration controls runtime behavior (e.g., database URL, routing service base URL).

```mermaid
graph LR
CONF["config.py"]
DB["database.py"]
MAIN["main.py"]
SOS_M["models/sos.py"]
VOL_M["models/volunteer.py"]
MISSION_M["models/rescue.py"]
SOS_R["routers/sos.py"]
VOL_R["routers/volunteer.py"]
MISSION_R["routers/rescue.py"]
CONF --> DB
DB --> MAIN
MAIN --> SOS_R
MAIN --> VOL_R
MAIN --> MISSION_R
SOS_R --> SOS_M
VOL_R --> VOL_M
MISSION_R --> MISSION_M
SOS_R --> VOL_M
SOS_R --> MISSION_M
VOL_R --> VOL_M
MISSION_R --> VOL_M
MISSION_R --> SOS_M
```

**Diagram sources**
- [config.py:6-10](file://backend/config.py#L6-L10)
- [database.py:16-22](file://backend/database.py#L16-L22)
- [main.py:94-98](file://backend/main.py#L94-L98)
- [sos.py:1-5](file://backend/models/sos.py#L1-L5)
- [volunteer.py:1-5](file://backend/models/volunteer.py#L1-L5)
- [rescue.py:1-5](file://backend/models/rescue.py#L1-L5)
- [sos_router.py:17-22](file://backend/routers/sos.py#L17-L22)
- [volunteer_router.py:13-15](file://backend/routers/volunteer.py#L13-L15)
- [rescue_router.py:15-20](file://backend/routers/rescue.py#L15-L20)

**Section sources**
- [config.py:6-10](file://backend/config.py#L6-L10)
- [database.py:16-22](file://backend/database.py#L16-L22)
- [main.py:94-98](file://backend/main.py#L94-L98)

## Performance Considerations
- Database initialization and migrations:
  - Engine configured for async SQLite or PostgreSQL; safe column additions prevent data loss.
- Router-level optimizations:
  - Use filters and ordering to limit result sets.
  - Broadcast updates via WebSockets to avoid repeated polling.
- Relationship traversal:
  - Prefer joined eager loading for frequently accessed related entities to avoid N+1 selects.
- Background tasks:
  - Offload translation and non-critical processing to background tasks to keep request latency low.

**Section sources**
- [database.py:33-56](file://backend/database.py#L33-L56)
- [sos_router.py:148-161](file://backend/routers/sos.py#L148-L161)
- [rescue_router.py:161-169](file://backend/routers/rescue.py#L161-L169)

## Troubleshooting Guide
- Duplicate claims:
  - Router prevents claiming an already claimed or resolved SOS.
- Missing SOS or volunteer:
  - Routers return 404 errors when entities are not found.
- Mission status transitions:
  - Router enforces valid status transitions and updates related entities (volunteer and SOS) accordingly.
- Route calculation failures:
  - Routers handle routing service unavailability gracefully and return appropriate HTTP errors.

**Section sources**
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue_router.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [sos_router.py:234-292](file://backend/routers/sos.py#L234-L292)

## Conclusion
The ResQnet entity relationships form a cohesive foundation for emergency response workflows. SOSSignal links to Volunteer via a foreign key and to RescueMission via bidirectional relationships. RescueMission anchors SOS-Volunteer assignments with status tracking and route metadata. Together, these relationships enable efficient querying, real-time tracking, and robust business logic enforcement across SOS creation, volunteer claiming, and mission lifecycle management.