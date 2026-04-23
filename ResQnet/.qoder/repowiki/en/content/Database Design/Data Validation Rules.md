# Data Validation Rules

<cite>
**Referenced Files in This Document**
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/config.py](file://backend/config.py)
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
This document explains the data validation rules and business logic embedded in the ResQnet database models and supporting services. It focuses on:
- Field-level validation constraints for SOS signals, volunteers, and rescue missions
- SOS status transitions and duplicate claim prevention
- Priority scoring and severity classification
- Mission lifecycle validation and route tracking fields
- Constraint enforcement mechanisms, unique keys, and composite key definitions
- How validation supports integrity of emergency response operations

## Project Structure
The validation and business logic span three layers:
- Data models (SQLAlchemy declarative classes) define schema-level constraints and relationships
- Routers (FastAPI) enforce runtime validation and state transitions
- Services (priority scoring, severity classification) provide computed values used by models and routers

```mermaid
graph TB
subgraph "Models"
SOS["SOSSignal<br/>primary key, foreign keys, defaults"]
VOL["Volunteer<br/>primary key, defaults"]
RESCUE["RescueMission<br/>foreign keys, defaults"]
end
subgraph "Routers"
SOS_ROUTER["SOS Router<br/>validation, status transitions"]
VOL_ROUTER["Volunteer Router<br/>registration, location updates"]
RESCUE_ROUTER["Rescue Router<br/>claims, status updates, route recalculation"]
end
subgraph "Services"
SEV_AI["Severity AI<br/>severity classification"]
PRI_ENG["Priority Engine<br/>composite scoring"]
end
SOS_ROUTER --> SEV_AI
SOS_ROUTER --> PRI_ENG
SOS_ROUTER --> SOS
VOL_ROUTER --> VOL
RESCUE_ROUTER --> RESCUE
RESCUE_ROUTER --> SOS
RESCUE_ROUTER --> VOL
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/routers/sos.py:31-46](file://backend/routers/sos.py#L31-L46)
- [backend/routers/rescue.py:30-29](file://backend/routers/rescue.py#L30-L29)
- [backend/routers/volunteer.py:24-35](file://backend/routers/volunteer.py#L24-L35)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)

**Section sources**
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/rescue.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)

## Core Components
This section documents the field-level validation constraints and business rules for each core entity.

### SOSSignal (SOS Signals)
- Identity and location
  - id: integer, primary key, indexed
  - latitude: float, required (non-nullable)
  - longitude: float, required (non-nullable)
- Content and metadata
  - message: string, default empty
  - language: string, default "en"
  - phone: string, optional
  - is_crowd_reported: boolean, default false
  - is_auto_triggered: boolean, default false
- Severity and priority
  - severity: integer, default 3 (scale 1–5)
  - severity_label: string, default "medium"
  - priority_score: float, default 0.0
- Status and lifecycle
  - status: string, default "active"; allowed values: "active", "claimed", "resolved"
- Voice SOS fields
  - voice_note_b64: text, optional (base64-encoded audio)
  - voice_transcript: text, optional (device transcript)
  - voice_transcript_en: text, optional (English translation)
- Route tracking
  - route_polyline: text, optional (encoded polyline)
  - eta_seconds: integer, optional (seconds)
  - distance_meters: integer, optional (meters)
- Relationship
  - volunteer_id: integer, foreign key to volunteers.id, optional
- Timestamps
  - created_at: datetime, default current UTC
  - updated_at: datetime, default current UTC, auto-update on change

Validation and business rules
- Required fields: latitude, longitude
- Status lifecycle: "active" → "claimed" → "resolved" (or "active" if aborted)
- Duplicate claim prevention: SOS can only be claimed when status is "active"
- Priority scoring: computed by Priority Engine and stored in priority_score
- Severity classification: computed by Severity AI and stored in severity and severity_label

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)

### Volunteer
- Identity and contact
  - id: integer, primary key, indexed
  - name: string, required (non-nullable)
  - phone: string, optional
- Location and navigation
  - latitude: float, optional
  - longitude: float, optional
  - heading: float, optional (degrees)
  - speed: float, optional (km/h)
- Profile and availability
  - specialty: string, default "general"; allowed values include "general", "medical", "search", "fire"
  - is_active: boolean, default true
  - is_on_mission: boolean, default false
- Timestamps
  - registered_at: datetime, default current UTC
  - last_seen: datetime, default current UTC

Validation and business rules
- Availability filter: proximity scoring considers volunteers where is_active is true, is_on_mission is false, and latitude/longitude are present
- Claiming constraint: volunteers must be active and not on another mission to claim an SOS
- Live tracking: periodic location updates are accepted only during active missions

**Section sources**
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [backend/services/priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)

### RescueMission
- Identity and relationships
  - id: integer, primary key, indexed
  - sos_id: integer, foreign key to sos_signals.id, required (non-nullable)
  - volunteer_id: integer, foreign key to volunteers.id, required (non-nullable)
- Lifecycle and notes
  - status: string, default "en_route"; allowed values: "en_route", "on_scene", "completed", "aborted"
  - notes: string, default empty
- Timestamps
  - claimed_at: datetime, default current UTC
  - completed_at: datetime, optional
- Route tracking
  - route_polyline: text, optional
  - eta_seconds: integer, optional
  - distance_meters: integer, optional

Validation and business rules
- Status transitions: "en_route" → "on_scene" → "completed" or "aborted"
- Completion handling: on "completed" or "aborted", sets completed_at, frees volunteer (is_on_mission=false), and resolves SOS accordingly
- Active mission constraint: location updates are only accepted when status is "en_route" or "on_scene"

**Section sources**
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/routers/rescue.py:127-159](file://backend/routers/rescue.py#L127-L159)

## Architecture Overview
The SOS submission pipeline integrates severity classification, priority scoring, and real-time broadcasting. The rescue claim and mission lifecycle enforce state transitions and route updates.

```mermaid
sequenceDiagram
participant Client as "Client"
participant SOS_Router as "SOS Router"
participant Severity as "Severity AI"
participant Priority as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Manager"
Client->>SOS_Router : POST /api/sos/
SOS_Router->>Severity : classify(message)
Severity-->>SOS_Router : {score, label}
SOS_Router->>DB : create SOSSignal (status="active")
SOS_Router->>Priority : calculate(lat, lon, severity, created_at, volunteers)
Priority-->>SOS_Router : priority_score
SOS_Router->>DB : update priority_score
SOS_Router->>WS : broadcast {type : "new_sos", data}
SOS_Router-->>Client : SOSSignal.to_dict()
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)

