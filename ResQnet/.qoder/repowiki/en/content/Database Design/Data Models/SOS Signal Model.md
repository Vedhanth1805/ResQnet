# SOS Signal Model

<cite>
**Referenced Files in This Document**
- [sos.py](file://backend/models/sos.py)
- [rescue.py](file://backend/models/rescue.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [sos_router.py](file://backend/routers/sos.py)
- [rescue_router.py](file://backend/routers/rescue.py)
- [volunteer_router.py](file://backend/routers/volunteer.py)
- [database.py](file://backend/database.py)
- [severity_ai.py](file://backend/services/severity_ai.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [routing_service.py](file://backend/services/routing_service.py)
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
This document provides comprehensive data model documentation for the SOSSignal model, the core entity representing emergency SOS incidents in ResQnet. It covers field definitions, geospatial coordinates, severity scoring, status management, voice-based SOS features with multilingual transcription, relationships to Volunteer and RescueMission models, crowd-sourced reporting flags, auto-triggered SOS detection, route tracking parameters, timestamps, and business rules embedded in SOS status validation, priority score calculation, and voice transcription workflows.

## Project Structure
The SOS Signal model resides in the backend models package and integrates with routers, services, and database initialization. The SOS model participates in a triad of relationships:
- One-to-many with Volunteer via volunteer_id
- One-to-many with RescueMission via sos_id

```mermaid
graph TB
SOS["SOSSignal<br/>sos_signals"] --> V["Volunteer<br/>volunteers"]
SOS --> M["RescueMission<br/>rescue_missions"]
V --> M
```

**Diagram sources**
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

**Section sources**
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [rescue.py:1-41](file://backend/models/rescue.py#L1-L41)

## Core Components
This section documents the SOSSignal model’s fields, their types, defaults, and semantics, along with related models and services that influence SOS behavior.

- Identity and location
  - id: integer, primary key
  - latitude: float, required
  - longitude: float, required

- Message and language
  - message: string, default empty
  - language: string, default "en"

- Severity and priority
  - severity: integer, default 3 (scale 1–5)
  - severity_label: string, default "medium"
  - priority_score: float, default 0.0

- Status and timestamps
  - status: string, default "active" (values: active, claimed, resolved)
  - created_at: datetime, default UTC now
  - updated_at: datetime, default UTC now, auto-update on change

- Crowd-sourced and auto-triggered flags
  - is_crowd_reported: boolean, default false
  - is_auto_triggered: boolean, default false

- Voice SOS fields
  - voice_note_b64: text, base64-encoded audio (WebM/OGG)
  - voice_transcript: text, original-language transcript
  - voice_transcript_en: text, English translation

- Route tracking fields
  - route_polyline: text, encoded polyline
  - eta_seconds: integer, seconds
  - distance_meters: integer, meters

- Foreign keys and relationships
  - volunteer_id: integer, foreign key to volunteers.id
  - volunteer: relationship to Volunteer
  - rescue_missions: relationship to RescueMission

- Helper methods
  - to_dict(): returns JSON-serializable representation
  - to_dict_slim(): omits large voice blob for list views

**Section sources**
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)

## Architecture Overview
The SOS Signal model orchestrates emergency incident lifecycle management across submission, classification, prioritization, volunteer claiming, mission execution, and resolution. The SOS router coordinates with severity AI, priority engine, SMS service, routing service, and WebSocket broadcasting. The Volunteer and RescueMission models provide the operational context for SOS handling.

```mermaid
graph TB
subgraph "Models"
S["SOSSignal"]
V["Volunteer"]
M["RescueMission"]
end
subgraph "Services"
SA["Severity AI"]
PE["Priority Engine"]
RS["Routing Service"]
SM["SMS Service"]
end
subgraph "Routers"
SR["SOS Router"]
RR["Rescue Router"]
VR["Volunteer Router"]
end
SR --> SA
SR --> PE
SR --> SM
SR --> RS
SR --> S
RR --> RS
RR --> S
RR --> V
RR --> M
VR --> V
S --> V
S --> M
```

**Diagram sources**
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [volunteer_router.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)

## Detailed Component Analysis

### SOSSignal Model
SOSSignal encapsulates SOS incident data and behavior. It defines:
- Geospatial coordinates for precise incident location
- Severity scoring derived from text analysis
- Priority score computed from severity, time decay, proximity, and risk zones
- Status lifecycle (active, claimed, resolved)
- Voice SOS fields for base64 audio and multilingual transcription
- Route tracking fields for ETA and distance
- Timestamps for creation and updates
- Relationships to Volunteer and RescueMission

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
+string voice_note_b64
+string voice_transcript
+string voice_transcript_en
+int volunteer_id
+string route_polyline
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
+string route_polyline
+int eta_seconds
+int distance_meters
}
SOSSignal --> Volunteer : "volunteer_id"
SOSSignal --> RescueMission : "sos_id"
Volunteer --> RescueMission : "volunteer_id"
```

**Diagram sources**
- [sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [rescue.py:8-25](file://backend/models/rescue.py#L8-L25)

**Section sources**
- [sos.py:8-77](file://backend/models/sos.py#L8-L77)

### Volunteer Model
Volunteer tracks responder availability and location. Key fields include:
- Identification and contact
- Specialty (general, medical, search, fire)
- Active and on-mission flags
- Navigation fields (heading, speed)
- Timestamps for registration and last seen

Relationships:
- claimed_sos: one-to-many back-populated by SOSSignal
- rescue_missions: one-to-many back-populated by RescueMission

**Section sources**
- [volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)

### RescueMission Model
RescueMission captures the operational journey of a volunteer responding to an SOS:
- Links SOS and Volunteer
- Tracks mission status (en_route, on_scene, completed, aborted)
- Notes and timestamps for claim and completion
- Route tracking fields mirroring SOS route data

Relationships:
- sos_signal: back-populated by SOSSignal
- volunteer: back-populated by Volunteer

**Section sources**
- [rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

### Severity Scoring Workflow
Severity AI performs keyword-based classification across multiple languages to produce a severity score (1–5) and label. The router invokes this service during SOS submission to populate severity and severity_label.

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant Router as "SOS Router"
participant AI as "Severity AI"
participant DB as "Database"
Client->>Router : POST /api/sos (SOSCreate)
Router->>AI : classify(message)
AI-->>Router : SeverityResult(score, label)
Router->>DB : Create SOSSignal with severity, severity_label
Router-->>Client : SOS response
```

**Diagram sources**
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)

**Section sources**
- [severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)

### Priority Score Calculation
The Priority Engine computes a composite score (0–100) combining:
- Severity (0–40)
- Time decay (0–25)
- Proximity to nearest available volunteer (0–25)
- Risk zone bonus (0–10)

The SOS router calls this engine after creating the SOS to set priority_score, enabling sorting and filtering.

```mermaid
flowchart TD
Start(["Calculate Priority"]) --> Severity["Compute severity score (0-40)"]
Severity --> TimeDecay["Compute time decay (0-25)"]
TimeDecay --> Proximity["Compute proximity to nearest volunteer (0-25)"]
Proximity --> RiskZone["Apply risk zone bonus (0-10)"]
RiskZone --> Sum["Sum components"]
Sum --> Clamp["Clamp to 0-100"]
Clamp --> End(["Return score"])
```

**Diagram sources**
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

**Section sources**
- [priority_engine.py:34-117](file://backend/services/priority_engine.py#L34-L117)
- [sos_router.py:119-129](file://backend/routers/sos.py#L119-L129)

### Status Management and Validation
SOS status lifecycle:
- active: newly created or after mission abort
- claimed: assigned to a volunteer
- resolved: completed or aborted

Validation rules:
- Duplicate claim prevention: a claimed or resolved SOS cannot be claimed again
- Mission status transitions: completed or aborted free up the volunteer and resolve the SOS

```mermaid
stateDiagram-v2
[*] --> active
active --> claimed : "Volunteer claims"
claimed --> resolved : "Mission completed"
claimed --> active : "Mission aborted"
```

**Diagram sources**
- [rescue_router.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [rescue_router.py:140-150](file://backend/routers/rescue.py#L140-L150)

**Section sources**
- [rescue_router.py:30-124](file://backend/routers/rescue.py#L30-L124)

### Voice-Based SOS Features
Voice SOS supports:
- Base64-encoded audio capture (WebM/OGG)
- Device-side speech-to-text (original language)
- Automatic English translation via MyMemory
- Flags for UI optimization (has_voice)

Processing:
- Submission populates voice fields
- Background translation task runs if voice_transcript exists and voice_transcript_en is null
- Manual translation endpoint available for dashboards

**Section sources**
- [sos.py:24-27](file://backend/models/sos.py#L24-L27)
- [sos_router.py:57-87](file://backend/routers/sos.py#L57-L87)
- [sos_router.py:189-231](file://backend/routers/sos.py#L189-L231)

### Route Tracking and ETA
Real-time route tracking updates SOS with:
- Encoded polyline for map rendering
- ETA in seconds
- Distance in meters

Endpoints:
- Tracking endpoint for victim app to monitor volunteer progress
- Route endpoint for volunteer navigation with turn-by-turn steps

**Section sources**
- [sos.py:33-35](file://backend/models/sos.py#L33-L35)
- [rescue_router.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [sos_router.py:234-292](file://backend/routers/sos.py#L234-L292)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

### SMS Integration
SMS service enables:
- Confirmation messages to victims upon SOS receipt
- Alerts to nearby volunteers for critical SOS incidents
- Parsing inbound SMS into SOS submissions with multilingual support

**Section sources**
- [sos_router.py:137-139](file://backend/routers/sos.py#L137-L139)
- [sos_router.py:379-397](file://backend/routers/sos.py#L379-L397)
- [sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)
- [sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)

## Dependency Analysis
Foreign key constraints and relationships:
- SOSSignal.volunteer_id → Volunteer.id
- RescueMission.sos_id → SOSSignal.id
- RescueMission.volunteer_id → Volunteer.id

Cascading behaviors:
- No explicit ON DELETE CASCADE configured in the models; deletion behavior depends on database configuration and application-level handling.

```mermaid
erDiagram
SOSSIGNALS {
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
bool is_crowd_reported
bool is_auto_triggered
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
bool is_active
bool is_on_mission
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
SOSSIGNALS ||--o{ RESCUE_MISSIONS : "has"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "claims"
VOLUNTEERS ||--o{ SOSSIGNALS : "claims"
```

**Diagram sources**
- [sos.py:11-41](file://backend/models/sos.py#L11-L41)
- [volunteer.py:11-28](file://backend/models/volunteer.py#L11-L28)
- [rescue.py:11-25](file://backend/models/rescue.py#L11-L25)

**Section sources**
- [database.py:37-44](file://backend/database.py#L37-L44)

## Performance Considerations
- Indexes: Primary keys are indexed automatically; consider adding indexes on frequently queried fields such as status, priority_score, and volunteer_id for improved query performance.
- Data serialization: to_dict_slim avoids sending large base64 audio blobs in list views, reducing payload sizes.
- Background tasks: Translation and routing operations are performed asynchronously to prevent blocking requests.
- Route caching: Reuse route results where feasible to minimize repeated OSRM calls.

## Troubleshooting Guide
Common issues and resolutions:
- Routing failures: Verify OSRM_BASE_URL and OSRM_PROFILE configuration; check network connectivity and response codes.
- Translation errors: Confirm MyMemory API availability and that voice_transcript is present before initiating translation.
- Duplicate claims: Ensure SOS status validation prevents claiming claimed or resolved incidents.
- Priority score anomalies: Validate severity input and time decay calculations; confirm volunteer availability and proximity computations.

**Section sources**
- [routing_service.py:56-93](file://backend/services/routing_service.py#L56-L93)
- [sos_router.py:57-87](file://backend/routers/sos.py#L57-L87)
- [rescue_router.py:40-44](file://backend/routers/rescue.py#L40-L44)

## Conclusion
The SOSSignal model centralizes SOS incident management with robust relationships to Volunteers and RescueMissions, integrated severity classification, priority scoring, voice transcription, and route tracking. Business rules enforce status integrity and operational workflows, while services provide scalable processing for real-time emergency response.

## Appendices

### Field Descriptions and Defaults
- latitude: float, required
- longitude: float, required
- message: string, default empty
- severity: integer, default 3 (1–5 scale)
- severity_label: string, default "medium"
- status: string, default "active" (active, claimed, resolved)
- language: string, default "en"
- phone: string, nullable
- priority_score: float, default 0.0
- is_crowd_reported: boolean, default false
- is_auto_triggered: boolean, default false
- voice_note_b64: text, base64-encoded audio
- voice_transcript: text, original-language transcript
- voice_transcript_en: text, English translation
- volunteer_id: integer, foreign key to volunteers.id
- route_polyline: text, encoded polyline
- eta_seconds: integer, seconds
- distance_meters: integer, meters
- created_at: datetime, default UTC now
- updated_at: datetime, default UTC now, auto-update on change

**Section sources**
- [sos.py:12-38](file://backend/models/sos.py#L12-L38)

### Example Instantiation Scenarios
- Crowd-sourced SOS: Set is_crowd_reported true; severity derived from message; priority_score computed from severity, time, and proximity.
- Auto-triggered SOS: Set is_auto_triggered true; include voice_note_b64 and voice_transcript; background translation to voice_transcript_en.
- SMS-based SOS: Parsed by SMS service into SOSCreate; severity and language determined from message content.

**Section sources**
- [sos_router.py:92-145](file://backend/routers/sos.py#L92-L145)
- [seed.py:101-126](file://backend/seed.py#L101-L126)
- [sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)

### Query Patterns
- Filter by status: GET /api/sos/?status=active
- Sort by priority: GET /api/sos/?limit=100 (ordered by priority_score desc)
- Retrieve SOS details: GET /api/sos/{sos_id}
- Retrieve stats: GET /api/sos/stats

**Section sources**
- [sos_router.py:148-161](file://backend/routers/sos.py#L148-L161)
- [sos_router.py:181-186](file://backend/routers/sos.py#L181-L186)
- [sos_router.py:164-178](file://backend/routers/sos.py#L164-L178)

### Relationship Traversal Examples
- Access associated volunteer: sos.volunteer
- Access rescue missions: sos.rescue_missions
- Access SOS from mission: mission.sos_signal
- Access volunteer from mission: mission.volunteer

**Section sources**
- [sos.py:40-41](file://backend/models/sos.py#L40-L41)
- [rescue.py:24-25](file://backend/models/rescue.py#L24-L25)
- [volunteer.py:27-28](file://backend/models/volunteer.py#L27-L28)

### Business Rules Summary
- Status validation: claimed/resolved SOS cannot be claimed again
- Mission lifecycle: completed/aborted resolves SOS and frees volunteer
- Priority scoring: composite of severity, time decay, proximity, and risk zone
- Voice transcription: automatic translation for non-English transcripts; manual override available

**Section sources**
- [rescue_router.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [rescue_router.py:140-150](file://backend/routers/rescue.py#L140-L150)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [sos_router.py:189-231](file://backend/routers/sos.py#L189-L231)