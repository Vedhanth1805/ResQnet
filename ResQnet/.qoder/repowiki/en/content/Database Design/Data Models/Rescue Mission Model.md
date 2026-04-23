# Rescue Mission Model

<cite>
**Referenced Files in This Document**
- [rescue.py](file://backend/models/rescue.py)
- [sos.py](file://backend/models/sos.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [rescue.py](file://backend/routers/rescue.py)
- [analytics.py](file://backend/routers/analytics.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [database.py](file://backend/database.py)
- [config.py](file://backend/config.py)
- [main.py](file://backend/main.py)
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
This document provides comprehensive data model documentation for the RescueMission model that manages emergency response assignments in ResQnet. It covers field definitions, bidirectional relationships with SOSSignal and Volunteer, lifecycle management, mission metadata, resource allocation tracking, progress monitoring, and operational workflows. It also documents business rules for mission prioritization, volunteer capacity constraints, geographic enforcement, escalation procedures, analytics, and audit trail maintenance.

## Project Structure
The ResQnet backend organizes models, routers, services, and configuration under the backend directory. The RescueMission model resides in the models package alongside SOSSignal and Volunteer. Operational endpoints for rescue missions are implemented in the rescue router, while analytics endpoints are provided by the analytics router. Priority scoring and routing services support mission lifecycle decisions and real-time tracking.

```mermaid
graph TB
subgraph "Models"
RM["RescueMission<br/>backend/models/rescue.py"]
SOS["SOSSignal<br/>backend/models/sos.py"]
VOL["Volunteer<br/>backend/models/volunteer.py"]
end
subgraph "Routers"
RESCUE_RT["Rescue Router<br/>backend/routers/rescue.py"]
ANALYTICS_RT["Analytics Router<br/>backend/routers/analytics.py"]
end
subgraph "Services"
PRI_ENG["Priority Engine<br/>backend/services/priority_engine.py"]
ROUTE_SVC["Routing Service<br/>backend/services/routing_service.py"]
end
subgraph "Infrastructure"
DB["Database<br/>backend/database.py"]
CFG["Config<br/>backend/config.py"]
MAIN["Main App<br/>backend/main.py"]
end
RM --> SOS
RM --> VOL
RESCUE_RT --> RM
RESCUE_RT --> SOS
RESCUE_RT --> VOL
RESCUE_RT --> ROUTE_SVC
ANALYTICS_RT --> RM
ANALYTICS_RT --> SOS
ANALYTICS_RT --> VOL
PRI_ENG --> SOS
DB --> RM
DB --> SOS
DB --> VOL
CFG --> ROUTE_SVC
MAIN --> RESCUE_RT
MAIN --> ANALYTICS_RT
```

**Diagram sources**
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [priority_engine.py:99-127](file://backend/services/priority_engine.py#L99-L127)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [database.py:33-56](file://backend/database.py#L33-L56)
- [config.py:6-10](file://backend/config.py#L6-L10)
- [main.py:94-98](file://backend/main.py#L94-L98)

**Section sources**
- [main.py:94-98](file://backend/main.py#L94-L98)
- [database.py:33-56](file://backend/database.py#L33-L56)

## Core Components
This section defines the RescueMission data model and its relationships with SOSSignal and Volunteer, along with the operational endpoints that manage mission lifecycle.

- RescueMission fields:
  - Identifier and foreign keys: id, sos_id, volunteer_id
  - Status tracking: status with default value en_route
  - Notes: notes with default empty string
  - Timestamps: claimed_at defaulting to UTC now; completed_at nullable
  - Route tracking: route_polyline (Text), eta_seconds (Integer), distance_meters (Integer)
  - Relationships: sos_signal (back_populates "rescue_missions"), volunteer (back_populates "rescue_missions")

- Bidirectional relationships:
  - RescueMission sos_id references SOSSignal.id
  - RescueMission volunteer_id references Volunteer.id
  - SOSSignal has a rescue_missions relationship back to RescueMission
  - Volunteer has a rescue_missions relationship back to RescueMission

- Operational endpoints:
  - Claim rescue: creates a RescueMission, marks SOS as claimed, updates volunteer availability, broadcasts route data
  - Update mission status: transitions status and handles completion/cancellation side effects
  - Update mission location: periodically updates volunteer position and recalculates ETA
  - Active missions listing: filters missions by en_route/on_scene statuses

**Section sources**
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [rescue.py:161-169](file://backend/routers/rescue.py#L161-L169)

## Architecture Overview
The RescueMission model participates in a triadic relationship with SOSSignal and Volunteer. The rescue router orchestrates mission lifecycle events, integrates with the routing service for ETA and route calculation, and broadcasts updates to clients. Analytics endpoints provide system-wide insights and coverage metrics.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant RescueRT as "Rescue Router"
participant DB as "Database Session"
participant SOS as "SOSSignal"
participant VOL as "Volunteer"
participant ROUTE as "Routing Service"
participant WS as "WebSocket Manager"
Client->>RescueRT : POST /api/rescue/claim/{sos_id}
RescueRT->>DB : Load SOS and Volunteer
DB-->>RescueRT : SOS, Volunteer
alt Volunteer has location
RescueRT->>ROUTE : calculate_route(vols_lat, vols_lon, sos_lat, sos_lon)
ROUTE-->>RescueRT : RouteResult
RescueRT->>SOS : Update route_polyline, eta_seconds, distance_meters
end
RescueRT->>SOS : status="claimed", volunteer_id
RescueRT->>VOL : is_on_mission=True
RescueRT->>DB : Create RescueMission with status=en_route
DB-->>RescueRT : Mission persisted
RescueRT->>WS : Broadcast sos_claimed and victim_update
RescueRT-->>Client : Mission JSON
```

**Diagram sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

**Section sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)

## Detailed Component Analysis

### Data Model: RescueMission
The RescueMission entity encapsulates the operational assignment of a volunteer to a specific SOS signal. It tracks mission status, progress metadata, and timestamps for lifecycle auditing.

```mermaid
classDiagram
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
+to_dict() dict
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
+text route_polyline
+int eta_seconds
+int distance_meters
+datetime created_at
+datetime updated_at
+to_dict() dict
+to_dict_slim() dict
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
+to_dict() dict
}
RescueMission --> SOSSignal : "sos_id -> sos_signals.id"
RescueMission --> Volunteer : "volunteer_id -> volunteers.id"
SOSSignal --> RescueMission : "rescue_missions"
Volunteer --> RescueMission : "rescue_missions"
```

**Diagram sources**
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)

**Section sources**
- [rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)

### Mission Lifecycle Management
The rescue router implements the mission lifecycle with explicit status transitions and cascading side effects.

```mermaid
flowchart TD
Start(["Claim Rescue"]) --> ValidateSOS["Load SOS and check status"]
ValidateSOS --> SOSActive{"SOS active?"}
SOSActive --> |No| Conflict["Raise conflict: SOS already claimed/resolved"]
SOSActive --> |Yes| LoadVolunteer["Load Volunteer"]
LoadVolunteer --> HasLocation{"Volunteer has location?"}
HasLocation --> |Yes| CalcRoute["Call Routing Service"]
CalcRoute --> UpdateSOS["Update SOS route fields"]
HasLocation --> |No| SkipRoute["Skip route calculation"]
UpdateSOS --> MarkSOS["Set SOS status='claimed', set volunteer_id"]
SkipRoute --> MarkSOS
MarkSOS --> SetVolOnMission["Set volunteer.is_on_mission=True"]
SetVolOnMission --> CreateMission["Create RescueMission with status='en_route'"]
CreateMission --> Broadcast["Broadcast sos_claimed and victim_update"]
Broadcast --> Done(["Return Mission JSON"])
subgraph "Status Update"
SStart(["Update Status"]) --> LoadMission["Load Mission"]
LoadMission --> SetStatus["Set mission.status and notes"]
SetStatus --> CompletedOrAborted{"Completed or Aborted?"}
CompletedOrAborted --> |Yes| SetCompleteTime["Set completed_at"]
SetCompleteTime --> FreeVolunteer["Set volunteer.is_on_mission=False"]
FreeVolunteer --> ResolveSOS["Resolve SOS if completed, else reactivate"]
ResolveSOS --> SBroadcast["Broadcast mission_update"]
CompletedOrAborted --> |No| SBroadcast
SBroadcast --> SDone(["Return Mission JSON"])
end
```

**Diagram sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

**Section sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

### Field Specifications and Business Rules
- Status values: en_route, on_scene, completed, aborted
- Creation timestamp: claimed_at defaults to UTC now
- Completion timestamp: completed_at is set upon completion or cancellation
- Route tracking: route_polyline, eta_seconds, distance_meters are populated during claim and updated via periodic location updates
- Notes: free-text field for operational commentary
- SOS association: sos_id links to SOSSignal.id; SOS status transitions to claimed upon mission creation
- Volunteer association: volunteer_id links to Volunteer.id; volunteer.is_on_mission toggles on claim and completion/cancellation
- Duplicate prevention: SOS status must be active to claim; claimed/resolved SOS cannot be re-claimed

**Section sources**
- [rescue.py:14-17](file://backend/models/rescue.py#L14-L17)
- [rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [rescue.py:73-75](file://backend/routers/rescue.py#L73-L75)
- [rescue.py:140-150](file://backend/routers/rescue.py#L140-L150)

### Mission Metadata, Resource Allocation, and Progress Monitoring
- Metadata: SOS coordinates, severity, priority_score, language, phone, voice transcripts, crowd/auto-trigger flags
- Resource allocation: volunteer specialty, availability, and on-mission state
- Progress monitoring: route_polyline, eta_seconds, distance_meters; formatted ETA and distance helpers
- Coverage metrics: analytics router computes total volunteers, available volunteers, on-mission count, and average response distance

**Section sources**
- [sos.py:11-38](file://backend/models/sos.py#L11-L38)
- [volunteer.py:11-25](file://backend/models/volunteer.py#L11-L25)
- [analytics.py:81-122](file://backend/routers/analytics.py#L81-L122)
- [routing_service.py:113-134](file://backend/services/routing_service.py#L113-L134)

### Mission Creation Workflows
- Volunteer claims an SOS:
  - Validates SOS status and loads SOS and Volunteer
  - Optionally calculates route if volunteer has location
  - Updates SOS route fields, sets SOS status to claimed, assigns volunteer_id
  - Sets volunteer.is_on_mission=True
  - Creates RescueMission with status=en_route and route metadata
  - Broadcasts sos_claimed and victim_update messages

**Section sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)

### Volunteer Assignment Processes
- Assignment occurs during claim when SOS.status transitions to claimed and volunteer.is_on_mission becomes true
- Route calculation is integrated to provide ETA and distance for victim tracking
- Duplicate prevention ensures each SOS is assigned only once

**Section sources**
- [rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [rescue.py:73-75](file://backend/routers/rescue.py#L73-L75)

### Status Update Patterns
- Supported status values: en_route, on_scene, completed, aborted
- On completion or cancellation:
  - completed_at is set to current UTC time
  - volunteer.is_on_mission is reset to False
  - SOS.status is set to resolved (on completion) or active (on cancellation)
- Broadcasts mission_update to clients

**Section sources**
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

### Mission Completion Procedures
- Transition to completed or aborted triggers:
  - Timestamping of completion
  - Volunteer availability restoration
  - SOS resolution or reactivation
- Real-time updates are broadcast to all clients

**Section sources**
- [rescue.py:140-150](file://backend/routers/rescue.py#L140-L150)

### Mission Analytics and Performance Metrics
- System statistics: counts of SOS, volunteers, and missions grouped by status
- Coverage analysis: total volunteers, available volunteers, on-mission count, active SOS count, average response distance
- Heatmap clustering and risk zones for spatial analytics

**Section sources**
- [analytics.py:125-169](file://backend/routers/analytics.py#L125-L169)
- [analytics.py:81-122](file://backend/routers/analytics.py#L81-L122)
- [analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)

### Audit Trail Maintenance
- Timestamps: RescueMission.claimed_at and completed_at capture lifecycle moments
- SOS timestamps: created_at and updated_at track SOS lifecycle
- Volunteer timestamps: registered_at and last_seen reflect registration and activity
- Real-time broadcasting ensures operational visibility and traceability

**Section sources**
- [rescue.py:16-17](file://backend/models/rescue.py#L16-L17)
- [sos.py:37-38](file://backend/models/sos.py#L37-L38)
- [volunteer.py:24-25](file://backend/models/volunteer.py#L24-L25)
- [rescue.py:94-106](file://backend/routers/rescue.py#L94-L106)

## Dependency Analysis
The RescueMission model depends on SQLAlchemy ORM for persistence and relationships. The rescue router depends on the routing service for ETA and route calculation, and on WebSocket broadcasting for real-time updates. Analytics endpoints depend on models for reporting and clustering services for spatial analytics.

```mermaid
graph TB
RM["RescueMission<br/>models/rescue.py"] --> DB["SQLAlchemy Base<br/>database.py"]
SOS["SOSSignal<br/>models/sos.py"] --> DB
VOL["Volunteer<br/>models/volunteer.py"] --> DB
RESCUE_RT["Rescue Router<br/>routers/rescue.py"] --> RM
RESCUE_RT --> SOS
RESCUE_RT --> VOL
RESCUE_RT --> ROUTE_SVC["Routing Service<br/>services/routing_service.py"]
ANALYTICS_RT["Analytics Router<br/>routers/analytics.py"] --> RM
ANALYTICS_RT --> SOS
ANALYTICS_RT --> VOL
CFG["Config<br/>config.py"] --> ROUTE_SVC
MAIN["Main App<br/>main.py"] --> RESCUE_RT
MAIN --> ANALYTICS_RT
```

**Diagram sources**
- [rescue.py:1-5](file://backend/models/rescue.py#L1-L5)
- [sos.py:1-5](file://backend/models/sos.py#L1-L5)
- [volunteer.py:1-5](file://backend/models/volunteer.py#L1-L5)
- [rescue.py:15-20](file://backend/routers/rescue.py#L15-L20)
- [analytics.py:10-14](file://backend/routers/analytics.py#L10-L14)
- [routing_service.py](file://backend/services/routing_service.py#L12)
- [main.py:94-98](file://backend/main.py#L94-L98)

**Section sources**
- [rescue.py:15-20](file://backend/routers/rescue.py#L15-L20)
- [analytics.py:10-14](file://backend/routers/analytics.py#L10-L14)
- [routing_service.py](file://backend/services/routing_service.py#L12)
- [main.py:94-98](file://backend/main.py#L94-L98)

## Performance Considerations
- Asynchronous database sessions reduce latency and improve throughput for concurrent operations.
- Route calculations are performed asynchronously and cached in SOS and mission records to minimize repeated computations.
- Formatted ETA and distance helpers provide efficient client-side rendering without recomputation.
- Analytics endpoints aggregate counts and distances to provide quick system insights.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- SOS already claimed or resolved: The claim endpoint raises a conflict when attempting to claim an SOS that is not active.
- Mission not found: Status update and location update endpoints return 404 if the mission does not exist.
- Mission not active: Location updates are rejected if the mission is not in en_route or on_scene status.
- Routing failures: The routing service logs warnings and returns None when OSRM returns non-OK responses; fallback logic avoids breaking the mission flow.

**Section sources**
- [rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [rescue.py:133-135](file://backend/routers/rescue.py#L133-L135)
- [rescue.py:189-190](file://backend/routers/rescue.py#L189-L190)
- [routing_service.py:61-63](file://backend/services/routing_service.py#L61-L63)

## Conclusion
The RescueMission model provides a robust foundation for managing emergency response assignments in ResQnet. Its bidirectional relationships with SOSSignal and Volunteer enable coordinated operations, while the rescue router implements lifecycle management with real-time updates and safety checks. Priority scoring and routing services support intelligent dispatch and progress monitoring. Analytics endpoints deliver operational insights, and audit trails maintain transparency across the mission lifecycle.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Mission Status Definitions
- en_route: Mission is active and volunteer is en route to the SOS location.
- on_scene: Volunteer has arrived at the SOS location.
- completed: Mission successfully completed.
- aborted: Mission was cancelled or aborted.

**Section sources**
- [rescue.py](file://backend/models/rescue.py#L14)

### Priority Scoring and Escalation
- Priority score computation considers severity, time decay, proximity to available volunteers, and risk zones.
- Urgency labels: critical (score ≥ 70), high (score ≥ 45), medium (score ≥ 25), low (score < 25).
- Escalation procedures: SOS signals with higher scores receive priority assignment; risk zones may add bonuses to prioritize high-risk areas.

**Section sources**
- [priority_engine.py:99-127](file://backend/services/priority_engine.py#L99-L127)

### Geographic Constraint Enforcement
- Proximity scoring penalizes SOS signals far from available volunteers; if no volunteers are available, SOS receives maximum proximity bonus.
- Risk zones are represented as bounding boxes; SOS within a risk zone receives a bonus to priority score.

**Section sources**
- [priority_engine.py:56-92](file://backend/services/priority_engine.py#L56-L92)

### Volunteer Capacity Limits
- Volunteers marked as is_on_mission cannot be assigned to additional SOS signals until current mission completes or is cancelled.
- Coverage metrics expose total, available, and on-mission volunteer counts for operational planning.

**Section sources**
- [volunteer.py](file://backend/models/volunteer.py#L18)
- [analytics.py:81-122](file://backend/routers/analytics.py#L81-L122)

### Real-Time Tracking and Broadcasting
- SOS and mission route data are broadcast to clients upon claim and periodically during active missions.
- Victim-specific updates include volunteer details and route metadata with formatted ETA and distance.

**Section sources**
- [rescue.py:94-122](file://backend/routers/rescue.py#L94-L122)
- [rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)