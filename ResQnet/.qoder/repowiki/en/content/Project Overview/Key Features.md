# Key Features

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [frontend/victim-app/app.js](file://frontend/victim-app/app.js)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/dashboard/app.js](file://frontend/dashboard/app.js)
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
This document highlights ResQnet’s core capabilities that together form an AI-powered, offline-first disaster response platform. It focuses on:
- AI-powered severity classification with multilingual support
- Real-time priority scoring engine
- Offline-first architecture with service workers
- SMS fallback communication
- Geographic clustering for hotspot identification
- Practical disaster scenario workflows
- Victim app offline queue, voice trigger, and crowd responder mode
- Volunteer dashboard real-time tracking
- Duplicate rescue prevention mechanisms

These features are designed to remain functional even when internet connectivity is intermittent or unavailable, ensuring life-saving coordination remains robust during emergencies.

## Project Structure
ResQnet is organized into a backend built with FastAPI and a frontend composed of multiple web apps:
- Backend: routers, services, models, and analytics
- Frontend: victim app (PWA), volunteer dashboard, and supporting pages

```mermaid
graph TB
subgraph "Backend"
A["FastAPI App<br/>backend/main.py"]
B["Routers<br/>sos.py / rescue.py / volunteer.py / analytics.py"]
C["Services<br/>severity_ai.py / priority_engine.py / clustering.py / sms_service.py"]
D["Models<br/>SOSSignal, Volunteer, RescueMission"]
E["Config<br/>config.py"]
end
subgraph "Frontend"
F["Victim App<br/>frontend/victim-app/app.js"]
G["Victim App SW<br/>frontend/victim-app/sw.js"]
H["Mobile SW<br/>frontend/mobile/sw.js"]
I["Volunteer Dashboard<br/>frontend/dashboard/app.js"]
end
A --> B
B --> C
B --> D
A --> E
F --> A
I --> A
G --> F
H --> F
```

**Diagram sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-89](file://backend/routers/volunteer.py#L41-L89)
- [backend/routers/analytics.py:19-52](file://backend/routers/analytics.py#L19-L52)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-122](file://backend/services/clustering.py#L35-L122)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)
- [frontend/victim-app/app.js:528-548](file://frontend/victim-app/app.js#L528-L548)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)

**Section sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [README.md:30-45](file://README.md#L30-L45)

## Core Components
- AI-powered severity classification with multilingual keyword matching and confidence scoring
- Priority scoring engine combining severity, time decay, proximity, and risk zone bonuses
- Geographic clustering for hotspots and risk zone prediction
- SMS fallback pipeline for SOS ingestion and alerts
- Offline-first victim app with service worker queue and background sync
- Real-time volunteer dashboard with live updates, heatmap overlays, and route tracking
- Duplicate rescue prevention via database-level atomic updates

**Section sources**
- [README.md:49-68](file://README.md#L49-L68)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-164](file://backend/services/clustering.py#L35-L164)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)

## Architecture Overview
The system integrates a victim app (PWA) and a volunteer dashboard with a FastAPI backend. The backend orchestrates AI severity classification, priority scoring, clustering, SMS fallback, and WebSocket broadcasting. The victim app leverages service workers for offline resilience and background sync, while the dashboard provides real-time visibility and control.

```mermaid
graph TB
subgraph "Client Apps"
VA["Victim App<br/>PWA + SW"]
VD["Volunteer Dashboard<br/>Leaflet + WS"]
end
subgraph "Backend"
API["FastAPI App"]
SOS["SOS Router"]
RESCUE["Rescue Router"]
VOL["Volunteer Router"]
ANA["Analytics Router"]
SEV["Severity AI"]
PRI["Priority Engine"]
CLU["Clustering"]
SMS["SMS Service"]
end
VA --> |HTTP/SMS| API
VD --> |WebSocket| API
API --> SOS
API --> RESCUE
API --> VOL
API --> ANA
SOS --> SEV
SOS --> PRI
ANA --> CLU
SOS --> SMS
RESCUE --> |route updates| VD
ANA --> |heatmap/risk| VD
```

**Diagram sources**
- [backend/main.py:76-136](file://backend/main.py#L76-L136)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-89](file://backend/routers/volunteer.py#L41-L89)
- [backend/routers/analytics.py:19-52](file://backend/routers/analytics.py#L19-L52)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-164](file://backend/services/clustering.py#L35-L164)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)

## Detailed Component Analysis

### AI-Powered Severity Classification with Multilingual Support
- Implements keyword-based severity classification across multiple languages (English, Hindi, Tamil, Telugu, Kannada, Malayalam).
- Provides a severity score (1–5), label, confidence, and matched keywords.
- Includes normalization and heuristics (e.g., exclamation emphasis, uppercase urgency).

Emergency response benefits:
- Rapid triage of SOS messages improves dispatch efficiency.
- Confidence thresholds enable prioritization and escalation decisions.
- Multilingual support ensures accessibility across diverse populations.

Technical implementation approach:
- Keyword banks per severity tier.
- Normalized text matching and keyword counting.
- Heuristic boosts for urgency indicators.

**Section sources**
- [README.md:51-54](file://README.md#L51-L54)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)

### Real-Time Priority Scoring Engine
- Computes a composite score (0–100) from:
  - Severity (40 pts)
  - Time decay (25 pts)
  - Proximity to nearest available volunteer (25 pts)
  - Risk zone bonus (10 pts)
- Uses Haversine distance and logarithmic time decay.

Emergency response benefits:
- Dynamic prioritization adapts to evolving conditions.
- Proximity scoring ensures efficient resource deployment.
- Risk zone bonus helps allocate resources to high-hazard areas.

Technical implementation approach:
- Component scorers for severity, time decay, proximity, and risk zone.
- Aggregation into a total score capped at 100.

**Section sources**
- [README.md:56-59](file://README.md#L56-L59)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)

### Geographic Clustering for Hotspot Identification
- DBSCAN-based clustering groups nearby SOS signals into clusters and generates heatmap points.
- Risk zone prediction builds density grids and assigns risk levels.

Emergency response benefits:
- Highlights hotspots to guide resource allocation.
- Reduces map clutter and improves situational awareness.
- Predictive risk zones inform proactive deployments.

Technical implementation approach:
- Haversine distance matrix and DBSCAN clustering.
- Grid-based density aggregation with risk scoring.

**Section sources**
- [README.md:61-67](file://README.md#L61-L67)
- [backend/services/clustering.py:35-164](file://backend/services/clustering.py#L35-L164)

### SMS Fallback Communication
- Supports inbound SMS parsing with multilingual keyword detection, coordinate extraction, and city geocoding.
- Sends SOS confirmation and critical alerts to nearby volunteers.
- Provides templates and instructions for victims.

Emergency response benefits:
- Operates independently of cellular data or internet.
- Enables SOS submission from any mobile device.
- Alerts nearby responders proactively.

Technical implementation approach:
- Twilio webhook integration with fallback simulation mode.
- Parsing rules for GPS, city names, and keywords.
- Confirmation and alert messaging.

**Section sources**
- [README.md:150-167](file://README.md#L150-L167)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)

### Offline-First Architecture with Service Workers
- Victim app service worker intercepts SOS POSTs, queues them when offline, and flushes on reconnect.
- Background sync ensures eventual delivery.
- Mobile app service worker caches assets and serves offline.

Emergency response benefits:
- Survives network outages and weak connectivity.
- Ensures SOS signals are not lost during disasters.
- Improves user trust and reliability.

Technical implementation approach:
- Network-first strategy for assets, offline queue for SOS submissions.
- Background sync event handling and queue flushing.

**Section sources**
- [README.md:150-167](file://README.md#L150-L167)
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

### Victim App: Offline Queue, Voice Trigger, and Crowd Responder Mode
- Offline queue stored in IndexedDB/cache and synced when online.
- Voice trigger detects “SOS” or “help” phrases and auto-sends SOS after three triggers.
- Crowd Responder Mode allows guiding nearby civilians to assist.

Emergency response benefits:
- Reduces reliance on typing and literacy barriers.
- Empowers bystanders to report incidents collaboratively.
- Maintains continuity of SOS delivery even when the user is incapacitated.

Technical implementation approach:
- Speech recognition with language-specific models.
- Local storage queue and service worker integration.
- UI toggles and guidance banners.

**Section sources**
- [README.md:117-130](file://README.md#L117-L130)
- [frontend/victim-app/app.js:469-518](file://frontend/victim-app/app.js#L469-L518)
- [frontend/victim-app/app.js:318-358](file://frontend/victim-app/app.js#L318-L358)
- [frontend/victim-app/app.js:359-364](file://frontend/victim-app/app.js#L359-L364)

### Volunteer Dashboard: Real-Time Tracking and Live Updates
- Live map with SOS pins, heatmap overlay, and risk zones.
- Priority-sorted SOS list with severity badges and action buttons.
- Real-time WebSocket updates for SOS events and volunteer movements.
- One-click rescue claim with route calculation and ETA.

Emergency response benefits:
- Command center visibility into active incidents and responder locations.
- Streamlined claim process reduces handoff delays.
- Integrated routing and ETA improve mission efficiency.

Technical implementation approach:
- WebSocket subscription for real-time events.
- Leaflet-based map with heatmap and route overlays.
- Route calculation and ETA formatting.

**Section sources**
- [README.md:133-147](file://README.md#L133-L147)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [frontend/dashboard/app.js:133-184](file://frontend/dashboard/app.js#L133-L184)

### Duplicate Rescue Prevention Mechanisms
- Database-level atomic updates prevent simultaneous claims.
- SOS status transitions enforce duplicate prevention.
- Rescue mission records track assignments and route data.

Emergency response benefits:
- Prevents wasted effort and confusion among responders.
- Ensures clear ownership of rescue tasks.
- Supports accountability and mission tracking.

Technical implementation approach:
- Atomic claim endpoint checks SOS status before updating.
- Rescue mission creation and updates maintain consistency.

**Section sources**
- [README.md:216-224](file://README.md#L216-L224)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)

### Practical Disaster Scenario: Multi-Tier Communication and Coordination
This sequence illustrates how features work together during a disaster:

```mermaid
sequenceDiagram
participant V as "Victim App"
participant SW as "Service Worker"
participant API as "SOS Router"
participant PRI as "Priority Engine"
participant SEV as "Severity AI"
participant SMS as "SMS Service"
participant WS as "WebSocket Hub"
participant D as "Volunteer Dashboard"
V->>SW : "SOS POST (offline)"
SW->>SW : "Queue locally"
SW-->>V : "Queued response"
V->>API : "Flush queue when online"
API->>SEV : "Classify severity"
API->>PRI : "Compute priority"
API->>WS : "Broadcast new SOS"
API->>SMS : "Send confirmation"
D->>WS : "Subscribe to events"
D-->>D : "Render SOS pin, heatmap, priority"
D->>API : "Claim rescue"
API->>WS : "Broadcast claim + route"
D-->>D : "Live tracking updates"
```

**Diagram sources**
- [frontend/victim-app/sw.js:57-105](file://frontend/victim-app/sw.js#L57-L105)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/sms_service.py:96-118](file://backend/services/sms_service.py#L96-L118)
- [frontend/dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)

## Dependency Analysis
The backend composes modular services and routers. The victim and volunteer dashboards depend on the backend APIs and WebSocket hub.

```mermaid
graph LR
VA["Victim App"] --> API["FastAPI"]
VD["Volunteer Dashboard"] --> API
API --> SOSR["SOS Router"]
API --> RESR["Rescue Router"]
API --> VOLR["Volunteer Router"]
API --> ANAR["Analytics Router"]
SOSR --> SEV["Severity AI"]
SOSR --> PRI["Priority Engine"]
ANAR --> CLU["Clustering"]
SOSR --> SMSS["SMS Service"]
```

**Diagram sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-125](file://backend/routers/rescue.py#L30-L125)
- [backend/routers/volunteer.py:41-89](file://backend/routers/volunteer.py#L41-L89)
- [backend/routers/analytics.py:19-52](file://backend/routers/analytics.py#L19-L52)
- [backend/services/severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [backend/services/priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [backend/services/clustering.py:35-164](file://backend/services/clustering.py#L35-L164)
- [backend/services/sms_service.py:160-229](file://backend/services/sms_service.py#L160-L229)

**Section sources**
- [backend/main.py:94-98](file://backend/main.py#L94-L98)

## Performance Considerations
- Service worker caching minimizes repeated asset downloads and enables instant UI updates.
- Background sync avoids immediate retries, reducing network contention.
- Priority scoring uses lightweight calculations (Haversine, logarithmic decay) suitable for real-time updates.
- Clustering falls back gracefully when machine learning libraries are unavailable.
- WebSocket broadcasting scales with connected dashboards; consider rate-limiting and batching for very high loads.

## Troubleshooting Guide
Common issues and remedies:
- SMS confirmation not received:
  - Verify Twilio credentials and webhook URL.
  - Confirm the victim app displays the correct number and templates.
- SOS not appearing on dashboard:
  - Check WebSocket connectivity and CORS configuration.
  - Confirm SOS router returns success and broadcasts events.
- Offline SOS not syncing:
  - Ensure service worker is registered and background sync is enabled.
  - Verify the queue flushing logic runs after reconnection.
- Duplicate claim errors:
  - Confirm SOS status is not already claimed or resolved.
  - Ensure atomic claim logic is intact and database constraints are applied.

**Section sources**
- [backend/services/sms_service.py:55-94](file://backend/services/sms_service.py#L55-L94)
- [frontend/victim-app/sw.js:80-105](file://frontend/victim-app/sw.js#L80-L105)
- [backend/routers/rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [backend/routers/sos.py:131-136](file://backend/routers/sos.py#L131-L136)

## Conclusion
ResQnet’s key features combine AI-driven triage, dynamic prioritization, offline resilience, and real-time collaboration to deliver a robust disaster response platform. Together, they ensure that SOS signals are classified quickly, routed efficiently, and tracked transparently—while remaining functional even when connectivity is limited. These capabilities collectively enhance livesaving outcomes during emergencies.