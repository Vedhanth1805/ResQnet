# External Service Integrations

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/config.py](file://backend/config.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/main.py](file://backend/main.py)
- [backend/docker-compose.yml](file://backend/docker-compose.yml)
- [backend/Dockerfile](file://backend/Dockerfile)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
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
This document focuses on external service integrations that power ResQnet’s emergency response capabilities. It covers:
- Twilio SMS integration for SOS confirmations, inbound parsing, and volunteer notifications
- OSRM routing integration for turn-by-turn navigation, route optimization, and real-time updates
- Configuration management, authentication, rate limiting considerations, and error handling
- Implementation patterns, monitoring/logging, graceful degradation, and cost optimization strategies
- Integration testing methodologies to maintain reliable connectivity

The goal is to provide a practical, code-backed guide for operators and developers integrating or extending these services.

## Project Structure
ResQnet’s backend is a FastAPI application with modular services. External integrations are encapsulated in dedicated service modules and wired into routers for end-to-end workflows.

```mermaid
graph TB
subgraph "Backend"
A["main.py<br/>App entrypoint"]
B["routers/sos.py<br/>SOS workflow"]
C["routers/volunteer.py<br/>Volunteer ops"]
D["services/sms_service.py<br/>Twilio SMS"]
E["services/routing_service.py<br/>OSRM routing"]
F["models/sos.py<br/>SOS model"]
G["models/volunteer.py<br/>Volunteer model"]
H["config.py<br/>Environment config"]
I["requirements.txt<br/>Dependencies"]
end
subgraph "Frontend"
J["victim-app/sw.js<br/>Offline queue + sync"]
end
A --> B
A --> C
B --> D
B --> E
B --> F
C --> G
D --> H
E --> H
J --> A
I --> A
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [frontend/victim-app/sw.js:57-104](file://frontend/victim-app/sw.js#L57-L104)

**Section sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [README.md:190-203](file://README.md#L190-L203)

## Core Components
- Twilio SMS Service
  - Initializes client when credentials are present; otherwise operates in simulation mode
  - Parses inbound SMS into SOS records, supports multilingual keywords and city-based geocoding
  - Sends SOS confirmations and alerts volunteers with navigation links
  - Provides TwiML responses and template info for the victim app
- OSRM Routing Service
  - Calculates optimal routes between two points, decodes polylines, and extracts turn-by-turn steps
  - Offers ETA formatting and distance formatting helpers
  - Includes nearest road snapping and multi-waypoint routing
- SOS Router Integration
  - Orchestrates severity classification, priority scoring, WebSocket broadcasting, SMS confirmations, and optional translation
  - Exposes endpoints for route calculation and victim tracking with live ETA/distance updates
- Volunteer Router Integration
  - Registers volunteers, updates GPS, and tracks availability for alerting

**Section sources**
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/routers/volunteer.py:1-103](file://backend/routers/volunteer.py#L1-L103)

## Architecture Overview
The SOS submission pipeline integrates SMS parsing, AI classification, priority scoring, and real-time routing. Twilio handles inbound SMS and outbound confirmations/alerts; OSRM powers navigation.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant Twilio as "Twilio"
participant API as "SOS Router"
participant SMS as "SMS Service"
participant Route as "Routing Service"
participant DB as "Database"
Victim->>Twilio : "Text SOS with location"
Twilio->>API : "POST /api/sos/sms-webhook"
API->>SMS : "parse_incoming_sms()"
SMS-->>API : "Parsed SOS data"
API->>DB : "Create SOS record"
API->>API : "Severity classification + priority scoring"
API->>API : "Broadcast via WebSocket"
API->>SMS : "send_sos_confirmation()"
API->>Route : "calculate_route() (optional)"
Route-->>API : "RouteResult"
API->>DB : "Persist route polyline/ETA"
Twilio-->>Victim : "Twilio XML reply"
```

**Diagram sources**
- [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)
- [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)

## Detailed Component Analysis

### Twilio SMS Integration
- Configuration
  - Credentials loaded from environment variables and injected into the service module
  - Simulation mode activates automatically when credentials are missing
- Message Parsing
  - Supports multilingual SOS keywords and city-based geocoding
  - Extracts explicit GPS coordinates or falls back to default city coordinates
  - Builds structured SOS payloads for downstream processing
- Outbound Messaging
  - Sends SOS confirmations to victims and alerts nearby volunteers with navigation links
  - Uses TwiML responses for standardized replies
- Webhook Handling
  - Accepts inbound SMS, parses into SOS, triggers the same submission flow, and replies with TwiML
  - Alerts critical SOSs to nearby volunteers

```mermaid
flowchart TD
Start(["Inbound SMS"]) --> Detect["Detect language and SOS keywords"]
Detect --> ExtractCoords{"GPS or city?"}
ExtractCoords --> |GPS| UseGPS["Use explicit coordinates"]
ExtractCoords --> |City| Geocode["Lookup city coordinates"]
ExtractCoords --> |None| Default["Default to Chennai"]
UseGPS --> BuildPayload["Build SOS payload"]
Geocode --> BuildPayload
Default --> BuildPayload
BuildPayload --> CreateSOS["Create SOS record"]
CreateSOS --> Confirm["Send confirmation SMS"]
CreateSOS --> AlertVolunteers["Alert nearby volunteers (critical)"]
Confirm --> Reply["Build TwiML reply"]
AlertVolunteers --> Reply
Reply --> End(["HTTP 200 XML"])
```

**Diagram sources**
- [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)

Implementation highlights
- Client initialization and simulation mode: [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- Inbound parsing and geocoding: [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- Confirmation and alert messaging: [backend/services/sms_service.py:96-118](file://backend/services/sms_service.py#L96-L118)
- TwiML response builder: [backend/services/sms_service.py:72-78](file://backend/services/sms_service.py#L72-L78)
- Webhook endpoint: [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)

**Section sources**
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/routers/sos.py:346-407](file://backend/routers/sos.py#L346-L407)
- [backend/config.py:12-16](file://backend/config.py#L12-L16)
- [backend/docker-compose.yml:33-35](file://backend/docker-compose.yml#L33-L35)

### OSRM Routing Integration
- Route Calculation
  - Asynchronous HTTP client queries OSRM for driving/walking/cycling profiles
  - Decodes polyline geometry and extracts turn-by-turn steps
- ETA and Formatting
  - Provides formatted ETA and distance strings for UI consumption
- Nearest Road Snapping
  - Snaps off-road coordinates to the nearest navigable road
- Multi-Waypoint Routing
  - Supports calculating routes through multiple waypoints

```mermaid
flowchart TD
A["Caller provides origin/destination"] --> B["Build OSRM URL with profile"]
B --> C["HTTP GET with timeout"]
C --> D{"Response OK?"}
D --> |No| E["Log warning and return None"]
D --> |Yes| F["Extract route summary"]
F --> G["Decode polyline to geometry"]
G --> H["Map steps (name, distance, duration, maneuver)"]
H --> I["Return RouteResult"]
```

**Diagram sources**
- [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)

Implementation highlights
- Route calculation and steps extraction: [backend/services/routing_service.py:27-94](file://backend/services/routing_service.py#L27-L94)
- ETA and distance formatting: [backend/services/routing_service.py:113-135](file://backend/services/routing_service.py#L113-L135)
- Nearest road snapping: [backend/services/routing_service.py:137-159](file://backend/services/routing_service.py#L137-L159)
- Multi-waypoint routing: [backend/services/routing_service.py:162-214](file://backend/services/routing_service.py#L162-L214)

**Section sources**
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/config.py:8-10](file://backend/config.py#L8-L10)

### SOS Workflow Integration Patterns
- Submission flow
  - Severity classification, priority scoring, WebSocket broadcast, optional SMS confirmation, and background translation
- Tracking and route updates
  - Real-time route calculation between volunteer and victim; updates SOS with polyline and ETA
- Volunteer alerting
  - On critical SOS, alerts nearby active volunteers via SMS with navigation link

```mermaid
sequenceDiagram
participant API as "SOS Router"
participant SEV as "Severity AI"
participant PRI as "Priority Engine"
participant WS as "WebSocket Hub"
participant SMS as "SMS Service"
participant ROUTE as "Routing Service"
participant DB as "Database"
API->>SEV : "classify(message)"
SEV-->>API : "Severity result"
API->>DB : "Create SOS"
API->>PRI : "calculate(priority inputs)"
PRI-->>API : "Priority score"
API->>WS : "Broadcast new_sos"
API->>SMS : "send_sos_confirmation(phone)"
API->>ROUTE : "calculate_route(volunteer, victim)"
ROUTE-->>API : "RouteResult"
API->>DB : "Update SOS route/ETA"
API-->>Caller : "SOS payload"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/sos.py:295-331](file://backend/routers/sos.py#L295-L331)

**Section sources**
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)

### Volunteer and Routing Data Models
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
+int? volunteer_id
+string? route_polyline
+int? eta_seconds
+int? distance_meters
+datetime created_at
+datetime updated_at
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
+float? heading
+float? speed
+datetime registered_at
+datetime last_seen
}
SOSSignal --> Volunteer : "claims"
```

**Diagram sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)

**Section sources**
- [backend/models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [backend/models/volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)

## Dependency Analysis
External dependencies and runtime configuration:
- Twilio SDK for SMS operations
- httpx for asynchronous HTTP requests to OSRM and translation APIs
- polyline for encoding/decoding route geometry
- dotenv for environment variable loading
- Docker Compose for service orchestration with PostGIS database

```mermaid
graph LR
A["backend/requirements.txt"] --> B["Twilio SDK"]
A --> C["httpx"]
A --> D["polyline"]
A --> E["python-dotenv"]
F["backend/docker-compose.yml"] --> G["PostGIS DB"]
F --> H["FastAPI Backend"]
H --> I["SMS Service"]
H --> J["Routing Service"]
```

**Diagram sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/docker-compose.yml:1-46](file://backend/docker-compose.yml#L1-L46)

**Section sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/docker-compose.yml:1-46](file://backend/docker-compose.yml#L1-L46)

## Performance Considerations
- Asynchronous HTTP calls
  - Both SMS and routing services use asynchronous clients to avoid blocking the event loop
- Timeout configuration
  - OSRM calls include timeouts to prevent hanging requests
- Route caching and reuse
  - Reuse calculated routes for victim tracking updates to minimize repeated network calls
- Polyline decoding
  - Decode once per route and store geometry/polyline for rendering and ETA updates
- Logging and observability
  - Centralized logging for Twilio initialization, routing errors, and nearest road snapping failures

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and strategies:
- Twilio credentials missing
  - Behavior: Simulation mode active; SMS logs show simulated sends
  - Action: Provide credentials via environment variables
  - References: [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69), [backend/config.py:12-16](file://backend/config.py#L12-L16)
- OSRM service unavailability
  - Behavior: Route calculation returns None; endpoints return 503 for route requests
  - Action: Retry with exponential backoff; degrade gracefully by showing static map or ETA estimates
  - References: [backend/services/routing_service.py:56-94](file://backend/services/routing_service.py#L56-L94), [backend/routers/sos.py:317-318](file://backend/routers/sos.py#L317-L318)
- Inbound SMS not recognized
  - Behavior: Non-SOS messages receive a polite TwiML reply
  - Action: Verify keyword language support and coordinate formats
  - References: [backend/routers/sos.py:367-374](file://backend/routers/sos.py#L367-L374), [backend/services/sms_service.py:160-203](file://backend/services/sms_service.py#L160-L203)
- Offline SOS submissions
  - Behavior: Service worker queues and flushes on reconnect
  - Action: Monitor sync events and retry logic
  - References: [frontend/victim-app/sw.js:57-104](file://frontend/victim-app/sw.js#L57-L104)

**Section sources**
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/services/routing_service.py:56-94](file://backend/services/routing_service.py#L56-L94)
- [backend/routers/sos.py:317-318](file://backend/routers/sos.py#L317-L318)
- [frontend/victim-app/sw.js:57-104](file://frontend/victim-app/sw.js#L57-L104)

## Conclusion
ResQnet’s external service integrations are designed for reliability and resilience:
- Twilio enables robust inbound/outbound SMS with multilingual support and simulation mode
- OSRM provides turn-by-turn navigation and real-time ETA updates
- The SOS workflow integrates AI classification, priority scoring, and WebSocket broadcasting
- Graceful degradation and offline-first patterns ensure continuity during network failures

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Service Configuration Management
- Environment variables
  - OSRM base URL and profile
  - Twilio credentials and phone number
  - Demo mode toggle
- Docker deployment
  - Backend service exposes environment variables for Twilio and database connectivity
  - PostGIS database container with health checks

**Section sources**
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [backend/docker-compose.yml:30-42](file://backend/docker-compose.yml#L30-L42)

### Authentication Setup
- Twilio
  - Account SID, Auth Token, and Phone Number configured via environment variables
- OSRM
  - Public OSRM instance used by default; configurable base URL and profile

**Section sources**
- [backend/config.py:8-16](file://backend/config.py#L8-L16)
- [backend/docker-compose.yml:33-35](file://backend/docker-compose.yml#L33-L35)

### Rate Limiting and Error Handling
- Twilio
  - No explicit client-side throttling; relies on Twilio’s service limits
  - Simulation mode avoids rate limits during testing
- OSRM
  - Timeouts applied to route requests
  - Graceful failure returns None; callers should handle absence of route data
- Network failures and outages
  - Frontend Service Worker queues SOS submissions and flushes on reconnect
  - Backend logs warnings and continues operation

**Section sources**
- [backend/services/sms_service.py:87-93](file://backend/services/sms_service.py#L87-L93)
- [backend/services/routing_service.py:56-94](file://backend/services/routing_service.py#L56-L94)
- [frontend/victim-app/sw.js:57-104](file://frontend/victim-app/sw.js#L57-L104)

### Monitoring and Logging Approaches
- Backend logging
  - Info/warning/error logs for Twilio initialization, routing failures, and nearest road snapping
- Health endpoints
  - Basic health check endpoint for service readiness
- WebSocket broadcasts
  - Real-time updates for dashboards and mobile clients

**Section sources**
- [backend/services/sms_service.py:64-66](file://backend/services/sms_service.py#L64-L66)
- [backend/services/routing_service.py:62-63](file://backend/services/routing_service.py#L62-L63)
- [backend/main.py:126-128](file://backend/main.py#L126-L128)

### Backup Communication Channels and Degradation Strategies
- SMS fallback
  - Twilio webhook accepts SOS messages when internet is down
- Offline-first SOS queue
  - Service Worker caches and retries submissions when connectivity resumes
- Graceful degradation
  - Route calculation failures return None; UI can fall back to static map or ETA estimates

**Section sources**
- [README.md:150-167](file://README.md#L150-L167)
- [frontend/victim-app/sw.js:57-104](file://frontend/victim-app/sw.js#L57-L104)

### Cost Optimization and SLAs
- Twilio
  - Use simulation mode for development/testing to reduce costs
  - Batch volunteer alerts judiciously; consider throttling or batching
- OSRM
  - Prefer cached routes for repeated updates
  - Use appropriate profiles (driving/walking/cycling) to balance accuracy and performance
- SLAs
  - Define acceptable latency thresholds for route calculations and SMS delivery
  - Monitor error rates and implement circuit breakers for external services

[No sources needed since this section provides general guidance]

### Integration Testing Methodologies
- Unit tests for SMS parsing and routing helpers
- End-to-end tests for SOS submission flow with mocked external services
- Load tests simulating concurrent SMS alerts and route requests
- Chaos engineering: simulate OSRM downtime and Twilio failures to validate fallbacks

[No sources needed since this section provides general guidance]