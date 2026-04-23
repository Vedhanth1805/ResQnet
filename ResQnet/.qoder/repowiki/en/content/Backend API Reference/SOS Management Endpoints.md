# SOS Management Endpoints

<cite>
**Referenced Files in This Document**
- [main.py](file://backend/main.py)
- [sos.py](file://backend/routers/sos.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [sos_model.py](file://backend/models/sos.py)
- [severity_ai.py](file://backend/services/severity_ai.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [sms_service.py](file://backend/services/sms_service.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [database.py](file://backend/database.py)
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
This document provides comprehensive API documentation for SOS management endpoints in the ResQNet system. It covers HTTP methods, URL patterns, request/response schemas, parameter specifications, and the complete SOS lifecycle from submission through resolution. The documentation includes automatic severity classification, priority scoring, real-time broadcasting, SMS confirmation, and background translation processing. Practical examples demonstrate voice-triggered SOS, manual SOS creation, SMS webhook integration, and tracking endpoint usage. Error handling strategies, rate limiting considerations, and WebSocket event broadcasting patterns are also included.

## Project Structure
The SOS management functionality is implemented within the backend FastAPI application. The key components include:
- API router for SOS endpoints under the `/api/sos` prefix
- Data models for SOS signals
- Services for severity classification, priority scoring, SMS, and routing
- WebSocket router for real-time broadcasting
- Database initialization and migrations

```mermaid
graph TB
A["main.py<br/>App entrypoint"] --> B["routers/sos.py<br/>SOS endpoints"]
A --> C["routers/websocket_router.py<br/>WebSocket hub"]
B --> D["models/sos.py<br/>SOSSignal model"]
B --> E["services/severity_ai.py<br/>Severity classifier"]
B --> F["services/priority_engine.py<br/>Priority scoring"]
B --> G["services/sms_service.py<br/>SMS integration"]
B --> H["services/routing_service.py<br/>Routing service"]
A --> I["database.py<br/>DB init & migrations"]
```

**Diagram sources**
- [main.py:94](file://backend/main.py#L94)
- [sos.py:1](file://backend/routers/sos.py#L1)
- [websocket_router.py:1](file://backend/routers/websocket_router.py#L1)
- [sos_model.py:1](file://backend/models/sos.py#L1)
- [severity_ai.py:1](file://backend/services/severity_ai.py#L1)
- [priority_engine.py:1](file://backend/services/priority_engine.py#L1)
- [sms_service.py:1](file://backend/services/sms_service.py#L1)
- [routing_service.py:1](file://backend/services/routing_service.py#L1)
- [database.py:1](file://backend/database.py#L1)

**Section sources**
- [main.py:94](file://backend/main.py#L94)
- [README.md:71](file://README.md#L71)

## Core Components
This section outlines the SOS lifecycle and the components involved:
- Submission: Severity classification, priority scoring, real-time broadcasting, optional SMS confirmation, and background translation
- Listing: Filter by status and sort by priority
- Detail retrieval: Full SOS details
- Resolution: Mark SOS as resolved and broadcast updates
- Tracking: Real-time volunteer-to-victim route and ETA
- Translation: Automatic and manual translation processing
- SMS webhook: Twilio inbound SMS parsing and SOS creation

Key services and models:
- SOSSignal model defines SOS fields and serialization
- Severity AI performs keyword-based classification
- Priority Engine computes composite urgency score
- SMS Service handles Twilio integration and message parsing
- Routing Service calculates optimal routes and ETAs
- WebSocket Manager broadcasts real-time updates

**Section sources**
- [sos.py:92](file://backend/routers/sos.py#L92)
- [sos_model.py:8](file://backend/models/sos.py#L8)
- [severity_ai.py:102](file://backend/services/severity_ai.py#L102)
- [priority_engine.py:99](file://backend/services/priority_engine.py#L99)
- [sms_service.py:160](file://backend/services/sms_service.py#L160)
- [routing_service.py:27](file://backend/services/routing_service.py#L27)
- [websocket_router.py:14](file://backend/routers/websocket_router.py#L14)

## Architecture Overview
The SOS lifecycle integrates multiple services and endpoints. The following sequence diagram illustrates the end-to-end flow from SOS submission to real-time updates.

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant API as "SOS Router"
participant Severity as "Severity AI"
participant Priority as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Manager"
participant SMS as "SMS Service"
Client->>API : POST /api/sos/
API->>Severity : classify(message)
Severity-->>API : severity score & label
API->>DB : create SOSSignal
DB-->>API : SOS persisted
API->>Priority : calculate(sos, volunteers)
Priority-->>API : priority_score
API->>WS : broadcast "new_sos"
alt phone provided
API->>SMS : send_sos_confirmation(phone, lat, lon, sos_id)
end
alt voice transcript present
API->>API : background task schedule
end
API-->>Client : SOS JSON (full)
```

**Diagram sources**
- [sos.py:92](file://backend/routers/sos.py#L92)
- [severity_ai.py:102](file://backend/services/severity_ai.py#L102)
- [priority_engine.py:99](file://backend/services/priority_engine.py#L99)
- [websocket_router.py:34](file://backend/routers/websocket_router.py#L34)
- [sms_service.py:96](file://backend/services/sms_service.py#L96)

## Detailed Component Analysis

### Endpoint Definitions and Schemas

#### Base URL and Prefix
- Base URL: `/api/sos`
- All endpoints are prefixed with `/api/sos`

**Section sources**
- [main.py:94](file://backend/main.py#L94)

#### POST / (Submit SOS)
- Description: Submit an SOS signal with automatic severity classification, priority scoring, real-time broadcasting, optional SMS confirmation, and background translation.
- Request body: [SOSCreate:31-42](file://backend/routers/sos.py#L31-L42)
- Response: [SOSSignal serialized:43-70](file://backend/models/sos.py#L43-L70)

Request parameters (SOSCreate):
- latitude: float (required)
- longitude: float (required)
- message: string (optional, default empty)
- language: string (optional, default "en")
- phone: string (optional, default null)
- is_crowd_reported: boolean (optional, default false)
- is_auto_triggered: boolean (optional, default false)
- voice_note_b64: string (optional, base64 audio)
- voice_transcript: string (optional, original language)
- voice_transcript_en: string (optional, English translation)

Processing pipeline:
1. Severity classification using keyword-based rules
2. Create SOSSignal record with severity and labels
3. Calculate priority score considering severity, time decay, proximity, and risk zones
4. Broadcast "new_sos" event to all connected dashboards
5. Send SMS confirmation if phone number provided
6. Schedule background translation if voice transcript exists and no English translation yet

**Section sources**
- [sos.py:92](file://backend/routers/sos.py#L92)
- [sos.py:31](file://backend/routers/sos.py#L31)
- [sos_model.py:43](file://backend/models/sos.py#L43)
- [severity_ai.py:102](file://backend/services/severity_ai.py#L102)
- [priority_engine.py:99](file://backend/services/priority_engine.py#L99)
- [websocket_router.py:132](file://backend/routers/websocket_router.py#L132)
- [sms_service.py:96](file://backend/services/sms_service.py#L96)

#### GET / (List SOS)
- Description: Retrieve SOS signals, optionally filtered by status and sorted by priority score.
- Query parameters:
  - status: string (optional) - filter by status: active, claimed, resolved
  - limit: integer (optional, default 100, max 500)
- Response: Array of slim SOS objects (voice_note_b64 omitted)

Slim serialization excludes voice base64 for efficient listing.

**Section sources**
- [sos.py:148](file://backend/routers/sos.py#L148)
- [sos_model.py:72](file://backend/models/sos.py#L72)

#### GET /stats
- Description: Quick counts for dashboard header (total, active, claimed, resolved, active volunteers).
- Response: JSON object with counts

**Section sources**
- [sos.py:164](file://backend/routers/sos.py#L164)

#### GET /{sos_id}
- Description: Retrieve full details of a specific SOS.
- Path parameter: sos_id (integer)
- Response: Full SOS object (includes voice fields)

**Section sources**
- [sos.py:181](file://backend/routers/sos.py#L181)
- [sos_model.py:43](file://backend/models/sos.py#L43)

#### POST /{sos_id}/translate
- Description: Manually translate SOS message or voice transcript to English.
- Path parameter: sos_id (integer)
- Response: JSON with ok flag, translated_text, and language

Behavior:
- Uses MyMemory translation service
- Falls back to source text if already English
- Broadcasts "sos_update" event upon successful translation

**Section sources**
- [sos.py:189](file://backend/routers/sos.py#L189)
- [sos.py:209](file://backend/routers/sos.py#L209)

#### GET /{sos_id}/tracking
- Description: Victim tracking endpoint returning claim status, assigned volunteer, route polyline, and ETA.
- Path parameter: sos_id (integer)
- Response: JSON with SOS ID, status, victim location, volunteer info, mission info, and route details

Real-time updates:
- Calculates route using routing_service if volunteer location is available
- Updates SOS with latest route data (polyline, ETA, distance)
- Broadcasts "sos_update" event

**Section sources**
- [sos.py:234](file://backend/routers/sos.py#L234)
- [routing_service.py:27](file://backend/services/routing_service.py#L27)
- [websocket_router.py:80](file://backend/routers/websocket_router.py#L80)

#### GET /{sos_id}/route
- Description: Get optimal route from volunteer to victim for navigation.
- Path parameter: sos_id (integer)
- Query parameters:
  - volunteer_lat: float (required)
  - volunteer_lon: float (required)
- Response: Route details including distance, duration, polyline, geometry, and steps

**Section sources**
- [sos.py:295](file://backend/routers/sos.py#L295)

#### PATCH /{sos_id}/resolve
- Description: Resolve an SOS and broadcast completion event.
- Path parameter: sos_id (integer)
- Response: JSON indicating resolution status

**Section sources**
- [sos.py:334](file://backend/routers/sos.py#L334)
- [websocket_router.py:34](file://backend/routers/websocket_router.py#L34)

#### GET /sms/info
- Description: Return Twilio number and SMS templates for the victim app.
- Response: JSON with number, simulation_mode, templates, and instructions

**Section sources**
- [sos.py:346](file://backend/routers/sos.py#L346)
- [sms_service.py:205](file://backend/services/sms_service.py#L205)

#### POST /sms-webhook
- Description: Twilio inbound SMS webhook that parses incoming messages and creates SOS signals.
- Form fields:
  - Body: string (SMS body)
  - From: string (sender's phone number)
- Processing:
  - Parses SMS using sms_service.parse_incoming_sms
  - Creates SOS via submit_sos flow
  - Sends SMS confirmation to victim
  - Alerts nearby active volunteers for critical SOS (≥ high severity)

**Section sources**
- [sos.py:352](file://backend/routers/sos.py#L352)
- [sms_service.py:160](file://backend/services/sms_service.py#L160)
- [sos.py:92](file://backend/routers/sos.py#L92)

### Data Models and Serialization

#### SOSSignal Model
Fields include location, severity, status, language, phone, priority score, crowd/auto flags, voice SOS fields, route tracking, and timestamps. Serialization provides both full and slim variants.

Full serialization keys:
- id, latitude, longitude, message, severity, severity_label, status, language, phone, priority_score, is_crowd_reported, is_auto_triggered, volunteer_id, voice fields, route fields, created_at, updated_at

Slim serialization omits voice_note_b64 but keeps transcript and flags.

**Section sources**
- [sos_model.py:8](file://backend/models/sos.py#L8)
- [sos_model.py:43](file://backend/models/sos.py#L43)
- [sos_model.py:72](file://backend/models/sos.py#L72)

### Severity Classification and Priority Scoring

#### Severity AI
- Keyword-based classifier supporting multiple languages
- Returns severity score (1–5), label, confidence, and matched keywords
- Boosts severity for exclamation marks and uppercase text

**Section sources**
- [severity_ai.py:102](file://backend/services/severity_ai.py#L102)

#### Priority Engine
- Composite score combining:
  - Severity (0–40 points)
  - Time decay (0–25 points, logarithmic growth)
  - Proximity (0–25 points, based on nearest available volunteer)
  - Risk zone bonus (0–10 points)
- Returns score capped at 100

**Section sources**
- [priority_engine.py:99](file://backend/services/priority_engine.py#L99)

### Real-Time Broadcasting and WebSocket Events
WebSocket hub supports:
- Global broadcast of SOS events
- Victim-specific subscriptions for tracking updates
- Dashboard connection count updates

Broadcast events:
- "new_sos": new SOS received
- "sos_update": SOS updated (translation, tracking)
- "sos_resolved": SOS resolved
- "dashboard_count": connection count changes

**Section sources**
- [websocket_router.py:14](file://backend/routers/websocket_router.py#L14)
- [sos.py:132](file://backend/routers/sos.py#L132)
- [sos.py:190](file://backend/routers/sos.py#L190)
- [sos.py:342](file://backend/routers/sos.py#L342)

### SMS Integration and Webhook Flow
SMS Service supports:
- Parsing inbound SMS into SOS data
- Sending confirmation and rescue alert messages
- TwiML response building
- Simulation mode fallback

SMS webhook behavior:
- Logs inbound messages
- Parses using sms_service.parse_incoming_sms
- Creates SOS via submit_sos
- Sends confirmation to victim
- Alerts nearby volunteers for critical SOS

**Section sources**
- [sms_service.py:160](file://backend/services/sms_service.py#L160)
- [sos.py:352](file://backend/routers/sos.py#L352)

### Routing and ETA Calculation
Routing Service:
- Calculates optimal route between two points
- Provides distance, duration, polyline, geometry, and turn-by-turn steps
- Formats ETA and distance for display
- Supports multi-waypoint routing

**Section sources**
- [routing_service.py:27](file://backend/services/routing_service.py#L27)

### Background Translation Processing
Background tasks:
- Translates voice transcripts to English using external API
- Broadcasts updates to dashboards upon completion
- Skips if already English or no text available

**Section sources**
- [sos.py:57](file://backend/routers/sos.py#L57)
- [sos.py:142](file://backend/routers/sos.py#L142)

## Dependency Analysis
The SOS module depends on several services and models. The following diagram shows key dependencies:

```mermaid
graph TB
SOS["routers/sos.py"] --> Model["models/sos.py"]
SOS --> Severity["services/severity_ai.py"]
SOS --> Priority["services/priority_engine.py"]
SOS --> SMS["services/sms_service.py"]
SOS --> Routing["services/routing_service.py"]
SOS --> WS["routers/websocket_router.py"]
Main["main.py"] --> SOS
Main --> WS
DB["database.py"] --> Model
```

**Diagram sources**
- [sos.py:1](file://backend/routers/sos.py#L1)
- [sos_model.py:1](file://backend/models/sos.py#L1)
- [severity_ai.py:1](file://backend/services/severity_ai.py#L1)
- [priority_engine.py:1](file://backend/services/priority_engine.py#L1)
- [sms_service.py:1](file://backend/services/sms_service.py#L1)
- [routing_service.py:1](file://backend/services/routing_service.py#L1)
- [websocket_router.py:1](file://backend/routers/websocket_router.py#L1)
- [main.py:94](file://backend/main.py#L94)
- [database.py:1](file://backend/database.py#L1)

**Section sources**
- [sos.py:1](file://backend/routers/sos.py#L1)
- [main.py:94](file://backend/main.py#L94)

## Performance Considerations
- Priority scoring involves distance calculations and volunteer queries; consider caching active volunteers and implementing spatial indexing for large datasets.
- Background translation uses external APIs; implement timeouts and retry logic to avoid blocking request threads.
- WebSocket broadcasting iterates through active connections; monitor connection counts and implement connection limits if needed.
- Route calculations rely on external routing service; handle failures gracefully and cache results where appropriate.
- Database migrations add new columns safely; ensure migrations are idempotent and tested across environments.

## Troubleshooting Guide
Common issues and resolutions:
- 404 Not Found: SOS ID does not exist in GET /{sos_id}, GET /{sos_id}/tracking, GET /{sos_id}/route, PATCH /{sos_id}/resolve.
- 503 Service Unavailable: Routing service failure in GET /{sos_id}/route.
- 502 Bad Gateway: Translation provider unavailable in POST /{sos_id}/translate.
- Rate limiting: No built-in rate limiting; consider adding rate limiting middleware or external throttling for SMS webhook.
- SMS credentials missing: SMS service falls back to simulation mode; configure Twilio credentials for production.
- WebSocket disconnections: Manager removes dead connections automatically; clients should reconnect and resubscribe.

**Section sources**
- [sos.py:184](file://backend/routers/sos.py#L184)
- [sos.py:318](file://backend/routers/sos.py#L318)
- [sos.py:225](file://backend/routers/sos.py#L225)
- [sms_service.py:55](file://backend/services/sms_service.py#L55)
- [websocket_router.py:37](file://backend/routers/websocket_router.py#L37)

## Conclusion
The SOS management endpoints provide a robust, real-time disaster response system with automatic severity classification, priority scoring, SMS integration, and WebSocket broadcasting. The modular design allows for easy extension and maintenance. Implementers should consider performance optimizations, rate limiting, and graceful error handling for production deployments.

## Appendices

### Practical Examples

#### Voice-Triggered SOS
- Trigger voice command in victim app to capture audio
- Record base64-encoded audio and transcript
- Submit via POST /api/sos/ with voice fields
- System automatically schedules background translation and broadcasts updates

**Section sources**
- [sos.py:92](file://backend/routers/sos.py#L92)
- [sos.py:57](file://backend/routers/sos.py#L57)

#### Manual SOS Creation
- Client captures GPS coordinates and message
- Send POST /api/sos/ with latitude, longitude, message, language
- Receive full SOS JSON with priority_score and severity_label

**Section sources**
- [sos.py:92](file://backend/routers/sos.py#L92)

#### SMS Webhook Integration
- Configure Twilio webhook to POST to /api/sos/sms-webhook
- Send SMS with supported formats (GPS + message, city + message, bare SOS)
- System parses, creates SOS, confirms victim, and alerts nearby volunteers

**Section sources**
- [sos.py:352](file://backend/routers/sos.py#L352)
- [sms_service.py:160](file://backend/services/sms_service.py#L160)

#### Tracking Endpoint Usage
- Victim app calls GET /api/sos/{sos_id}/tracking
- Returns volunteer info, mission status, and route details
- Real-time updates via WebSocket subscription to SOS channel

**Section sources**
- [sos.py:234](file://backend/routers/sos.py#L234)
- [websocket_router.py:138](file://backend/routers/websocket_router.py#L138)

### Error Handling Strategies
- Validation errors: Pydantic models enforce field types; invalid requests return 422 Unprocessable Entity.
- Resource not found: 404 Not Found for invalid SOS IDs.
- Service failures: Graceful fallbacks for routing (503), translation (502), and SMS (simulation mode).
- Race conditions: Database-level atomic updates prevent duplicate rescues.

**Section sources**
- [sos.py:184](file://backend/routers/sos.py#L184)
- [sos.py:318](file://backend/routers/sos.py#L318)
- [sos.py:225](file://backend/routers/sos.py#L225)
- [README.md:216](file://README.md#L216)

### Rate Limiting Considerations
- No built-in rate limiting in current implementation.
- Recommended approaches:
  - Add middleware for per-IP rate limiting on SMS webhook
  - Implement sliding window counters for high-frequency endpoints
  - Use external rate limiting (e.g., API gateway) for production

**Section sources**
- [sos.py:352](file://backend/routers/sos.py#L352)

### WebSocket Event Broadcasting Patterns
- Global events: "new_sos", "sos_resolved", "dashboard_count"
- Targeted events: "sos_update" for specific SOS updates
- Victim tracking: Dedicated /ws/victim/{sos_id} endpoint for real-time updates

**Section sources**
- [websocket_router.py:14](file://backend/routers/websocket_router.py#L14)
- [sos.py:132](file://backend/routers/sos.py#L132)
- [sos.py:190](file://backend/routers/sos.py#L190)
- [sos.py:342](file://backend/routers/sos.py#L342)
- [websocket_router.py:138](file://backend/routers/websocket_router.py#L138)