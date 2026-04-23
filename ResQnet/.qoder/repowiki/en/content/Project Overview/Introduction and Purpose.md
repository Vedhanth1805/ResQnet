# Introduction and Purpose

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/config.py](file://backend/config.py)
- [frontend/victim-app/app.js](file://frontend/victim-app/app.js)
- [frontend/dashboard/app.js](file://frontend/dashboard/app.js)
- [frontend/victim-dashboard/app.js](file://frontend/victim-dashboard/app.js)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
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
ResQnet is an AI-powered, geospatial disaster response platform designed to operate effectively even when internet connectivity is degraded or unavailable. Its mission is to streamline emergency coordination by combining real-time SOS reporting, intelligent severity scoring, dynamic priority ranking, spatial clustering, and live dashboards—while ensuring resilience through offline-first capabilities, SMS fallbacks, and background synchronization.

Traditional emergency systems often fail during disasters because they rely on continuous connectivity and centralized infrastructure. When cellular networks collapse, power grids fail, or internet backbones are damaged, responders lose situational awareness and victims are left without immediate, reliable pathways to request help. ResQnet addresses these gaps by enabling:
- Offline-first operation with persistent queues and background sync
- SMS-based SOS submission as a robust fallback channel
- Real-time coordination via WebSocket broadcasts and live dashboards
- Multi-language support for diverse populations
- AI-driven severity classification and priority scoring to allocate resources efficiently

These capabilities collectively reduce response latency, improve resource allocation, and maintain continuity of care even under extreme conditions.

## Project Structure
ResQnet is organized into a backend built with FastAPI and asynchronous SQLAlchemy, and a frontend composed of multiple single-page applications (SPAs) and Progressive Web Apps (PWAs). The backend exposes REST APIs and WebSocket hubs, integrates AI services for severity and priority scoring, and supports SMS via Twilio. The frontend includes:
- Victim app (PWA): offline-first SOS submission, voice triggers, multilingual UI, and rescue tracking
- Volunteer dashboard: real-time feed, map overlays, and claim/rescue controls
- Victim dashboard: live tracking and status updates for SOS holders
- Mobile SPA: lightweight interface for basic SOS and tracking

```mermaid
graph TB
subgraph "Backend"
A["FastAPI App<br/>backend/main.py"]
B["Routers<br/>backend/routers/*"]
C["Services<br/>backend/services/*"]
D["Models<br/>backend/models/*"]
E["Config<br/>backend/config.py"]
end
subgraph "Frontend"
F["Victim App<br/>frontend/victim-app/*"]
G["Dashboard<br/>frontend/dashboard/*"]
H["Victim Dashboard<br/>frontend/victim-dashboard/*"]
I["Mobile SPA<br/>frontend/mobile/*"]
end
A --> B
A --> C
A --> D
A --> E
B --> C
C --> D
F --> A
G --> A
H --> A
I --> A
```

**Diagram sources**
- [backend/main.py:1-136](file://backend/main.py#L1-L136)
- [backend/routers/sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [frontend/victim-app/app.js:1-800](file://frontend/victim-app/app.js#L1-L800)
- [frontend/dashboard/app.js:1-255](file://frontend/dashboard/app.js#L1-L255)
- [frontend/victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

**Section sources**
- [README.md:30-45](file://README.md#L30-L45)
- [backend/main.py:76-136](file://backend/main.py#L76-L136)

## Core Components
- AI-powered severity classification and multilingual keyword matching
- Priority scoring engine integrating severity, time decay, proximity, and risk zones
- Spatial clustering for heatmap generation and hotspot identification
- SMS integration (Twilio) for inbound SOS parsing and outbound confirmations/alerts
- Real-time WebSocket hub for live dashboards and victim tracking
- Offline-first victim app with service worker caching, localStorage queue, and background sync
- Routing service for ETA and turn-by-turn directions

Key value propositions:
- Offline-first architecture: persistent queues, service worker caching, and background sync ensure SOS signals are not lost during outages
- Real-time coordination: WebSocket broadcasts keep dashboards and victim trackers synchronized
- Multi-language support: UI and voice triggers support multiple languages; SMS templates and keyword detection span several locales

Stakeholder benefits:
- Emergency responders: live feeds, priority lists, clustering, and routing enable rapid, informed decisions
- Victims: one-tap SOS, voice triggers, multilingual UI, and rescue tracking provide accessible, timely assistance
- System administrators: SMS fallback, demo mode seeding, and environment-driven configuration simplify deployment and testing

**Section sources**
- [README.md:49-114](file://README.md#L49-L114)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [frontend/victim-app/app.js:528-548](file://frontend/victim-app/app.js#L528-L548)
- [backend/config.py:25-38](file://backend/config.py#L25-L38)

## Architecture Overview
ResQnet’s architecture centers on a FastAPI backend that orchestrates SOS ingestion, AI scoring, and real-time distribution to dashboards. The victim app submits SOS signals via HTTP or SMS, which are processed asynchronously and broadcast to WebSocket clients. The system maintains offline resilience through service workers and localStorage queues, while SMS acts as a fallback communication channel.

```mermaid
graph TB
subgraph "Client Apps"
VA["Victim App<br/>frontend/victim-app/app.js"]
VD["Victim Dashboard<br/>frontend/victim-dashboard/app.js"]
WD["Volunteer Dashboard<br/>frontend/dashboard/app.js"]
MS["Mobile SPA<br/>frontend/mobile/*"]
end
subgraph "Backend"
API["FastAPI App<br/>backend/main.py"]
SOSR["SOS Router<br/>backend/routers/sos.py"]
WS["WebSocket Router<br/>backend/routers/websocket_router.py"]
SEV["Severity AI<br/>backend/services/severity_ai.py"]
PRI["Priority Engine<br/>backend/services/priority_engine.py"]
CLU["Clustering<br/>backend/services/clustering.py"]
SMS["SMS Service<br/>backend/services/sms_service.py"]
RTG["Routing Service<br/>backend/services/routing_service.py"]
CFG["Config<br/>backend/config.py"]
end
VA --> |HTTP/SMS| API
VD --> |HTTP| API
WD --> |HTTP| API
MS --> |HTTP| API
API --> SOSR
SOSR --> SEV
SOSR --> PRI
SOSR --> SMS
SOSR --> RTG
SOSR --> WS
API --> CLU
API --> CFG
```

**Diagram sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [backend/services/routing_service.py:27-111](file://backend/services/routing_service.py#L27-L111)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [frontend/victim-app/app.js:528-548](file://frontend/victim-app/app.js#L528-L548)
- [frontend/victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

## Detailed Component Analysis

### Offline-First SOS Submission and Recovery
The victim app captures GPS, supports voice triggers, and persists SOS payloads in localStorage when offline. Service workers cache core assets, and background sync attempts to deliver queued messages when connectivity returns. SMS fallback allows victims to text SOS commands for confirmation and dispatch.

```mermaid
sequenceDiagram
participant V as "Victim App"
participant SW as "Service Worker"
participant LS as "localStorage"
participant API as "FastAPI SOS Router"
participant WS as "WebSocket Hub"
V->>LS : "Queue SOS payload"
V->>SW : "Cache app assets"
V->>API : "POST /api/sos/"
API-->>V : "{ queued : true } or SOS details"
Note over V : "If offline, queue persists"
API->>WS : "Broadcast new_sos"
WS-->>WD : "Live update"
WS-->>VD : "Live update"
V->>API : "Background sync flush"
API-->>V : "Acknowledge delivery"
```

**Diagram sources**
- [frontend/victim-app/app.js:318-358](file://frontend/victim-app/app.js#L318-L358)
- [frontend/victim-app/app.js:528-548](file://frontend/victim-app/app.js#L528-L548)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [README.md:150-167](file://README.md#L150-L167)
- [frontend/victim-app/app.js:318-358](file://frontend/victim-app/app.js#L318-L358)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)

### Real-Time Coordination and Victim Tracking
The WebSocket hub broadcasts SOS events to all connected dashboards. The victim dashboard displays live volunteer location and ETA, while the volunteer dashboard shows priority-ranked SOS list and enables claiming rescues. Routing service calculates ETA and route polyline for navigation.

```mermaid
sequenceDiagram
participant API as "SOS Router"
participant WS as "WebSocket Manager"
participant WD as "Volunteer Dashboard"
participant VD as "Victim Dashboard"
API->>WS : "broadcast({ type : 'new_sos', data })"
WS-->>WD : "Receive event"
WD->>API : "GET /api/sos?status=active"
API-->>WD : "Priority-sorted list"
VD->>API : "GET /api/sos/{id}/tracking"
API->>RTG : "calculate_route()"
RTG-->>API : "RouteResult"
API-->>VD : "volunteer + ETA + route"
```

**Diagram sources**
- [backend/routers/sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [backend/services/routing_service.py:27-111](file://backend/services/routing_service.py#L27-L111)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [frontend/victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)

**Section sources**
- [README.md:103-114](file://README.md#L103-L114)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [backend/routers/sos.py:234-293](file://backend/routers/sos.py#L234-L293)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [frontend/victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)

### AI-Driven Severity Classification and Priority Scoring
Severity AI classifies incoming SOS messages into severity tiers using multilingual keyword matching and rule-based boosts. The priority engine computes a composite score combining severity, time decay, proximity to available volunteers, and risk zone bonuses.

```mermaid
flowchart TD
Start(["SOS Received"]) --> Classify["Severity AI<br/>classify(message)"]
Classify --> Score["Priority Engine<br/>calculate(...)"]
Score --> Broadcast["WebSocket broadcast"]
Broadcast --> Dashboards["Live dashboards update"]
Score --> SMS["Optional SMS alert to volunteers"]
Start --> Translate["Background translation (non-EN)"]
Translate --> Dashboards
```

**Diagram sources**
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)

**Section sources**
- [README.md:49-68](file://README.md#L49-L68)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)

### SMS Fallback and Multi-Language Support
SMS service parses inbound messages in multiple languages, extracts coordinates or defaults to predefined city centers, and converts them into SOS records. It also sends confirmation and targeted alerts to nearby volunteers. The victim app surfaces SMS templates and instructions for offline submission.

```mermaid
sequenceDiagram
participant TW as "Twilio"
participant SMS as "SMS Service"
participant API as "SOS Router"
participant WS as "WebSocket Hub"
participant VOL as "Nearby Volunteers"
TW->>SMS : "Inbound SMS"
SMS->>SMS : "parse_incoming_sms()"
SMS->>API : "submit_sos(parsed)"
API-->>SMS : "SOS created"
SMS-->>TW : "Twiml reply"
API->>WS : "Broadcast new_sos"
API->>VOL : "send_rescue_alert()"
```

**Diagram sources**
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)
- [backend/routers/websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

**Section sources**
- [README.md:190-202](file://README.md#L190-L202)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [backend/routers/sos.py:352-407](file://backend/routers/sos.py#L352-L407)

### Spatial Clustering and Risk Zone Prediction
Clustering groups nearby SOS signals to produce clusters and heatmap points, aiding resource allocation and identifying high-risk areas. Risk zones are derived from grid-density analysis of historical SOS signals.

```mermaid
flowchart TD
A["SOS List"] --> B["DBSCAN clustering"]
B --> C["Clusters + Noise"]
A --> D["Grid aggregation"]
D --> E["Risk zones (bounding boxes)"]
C --> F["Heatmap points"]
```

**Diagram sources**
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/clustering.py:124-164](file://backend/services/clustering.py#L124-L164)

**Section sources**
- [README.md:61-68](file://README.md#L61-L68)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/clustering.py:124-164](file://backend/services/clustering.py#L124-L164)

## Dependency Analysis
The SOS router depends on severity AI, priority engine, SMS service, routing service, and the WebSocket manager. The WebSocket manager is a singleton dependency injected into routers. The victim app depends on the backend for SOS submission and tracking, and on service workers for offline resilience.

```mermaid
graph LR
SOSR["SOS Router"] --> SEV["Severity AI"]
SOSR --> PRI["Priority Engine"]
SOSR --> SMS["SMS Service"]
SOSR --> RTG["Routing Service"]
SOSR --> WS["WebSocket Manager"]
VA["Victim App"] --> SOSR
WD["Volunteer Dashboard"] --> SOSR
VD["Victim Dashboard"] --> SOSR
```

**Diagram sources**
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/websocket_router.py:87-87](file://backend/routers/websocket_router.py#L87-L87)
- [frontend/victim-app/app.js:528-548](file://frontend/victim-app/app.js#L528-L548)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [frontend/victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)

**Section sources**
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/websocket_router.py:87-87](file://backend/routers/websocket_router.py#L87-L87)

## Performance Considerations
- Use the priority engine to filter and sort SOS signals, reducing dashboard load and improving operator throughput.
- Enable clustering and heatmap overlays to minimize map clutter and focus attention on hotspots.
- Configure routing profiles and timeouts appropriately to balance accuracy and responsiveness.
- Monitor WebSocket connection counts and handle disconnections gracefully to maintain dashboard reliability.
- Optimize offline queue flushing to avoid overwhelming the server during reconnect bursts.

## Troubleshooting Guide
Common issues and resolutions:
- No connection during SOS submission: the victim app queues the SOS in localStorage and retries on reconnect; verify service worker registration and background sync availability.
- SMS not received: ensure Twilio credentials are configured; in simulation mode, logs indicate outgoing messages without sending.
- WebSocket disconnects: the WebSocket manager removes dead connections and rebroadcasts dashboard counts; reconnect and verify network stability.
- Translation failures: background translation relies on external APIs; retry or use manual translation endpoint.

**Section sources**
- [frontend/victim-app/app.js:336-358](file://frontend/victim-app/app.js#L336-L358)
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [backend/routers/sos.py:57-87](file://backend/routers/sos.py#L57-L87)

## Conclusion
ResQnet delivers a resilient, real-time disaster response platform that thrives under challenging conditions. By combining offline-first design, SMS fallback, AI-driven prioritization, and live dashboards, it empowers emergency responders, improves victim outcomes, and simplifies administration. Its modular backend and intuitive frontends make it adaptable to diverse environments and languages, supporting humanitarian missions worldwide.