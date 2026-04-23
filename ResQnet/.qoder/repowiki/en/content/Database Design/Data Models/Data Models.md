# Data Models

<cite>
**Referenced Files in This Document**
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/__init__.py](file://backend/models/__init__.py)
- [backend/database.py](file://backend/database.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/seed.py](file://backend/seed.py)
- [backend/main.py](file://backend/main.py)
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
This document provides comprehensive data model documentation for the ResQnet core entities: SOSSignal, Volunteer, and RescueMission. It covers field definitions, data types, constraints, validation rules, table naming conventions, and declarative base inheritance. It also explains the relationships among SOS signals, volunteers, and rescue missions, including cascading effects of status changes. Business rules embedded in the data models and application logic are documented, along with examples of model instantiation, query patterns, and relationship traversal.

## Project Structure
The data models are defined using SQLAlchemy’s declarative base and organized under backend/models. They are integrated into the FastAPI application via routers and initialized through the database module. The seed script demonstrates model usage and typical business scenarios.

```mermaid
graph TB
subgraph "Models"
SOS["SOSSignal<br/>Table: sos_signals"]
VOL["Volunteer<br/>Table: volunteers"]
RESCUE["RescueMission<br/>Table: rescue_missions"]
end
subgraph "Database Layer"
DB["DeclarativeBase<br/>Base metadata"]
ENGINE["Async Engine & Session"]
end
subgraph "Application Layer"
MAIN["FastAPI App"]
SOS_ROUTER["SOS Router"]
VOL_ROUTER["Volunteer Router"]
RESCUE_ROUTER["Rescue Router"]
end
DB --> ENGINE
SOS --> DB
VOL --> DB
RESCUE --> DB
MAIN --> SOS_ROUTER
MAIN --> VOL_ROUTER
MAIN --> RESCUE_ROUTER
SOS_ROUTER --> SOS
VOL_ROUTER --> VOL
RESCUE_ROUTER --> RESCUE
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/database.py:7-31](file://backend/database.py#L7-L31)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)

**Section sources**
- [backend/models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)
- [backend/database.py:7-31](file://backend/database.py#L7-L31)
- [backend/main.py:94-98](file://backend/main.py#L94-L98)

## Core Components
This section documents each core entity with its fields, types, constraints, and relationships.

### SOSSignal Model
- Purpose: Represents an SOS incident with geospatial coordinates, severity, status, and optional voice transcripts.
- Table name: sos_signals
- Primary key: id (Integer, auto-increment)
- Fields and constraints:
  - latitude: Float, not null
  - longitude: Float, not null
  - message: String, default empty
  - severity: Integer, default 3 (values 1=low, 3=medium, 5=critical)
  - severity_label: String, default "medium"
  - status: String, default "active" (values: "active", "claimed", "resolved")
  - language: String, default "en"
  - phone: String, nullable
  - priority_score: Float, default 0.0
  - is_crowd_reported: Boolean, default False
  - is_auto_triggered: Boolean, default False
  - voice_note_b64: Text, nullable (base64-encoded audio)
  - voice_transcript: Text, nullable (original language)
  - voice_transcript_en: Text, nullable (English translation)
  - volunteer_id: Integer, foreign key to volunteers.id, nullable
  - route_polyline: Text, nullable (encoded polyline)
  - eta_seconds: Integer, nullable (seconds)
  - distance_meters: Integer, nullable (meters)
  - created_at: DateTime, default UTC now
  - updated_at: DateTime, default UTC now, on update UTC now
- Relationships:
  - volunteer: back-populates claimed_sos on Volunteer
  - rescue_missions: back-populates sos_signal on RescueMission
- Utility methods:
  - to_dict(): returns a dictionary representation suitable for APIs, rounding priority_score and serializing timestamps
  - to_dict_slim(): omits voice_note_b64 for list views while keeping transcripts and flags

Validation and business rules:
- Status transitions are enforced by routers (duplicate claim prevention, resolution rules).
- Priority score is computed by external services and persisted.
- Voice transcript translation is handled asynchronously or manually.

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/sos.py:43-77](file://backend/models/sos.py#L43-L77)

### Volunteer Model
- Purpose: Represents a registered rescuer with location, specialty, and availability flags.
- Table name: volunteers
- Primary key: id (Integer, auto-increment)
- Fields and constraints:
  - name: String, not null
  - latitude: Float, nullable
  - longitude: Float, nullable
  - phone: String, nullable
  - specialty: String, default "general" (values: "general", "medical", "search", "fire")
  - is_active: Boolean, default True
  - is_on_mission: Boolean, default False
  - heading: Float, nullable (degrees)
  - speed: Float, nullable (km/h)
  - registered_at: DateTime, default UTC now
  - last_seen: DateTime, default UTC now
- Relationships:
  - claimed_sos: back-populates volunteer on SOSSignal
  - rescue_missions: back-populates volunteer on RescueMission
- Utility methods:
  - to_dict(): returns a dictionary representation with serialized timestamps

Validation and business rules:
- Active volunteers are filtered for proximity calculations and alerts.
- Location updates refresh last_seen and broadcast movement events.
- Status toggles between active/inactive and on-mission.

**Section sources**
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/models/volunteer.py:30-45](file://backend/models/volunteer.py#L30-L45)

### RescueMission Model
- Purpose: Tracks the assignment and progress of a volunteer to a specific SOS.
- Table name: rescue_missions
- Primary key: id (Integer, auto-increment)
- Fields and constraints:
  - sos_id: Integer, foreign key to sos_signals.id, not null
  - volunteer_id: Integer, foreign key to volunteers.id, not null
  - status: String, default "en_route" (values: "en_route", "on_scene", "completed", "aborted")
  - notes: String, default empty
  - claimed_at: DateTime, default UTC now
  - completed_at: DateTime, nullable
  - route_polyline: Text, nullable
  - eta_seconds: Integer, nullable
  - distance_meters: Integer, nullable
- Relationships:
  - sos_signal: back-populates rescue_missions on SOSSignal
  - volunteer: back_populates rescue_missions on Volunteer
- Utility methods:
  - to_dict(): returns a dictionary representation with serialized timestamps and route fields

Validation and business rules:
- Claiming an SOS sets SOS status to "claimed" and marks the volunteer as on-mission.
- Status updates to "completed" or "aborted" free the volunteer and resolve/reactivate the SOS.
- Live tracking recalculates routes and updates ETA/distance.

**Section sources**
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/models/rescue.py:27-41](file://backend/models/rescue.py#L27-L41)

## Architecture Overview
The data models inherit from a shared declarative base and are orchestrated by FastAPI routers. The database initialization ensures table creation and safe migration of new columns. Routers enforce business rules and cascade status changes across related entities.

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
+bool is_crowd_reported
+bool is_auto_triggered
+text voice_note_b64
+text voice_transcript
+text voice_transcript_en
+int volunteer_id
+text route_polyline
+int eta_seconds
+int distance_meters
+datetime created_at
+datetime updated_at
+to_dict()
+to_dict_slim()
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
+to_dict()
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
+to_dict()
}
SOSSignal --> Volunteer : "claims via volunteer_id"
SOSSignal --> RescueMission : "has many"
Volunteer --> RescueMission : "has many"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/database.py:7-9](file://backend/database.py#L7-L9)

**Section sources**
- [backend/database.py:7-9](file://backend/database.py#L7-L9)
- [backend/models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)

## Detailed Component Analysis

### SOSSignal Field Reference
- Geospatial coordinates: latitude, longitude (Float, not null)
- Severity and priority: severity (Integer), severity_label (String), priority_score (Float)
- Status and language: status (String), language (String)
- Contact and reporting: phone (String), is_crowd_reported (Boolean), is_auto_triggered (Boolean)
- Voice SOS: voice_note_b64 (Text), voice_transcript (Text), voice_transcript_en (Text)
- Tracking: route_polyline (Text), eta_seconds (Integer), distance_meters (Integer)
- Timestamps: created_at, updated_at (DateTime)
- Relationship: volunteer_id (ForeignKey), relationships to Volunteer and RescueMission

Validation and constraints:
- Non-null coordinates and status defaults ensure minimal completeness.
- Severity mapping aligns with low/medium/critical scoring.
- Foreign key to Volunteer enables claim linkage.
- Timestamps support audit trails and sorting.

**Section sources**
- [backend/models/sos.py:11-39](file://backend/models/sos.py#L11-L39)
- [backend/models/sos.py:40-41](file://backend/models/sos.py#L40-L41)

### Volunteer Field Reference
- Identity and contact: id, name, phone
- Location and navigation: latitude, longitude, heading, speed
- Availability: specialty (String), is_active (Boolean), is_on_mission (Boolean)
- Timestamps: registered_at, last_seen
- Relationships: claimed_sos, rescue_missions

Constraints:
- Nullable location fields allow registration without immediate GPS.
- Specialty and availability flags guide matching and alerting.

**Section sources**
- [backend/models/volunteer.py:11-26](file://backend/models/volunteer.py#L11-L26)
- [backend/models/volunteer.py:27-28](file://backend/models/volunteer.py#L27-L28)

### RescueMission Field Reference
- Assignment: sos_id, volunteer_id (ForeignKeys)
- Lifecycle: status (String), notes (String)
- Timing: claimed_at (DateTime), completed_at (DateTime)
- Tracking: route_polyline, eta_seconds, distance_meters
- Relationships: sos_signal, volunteer

Constraints:
- Not-null sos_id and volunteer_id ensure valid assignment.
- Status progression enforces mission lifecycle discipline.

**Section sources**
- [backend/models/rescue.py:11-26](file://backend/models/rescue.py#L11-L26)
- [backend/models/rescue.py:24-25](file://backend/models/rescue.py#L24-L25)

### Relationship Mappings and Cascading Effects
- SOSSignal to Volunteer: one-to-many via volunteer_id; SOS status updates when missions complete or abort.
- SOSSignal to RescueMission: one-to-many; SOS is marked "claimed" upon first mission creation.
- Volunteer to RescueMission: one-to-many; volunteer availability flags are toggled on claim and completion.
- Cascading effects:
  - Claiming an SOS sets SOS.status to "claimed" and volunteer.is_on_mission to True.
  - Completing or aborting a mission frees the volunteer and resolves the SOS accordingly.

```mermaid
sequenceDiagram
participant Client as "Client"
participant SOSRouter as "SOS Router"
participant RescueRouter as "Rescue Router"
participant DB as "Database"
Client->>SOSRouter : "POST /api/sos" (submit SOS)
SOSRouter->>DB : "Create SOSSignal"
SOSRouter->>DB : "Commit and refresh"
SOSRouter->>DB : "Calculate priority_score"
SOSRouter-->>Client : "SOS response"
Client->>RescueRouter : "POST /api/rescue/claim/{sos_id}?volunteer_id={id}"
RescueRouter->>DB : "Get SOSSignal and Volunteer"
RescueRouter->>DB : "Set SOS.status='claimed', SOS.volunteer_id"
RescueRouter->>DB : "Set Volunteer.is_on_mission=True"
RescueRouter->>DB : "Create RescueMission"
RescueRouter-->>Client : "Mission response"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)

### Business Rules Embedded in Data Models and Routers
- SOS status validation:
  - Duplicate claim prevention: claiming an SOS already "claimed" or "resolved" fails.
  - Resolution: resolving an SOS sets its status to "resolved".
- Volunteer availability:
  - Active volunteers are filtered for proximity and alerts.
  - Claiming sets is_on_mission to True; completing/aborting resets it.
- Mission lifecycle:
  - Status progression: "en_route" -> "on_scene" -> "completed" or "aborted".
  - Completed missions set completed_at and free the volunteer.
  - Aborted missions reactivate the SOS to "active".

```mermaid
flowchart TD
Start(["Claim Rescue"]) --> LoadSOS["Load SOSSignal by sos_id"]
LoadSOS --> CheckStatus{"SOS status is 'claimed' or 'resolved'?"}
CheckStatus --> |Yes| Conflict["Raise conflict error"]
CheckStatus --> |No| LoadVol["Load Volunteer by volunteer_id"]
LoadVol --> CalcRoute{"Volunteer has location?"}
CalcRoute --> |Yes| Route["Compute route and ETA"]
CalcRoute --> |No| SkipRoute["Skip route fields"]
Route --> UpdateSOS["Set SOS.status='claimed', SOS.volunteer_id, updated_at"]
SkipRoute --> UpdateSOS
UpdateSOS --> SetVol["Set Volunteer.is_on_mission=True"]
SetVol --> CreateMission["Create RescueMission with route fields"]
CreateMission --> Broadcast["Broadcast updates"]
Broadcast --> Done(["Return mission"])
Conflict --> Done
```

**Diagram sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/sos.py:334-344](file://backend/routers/sos.py#L334-L344)

### Model Instantiation, Query Patterns, and Relationship Traversal
- Instantiation examples:
  - SOSSignal: constructed with coordinates, severity, language, and optional voice fields; status defaults to "active".
  - Volunteer: constructed with name, optional location, phone, and specialty; defaults to active and not on mission.
  - RescueMission: constructed with sos_id and volunteer_id; defaults to "en_route" with optional route fields.
- Query patterns:
  - List SOS by status and order by priority_score.
  - Filter active volunteers for proximity calculations.
  - Retrieve active missions for live tracking.
- Relationship traversal:
  - Access SOS.volunteer to get the claiming volunteer.
  - Access SOS.rescue_missions to iterate over related missions.
  - Access Volunteer.rescue_missions to list assigned missions.

**Section sources**
- [backend/routers/sos.py:148-162](file://backend/routers/sos.py#L148-L162)
- [backend/routers/volunteer.py:59-63](file://backend/routers/volunteer.py#L59-L63)
- [backend/routers/rescue.py:161-169](file://backend/routers/rescue.py#L161-L169)

## Dependency Analysis
The models depend on a shared declarative base and are used by routers and the seed script. Database initialization safely adds new columns to existing tables.

```mermaid
graph LR
Base["Base (DeclarativeBase)"] --> SOSSignal
Base --> Volunteer
Base --> RescueMission
SOSSignal --> Volunteer
SOSSignal --> RescueMission
Volunteer --> RescueMission
SOSRouter["SOS Router"] --> SOSSignal
VolunteerRouter["Volunteer Router"] --> Volunteer
RescueRouter["Rescue Router"] --> RescueMission
Seed["Seed Script"] --> SOSSignal
Seed --> Volunteer
Seed --> RescueMission
InitDB["init_db()"] --> Base
```

**Diagram sources**
- [backend/database.py:7-31](file://backend/database.py#L7-L31)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [backend/models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)
- [backend/routers/sos.py:18-22](file://backend/routers/sos.py#L18-L22)
- [backend/routers/volunteer.py:14](file://backend/routers/volunteer.py#L14)
- [backend/routers/rescue.py:16-21](file://backend/routers/rescue.py#L16-L21)
- [backend/seed.py:11-14](file://backend/seed.py#L11-L14)

**Section sources**
- [backend/database.py:33-57](file://backend/database.py#L33-L57)
- [backend/models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)

## Performance Considerations
- Indexes: Primary keys are indexed by SQLAlchemy; consider adding indexes on frequently queried columns such as SOS status, volunteer activity flags, and mission status for improved query performance.
- Asynchronous operations: Database operations leverage async sessions; ensure connection pooling and session reuse to minimize overhead.
- Route calculations: Real-time route updates can be expensive; cache route results when feasible and limit recalculations to necessary intervals.
- Data serialization: Use to_dict_slim for list views to reduce payload sizes.

## Troubleshooting Guide
Common issues and resolutions:
- SOS already claimed or resolved: When claiming an SOS, ensure it is still "active". Otherwise, a conflict error is raised.
- Volunteer not found: Verify volunteer_id exists and is active; inactive volunteers are excluded from proximity calculations.
- Mission not active: Updating mission location requires the mission to be "en_route" or "on_scene"; otherwise, a bad request error is raised.
- Database migration errors: New columns are added safely; if a column already exists, the operation is ignored.

**Section sources**
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [backend/database.py:47-57](file://backend/database.py#L47-L57)

## Conclusion
The ResQnet data models define a robust foundation for SOS incident management, volunteer coordination, and mission tracking. The declarative base pattern ensures consistent table definitions and relationships. Routers enforce business rules and status transitions, while the database initialization supports safe evolution of the schema. Together, these components enable efficient querying, real-time tracking, and scalable operations for emergency response scenarios.