## Detailed Component Analysis

### SOS Status Validation Rules
- Allowed transitions:
  - "active" → "claimed" (by a single volunteer)
  - "claimed" → "resolved" (on completion) or back to "active" (on abort)
  - "resolved" is terminal
- Duplicate claim prevention:
  - Claim endpoint rejects if SOS status is already "claimed" or "resolved"
- Resolution endpoint:
  - Sets status to "resolved" and updates timestamps

```mermaid
stateDiagram-v2
[*] --> Active
Active --> Claimed : "claim_rescue()"
Claimed --> Resolved : "update_mission_status(completed)"
Claimed --> Active : "update_mission_status(aborted)"
Resolved --> [*]
```

**Diagram sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/rescue.py:127-159](file://backend/routers/rescue.py#L127-L159)

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/rescue.py:127-159](file://backend/routers/rescue.py#L127-L159)

### Volunteer Availability Constraints
- Proximity scoring considers only volunteers where:
  - is_active is true
  - is_on_mission is false
  - latitude and longitude are present
- Claiming requires the volunteer to be marked as on mission during the claim process

```mermaid
flowchart TD
Start(["Start"]) --> Fetch["Fetch active volunteers"]
Fetch --> Filter["Filter: is_active=true AND is_on_mission=false AND has lat/lng"]
Filter --> Any{"Any volunteers available?"}
Any --> |No| Score25["Proximity score = 25.0"]
Any --> |Yes| Nearest["Compute distance to nearest volunteer"]
Nearest --> Scale["Scale to 0–25 based on distance"]
Scale --> Return["Return proximity score"]
Score25 --> Return
```

**Diagram sources**
- [backend/services/priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)

**Section sources**
- [backend/services/priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)

### Rescue Mission Lifecycle Validation
- Status values: "en_route", "on_scene", "completed", "aborted"
- Completion handling:
  - completed_at set on completion/abort
  - volunteer freed (is_on_mission=false)
  - SOS resolved on completion; returned to "active" on abort
- Location updates:
  - Only allowed when mission status is "en_route" or "on_scene"
  - Recalculates route and updates ETA/distance

```mermaid
sequenceDiagram
participant Client as "Client"
participant Rescue as "Rescue Router"
participant Vol as "Volunteer"
participant SOS as "SOSSignal"
participant DB as "Database"
participant WS as "WebSocket Manager"
Client->>Rescue : PATCH /api/rescue/{mission_id}/status {status, notes}
Rescue->>DB : load mission
alt completed or aborted
Rescue->>Vol : set is_on_mission=false
Rescue->>SOS : set status resolved/active
end
Rescue->>DB : commit
Rescue->>WS : broadcast mission_update
Rescue-->>Client : mission.to_dict()
```

**Diagram sources**
- [backend/routers/rescue.py:127-159](file://backend/routers/rescue.py#L127-L159)

**Section sources**
- [backend/routers/rescue.py:127-159](file://backend/routers/rescue.py#L127-L159)

### Emergency Severity Scoring and Labeling
- Severity AI computes:
  - score: integer 1–5
  - label: "low", "medium", "high", "critical"
  - confidence: float 0.0–1.0
  - keywords_found: matched keywords
- Defaults:
  - Empty or missing message yields medium severity with moderate confidence
- Priority Engine combines severity with time decay, proximity, and risk zone bonuses to compute a composite score (0–100) and urgency label

```mermaid
flowchart TD
A["Message input"] --> B["Normalize and tokenize"]
B --> C{"Critical keywords?"}
C --> |Yes| D["Score=5, label=critical, confidence~"]
C --> |No| E{"High keywords?"}
E --> |Yes| F["Score=4, label=high, confidence~"]
E --> |No| G{"Medium keywords?"}
G --> |Yes| H["Score=3, label=medium, confidence~"]
G --> |No| I{"Low keywords?"}
I --> |Yes| J["Score=2, label=low, confidence~"]
I --> |No| K["Default: score=3, label=medium"]
```

**Diagram sources**
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)

**Section sources**
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)

### Constraint Enforcement Mechanisms and Keys
- Primary keys
  - SOSSignal.id
  - Volunteer.id
  - RescueMission.id
- Foreign keys
  - RescueMission.sos_id → sos_signals.id
  - RescueMission.volunteer_id → volunteers.id
  - SOSSignal.volunteer_id → volunteers.id
- Defaults and non-nullability
  - latitude/longitude required for SOS
  - sos_id/volunteer_id required for RescueMission
  - status defaults and constrained values enforced by routers
- Unique keys and composites
  - No explicit unique constraints are defined in the models; uniqueness is enforced by business rules (e.g., SOS can only be claimed once)
- Database initialization
  - Columns are added safely if missing during startup to preserve data

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/database.py:33-57](file://backend/database.py#L33-L57)

### Examples of Validation Failures and Impact
- Attempting to claim an already claimed or resolved SOS
  - Failure: HTTP 409 Conflict with a clear message indicating duplicate prevention
  - Impact: Prevents misassignment and maintains accurate SOS status
- Updating mission status outside active window
  - Failure: HTTP 400 Bad Request
  - Impact: Ensures only valid lifecycle transitions occur
- Submitting SOS without required coordinates
  - Failure: Pydantic validation error at router level (latitude/longitude required)
  - Impact: Prevents malformed SOS records from entering the system
- Resolving SOS without existence
  - Failure: HTTP 404 Not Found
  - Impact: Avoids orphaned resolution attempts

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/rescue.py:127-159](file://backend/routers/rescue.py#L127-L159)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)

## Dependency Analysis
The SOS and rescue lifecycles depend on severity classification and priority scoring. Volunteers’ availability influences proximity scoring.

```mermaid
graph LR
SEV["Severity AI"] --> PRI["Priority Engine"]
PRI --> SOS["SOSSignal"]
SOS --> RES["RescueMission"]
VOL["Volunteer"] --> PRI
VOL --> RES
```

**Diagram sources**
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)

