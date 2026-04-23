# Volunteer Model

<cite>
**Referenced Files in This Document**
- [volunteer.py](file://backend/models/volunteer.py)
- [sos.py](file://backend/models/sos.py)
- [rescue.py](file://backend/models/rescue.py)
- [volunteer_router.py](file://backend/routers/volunteer.py)
- [sos_router.py](file://backend/routers/sos.py)
- [rescue_router.py](file://backend/routers/rescue.py)
- [database.py](file://backend/database.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [severity_ai.py](file://backend/services/severity_ai.py)
- [sms_service.py](file://backend/services/sms_service.py)
- [config.py](file://backend/config.py)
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
10. [Appendices](#appendices)

## Introduction
This document provides comprehensive data model documentation for the Volunteer entity in the ResQnet system. It defines the Volunteer model’s fields, relationships, and operational semantics, including personal information storage, location tracking, availability status management, and skill specialization. It also documents how Volunteers claim and manage SOS incidents through the claimed_sos relationship, and how the system validates availability, computes proximity-based priority, and synchronizes status with SOS signals. Examples of typical workflows are included to guide implementation and integration.

## Project Structure
The Volunteer model resides in the backend models layer and integrates with routers, services, and database initialization. The SOS and RescueMission models define the incident lifecycle and mission tracking that Volunteers participate in.

```mermaid
graph TB
subgraph "Models"
V["Volunteer<br/>backend/models/volunteer.py"]
S["SOSSignal<br/>backend/models/sos.py"]
R["RescueMission<br/>backend/models/rescue.py"]
end
subgraph "Routers"
VR["Volunteer Router<br/>backend/routers/volunteer.py"]
SR["SOS Router<br/>backend/routers/sos.py"]
RR["Rescue Router<br/>backend/routers/rescue.py"]
end
subgraph "Services"
RS["Routing Service<br/>backend/services/routing_service.py"]
PE["Priority Engine<br/>backend/services/priority_engine.py"]
SA["Severity AI<br/>backend/services/severity_ai.py"]
SM["SMS Service<br/>backend/services/sms_service.py"]
end
DB["Database Init<br/>backend/database.py"]
V -- "back_populates claimed_sos" --> S
V -- "back_populates rescue_missions" --> R
S -- "back_populates rescue_missions" --> R
VR --> V
SR --> S
RR --> R
SR --> PE
SR --> SA
RR --> RS
SR --> SM
RR --> RS
DB --> V
DB --> S
DB --> R
```

**Diagram sources**
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
- [volunteer_router.py:41-102](file://backend/routers/volunteer.py#L41-L102)
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)
- [database.py:33-44](file://backend/database.py#L33-L44)

**Section sources**
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [rescue.py:1-41](file://backend/models/rescue.py#L1-L41)
- [volunteer_router.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [sos_router.py:1-407](file://backend/routers/sos.py#L1-L407)
- [rescue_router.py:1-281](file://backend/routers/rescue.py#L1-L281)
- [database.py:1-57](file://backend/database.py#L1-L57)

## Core Components
- Volunteer model: Stores personal and operational attributes, including location, specialty, availability, and timestamps.
- SOSSignal model: Represents rescue incidents, including severity, status, and SOS metadata.
- RescueMission model: Tracks the lifecycle of a rescue mission assigned to a Volunteer.
- Routers: Expose endpoints for registration, location updates, status changes, SOS submission, claiming, and mission tracking.
- Services: Provide routing, priority scoring, severity classification, and SMS integration.

Key relationships:
- Volunteer has a one-to-many relationship with SOSSignal via claimed_sos.
- Volunteer has a one-to-many relationship with RescueMission via rescue_missions.
- SOSSignal has a one-to-many relationship with RescueMission via rescue_missions.

**Section sources**
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

## Architecture Overview
The Volunteer model participates in a three-tier workflow:
- Registration and availability management via the Volunteer router.
- SOS lifecycle management via the SOS router, including priority scoring and status updates.
- Mission lifecycle via the Rescue router, including live tracking and ETA updates.

```mermaid
sequenceDiagram
participant Client as "Mobile/Dashboard Client"
participant VR as "Volunteer Router"
participant SR as "SOS Router"
participant RR as "Rescue Router"
participant V as "Volunteer"
participant S as "SOSSignal"
participant R as "RescueMission"
participant RS as "Routing Service"
Client->>VR : POST /api/volunteer/register
VR->>V : Create Volunteer
VR-->>Client : Volunteer profile
Client->>SR : POST /api/sos/ (submit SOS)
SR->>S : Create SOSSignal
SR->>SR : Priority scoring (volunteer pool)
SR-->>Client : SOS with priority_score
Client->>RR : POST /api/rescue/claim/{sos_id}?volunteer_id={id}
RR->>RS : Calculate route (optional)
RR->>S : Set status=claimed, set volunteer_id
RR->>V : Set is_on_mission=true
RR->>R : Create RescueMission
RR-->>Client : Mission details
Client->>RR : POST /api/rescue/{mission_id}/update-location
RR->>RS : Recalculate route/ETA
RR->>S : Update route/distance/ETA
RR-->>Client : Updated mission/volunteer
```

**Diagram sources**
- [volunteer_router.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

## Detailed Component Analysis

### Volunteer Model Fields and Semantics
- Identity and personal info
  - id: integer, primary key
  - name: string, required
  - phone: string, optional
- Location and navigation
  - latitude: float, optional
  - longitude: float, optional
  - heading: float (degrees), optional
  - speed: float (km/h), optional
- Availability and lifecycle
  - is_active: boolean, default true
  - is_on_mission: boolean, default false
  - registered_at: datetime, default current UTC
  - last_seen: datetime, default current UTC
- Specialization
  - specialty: string, default "general"; values include general, medical, search, fire
- Relationships
  - claimed_sos: one-to-many back_populates to SOSSignal
  - rescue_missions: one-to-many back_populates to RescueMission

Operational notes:
- GPS fields enable real-time tracking and route calculation.
- Availability flags prevent duplicate claims and coordinate mission lifecycle.
- Specialty supports skill-based matching and role-specific workflows.

**Section sources**
- [volunteer.py:8-44](file://backend/models/volunteer.py#L8-L44)

### SOS Signal Model and Volunteer Claiming
- Identity and location
  - id: integer, primary key
  - latitude, longitude: floats, required
- Severity and classification
  - severity: integer (1–5), default 3
  - severity_label: string, default "medium"
- Status and metadata
  - status: string, default "active"; values include active, claimed, resolved
  - language: string, default "en"
  - phone: string, optional
  - priority_score: float, default 0.0
  - is_crowd_reported, is_auto_triggered: booleans
- Voice SOS support
  - voice_note_b64: base64-encoded audio
  - voice_transcript, voice_transcript_en: transcripts
- Route tracking fields
  - route_polyline: encoded polyline
  - eta_seconds: integer (seconds)
  - distance_meters: integer (meters)
- Timestamps
  - created_at, updated_at: datetimes
- Relationship
  - volunteer_id: foreign key to Volunteer.id (nullable)
  - volunteer: relationship back_populates claimed_sos
  - rescue_missions: relationship back_populates RescueMission

Volunteer claiming workflow:
- SOS router sets status to claimed and links volunteer_id.
- SOS router updates route/distance/ETA if volunteer location is available.
- Volunteer router toggles is_on_mission to true upon successful claim.

**Section sources**
- [sos.py:8-70](file://backend/models/sos.py#L8-L70)
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)

### RescueMission Model and Live Tracking
- Identity and foreign keys
  - id: integer, primary key
  - sos_id, volunteer_id: integers, required
- Status and notes
  - status: string, default "en_route"; values include en_route, on_scene, completed, aborted
  - notes: string, default empty
- Lifecycle timestamps
  - claimed_at, completed_at: datetimes
- Route tracking fields
  - route_polyline, eta_seconds, distance_meters
- Relationships
  - sos_signal: relationship back_populates SOS
  - volunteer: relationship back_populates Volunteer

Live tracking:
- Rescue router accepts periodic location updates with optional heading/speed.
- On update, routes are recalculated and SOS/mission records are refreshed.
- Status transitions free up the volunteer and resolve/reopen SOS accordingly.

**Section sources**
- [rescue.py:8-40](file://backend/models/rescue.py#L8-L40)
- [rescue_router.py:172-239](file://backend/routers/rescue.py#L172-L239)

### Router Endpoints for Volunteer Operations
- Registration
  - POST /api/volunteer/register: Creates a new Volunteer with provided details and broadcasts join event.
- Listing and retrieval
  - GET /api/volunteer/: lists active Volunteers
  - GET /api/volunteer/{id}: retrieves a specific Volunteer
- Location updates
  - PATCH /api/volunteer/{id}/location: updates latitude/longitude and last_seen; broadcasts movement event
- Availability status
  - PATCH /api/volunteer/{id}/status: toggles is_active

These endpoints integrate with the Volunteer model and broadcast events to connected clients.

**Section sources**
- [volunteer_router.py:41-102](file://backend/routers/volunteer.py#L41-L102)

### SOS Submission and Priority Scoring
- Submission
  - POST /api/sos/: creates SOSSignal, classifies severity, calculates priority_score using current active Volunteers, and broadcasts new SOS.
- Priority scoring
  - Uses severity AI and a composite scoring engine that considers time decay, proximity to available Volunteers, and optional risk zones.
- Translation
  - Background translation for voice/text transcripts to English when applicable.

**Section sources**
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)

### SOS Claiming and Mission Creation
- Claiming
  - POST /api/rescue/claim/{sos_id}?volunteer_id={id}: prevents duplicate claims, sets SOS status to claimed, links volunteer, toggles is_on_mission, and creates a RescueMission.
- Live tracking
  - POST /api/rescue/{mission_id}/update-location: updates volunteer location and recalculates route/ETA; broadcasts updates to victim and dashboards.
- Status transitions
  - PATCH /api/rescue/{mission_id}/status: updates mission status; completes or aborts mission frees the volunteer and resolves/reopens SOS.

**Section sources**
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [rescue_router.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [rescue_router.py:172-239](file://backend/routers/rescue.py#L172-L239)

### Routing and ETA Calculation
- Route calculation
  - Uses OSRM via routing_service to compute polyline, geometry, steps, distance, and duration.
- ETA formatting
  - Human-readable ETA and distance formatting helpers.
- Nearest road snapping
  - Utility to snap coordinates to the nearest road for accuracy.

**Section sources**
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [routing_service.py:113-134](file://backend/services/routing_service.py#L113-L134)
- [routing_service.py:137-159](file://backend/services/routing_service.py#L137-L159)

### Database Initialization and Schema Evolution
- Initializes tables and safely adds new columns to existing databases without data loss.
- Adds tracking and navigation fields for Volunteers and route fields for SOS and RescueMission.

**Section sources**
- [database.py:33-57](file://backend/database.py#L33-L57)

## Dependency Analysis
Volunteer depends on:
- Database base class for ORM mapping.
- SQLAlchemy relationships to SOS and RescueMission.
- Routers for CRUD operations and broadcasting.
- Services for routing, priority scoring, and SMS.

```mermaid
classDiagram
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
+string route_polyline
+int eta_seconds
+int distance_meters
+datetime created_at
+datetime updated_at
+int volunteer_id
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
Volunteer "1" --> "*" SOSSignal : "claimed_sos"
Volunteer "1" --> "*" RescueMission : "rescue_missions"
SOSSignal "1" --> "*" RescueMission : "rescue_missions"
```

**Diagram sources**
- [volunteer.py:8-44](file://backend/models/volunteer.py#L8-L44)
- [sos.py:8-70](file://backend/models/sos.py#L8-L70)
- [rescue.py:8-40](file://backend/models/rescue.py#L8-L40)

**Section sources**
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [rescue.py:1-41](file://backend/models/rescue.py#L1-L41)

## Performance Considerations
- Location updates: Frequent updates can increase database writes; batch or throttle updates in client apps.
- Route recalculation: Recompute routes only when significant location changes occur to reduce external API calls.
- Priority scoring: Cache volunteer pools and recalculate priorities on-demand to avoid repeated scans.
- Indexes: Ensure database indexes on frequently queried fields (e.g., is_active, status, created_at) for efficient filtering and sorting.

## Troubleshooting Guide
Common issues and resolutions:
- Volunteer not found
  - Verify volunteer_id exists and is active; endpoints return 404 when missing.
- SOS already claimed or resolved
  - Claim endpoint prevents duplicate claims; check SOS status before attempting to claim.
- Routing service unavailable
  - Route calculation may fail due to network errors; handle gracefully and retry.
- SMS configuration missing
  - Twilio credentials are optional; service falls back to simulation mode; configure environment variables for production.

**Section sources**
- [volunteer_router.py:67-71](file://backend/routers/volunteer.py#L67-L71)
- [rescue_router.py:38-44](file://backend/routers/rescue.py#L38-L44)
- [routing_service.py:56-63](file://backend/services/routing_service.py#L56-L63)
- [sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)

## Conclusion
The Volunteer model in ResQnet encapsulates responder identity, location, availability, and specialization, and integrates tightly with SOS and mission lifecycles. Through router endpoints and services, it enables robust workflows for registration, real-time tracking, priority-driven assignment, and status synchronization. The design supports scalability via modular services and safe schema evolution.

## Appendices

### Field Specifications and Examples

- Volunteer registration data
  - Required: name
  - Optional: latitude, longitude, phone, specialty
  - Example: POST /api/volunteer/register with { name, specialty, latitude?, longitude? }

- Authentication credentials
  - No authentication fields are present in the Volunteer model; credentials are not stored here.

- GPS tracking fields
  - latitude, longitude, heading, speed
  - Example: PATCH /api/volunteer/{id}/location with { latitude, longitude }

- Availability scheduling
  - is_active toggles visibility for dispatch; is_on_mission prevents duplicate claims
  - Example: PATCH /api/volunteer/{id}/status with is_active=true/false

- SOS claiming workflow
  - Submit SOS: POST /api/sos/
  - Claim SOS: POST /api/rescue/claim/{sos_id}?volunteer_id={id}
  - Update location during mission: POST /api/rescue/{mission_id}/update-location

- Business logic examples
  - Volunteer availability validation: only active, non-mission volunteers are considered for proximity scoring.
  - Geographic proximity calculation: minimum distance to nearest available volunteer used in priority scoring.
  - Status synchronization: claiming sets SOS status to claimed and toggles volunteer is_on_mission; completing/aborting frees the volunteer and resolves/reopens SOS.

- Rating systems and skill matching
  - No rating or skill matching fields exist in the Volunteer model; specialty is informational for role alignment.

- Capacity management
  - Use is_on_mission to track active missions and balance workload; combine with proximity scoring to optimize resource allocation.

**Section sources**
- [volunteer_router.py:41-102](file://backend/routers/volunteer.py#L41-L102)
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [priority_engine.py:56-81](file://backend/services/priority_engine.py#L56-L81)
- [seed.py:56-129](file://backend/seed.py#L56-L129)