**Section sources**
- [backend/services/severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [backend/services/priority_engine.py:99-118](file://backend/services/priority_engine.py#L99-L118)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)

## Performance Considerations
- Priority scoring involves computing distances to available volunteers; avoid excessive recalculations by batching updates and caching volunteer locations when appropriate
- Route calculations are performed on-demand; consider rate-limiting or caching frequent origin-destination pairs
- Broadcasting updates to dashboards occurs after critical operations; ensure WebSocket broadcast does not block transaction commits

## Troubleshooting Guide
Common issues and resolutions
- SOS not appearing in lists
  - Verify status filtering and priority ordering; ensure SOS status is "active" for listing
- Volunteer not receiving alerts
  - Confirm volunteer is active, not on mission, and has a phone number
- Route not updating during missions
  - Ensure mission status is "en_route" or "on_scene" and volunteer location updates are sent while moving
- Translation not applied
  - Check background translation task and network connectivity; manual translation endpoint requires non-empty source text

Operational configuration
- Supported languages for voice SOS are defined centrally for validation and routing
- OSRM routing service base URL and profile are configurable

**Section sources**
- [backend/routers/sos.py:148-179](file://backend/routers/sos.py#L148-L179)
- [backend/routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [backend/config.py:25-37](file://backend/config.py#L25-L37)

## Conclusion
ResQnet’s validation and business logic ensure integrity across emergency response workflows:
- Schema-level constraints enforce required fields and referential integrity
- Router-level validation enforces SOS status transitions, duplicate claims, and mission lifecycle rules
- Severity AI and Priority Engine provide robust, interpretable scoring to drive resource allocation
- Route tracking and live updates maintain transparency for victims and volunteers
These mechanisms collectively prevent invalid states and support efficient, reliable emergency operations.