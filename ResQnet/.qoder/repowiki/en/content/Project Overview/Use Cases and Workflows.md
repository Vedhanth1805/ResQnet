# Use Cases and Workflows

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [frontend/mobile/app.js](file://frontend/mobile/app.js)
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
This document presents comprehensive use cases and workflows for ResQnet, focusing on real-world emergency response scenarios. It covers:
- Victim workflow: from SOS submission through rescue completion, including voice triggers, SMS fallback, and offline queue processing
- Volunteer workflow: from registration through mission assignment and completion
- Administrator workflow: monitoring, resource allocation, and system management
- Multi-language support workflows
- Geographic clustering for resource deployment
- Priority-based rescue assignment
- Scenario-based examples demonstrating platform flexibility across emergency types

## Project Structure
ResQnet is organized into a FastAPI backend with SQLAlchemy models and service layers, plus frontend applications for victims and volunteers. The backend exposes REST APIs and WebSocket endpoints, integrates SMS via Twilio, and provides analytics for clustering and risk zones.

```mermaid
graph TB
subgraph "Frontend"
Mobile["Mobile App<br/>Victim PWA"]
Dashboard["Volunteer Dashboard"]
end
subgraph "Backend"
API["FastAPI App"]
Routers["Routers<br/>SOS / Volunteer / Rescue / Analytics / WS"]
Services["Services<br/>Severity AI / Priority Engine / Clustering / SMS / Routing"]
Models["SQLAlchemy Models<br/>SOS / Volunteer / Rescue"]
DB["Database"]
end
Mobile --> |"HTTP/S"| API
Dashboard --> |"HTTP/S"| API
API --> Routers
Routers --> Services
Routers --> Models
Services --> DB
Models --> DB
Dashboard --> |"WS"| API
Mobile --> |"WS"| API
```

**Diagram sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)
- [backend/routers/websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)

**Section sources**
- [README.md:30-45](file://README.md#L30-L45)
- [backend/main.py:76-98](file://backend/main.py#L76-L98)

## Core Components
- SOS Signal lifecycle: creation, severity classification, priority scoring, real-time updates, resolution
- Volunteer lifecycle: registration, GPS updates, mission assignment, status transitions
- Rescue mission lifecycle: claim, live tracking, status updates, completion
- Analytics: clustering, risk zones, priority lists, coverage metrics
- Communication: HTTP/S, WebSocket, SMS fallback via Twilio
- Offline-first: victim app supports background sync and queueing

**Section sources**
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
- [backend/routers/analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)
- [README.md:150-167](file://README.md#L150-L167)

## Architecture Overview
The system integrates AI-driven severity and priority scoring, spatial clustering, SMS fallback, and real-time dashboards. The victim app submits SOS signals with optional voice transcripts and GPS, which are processed asynchronously and broadcast to dashboards. Volunteers claim missions, update locations, and the system recalculates routes and ETAs.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant API as "SOS Router"
participant AI as "Severity AI"
participant Pri as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant SMS as "SMS Service"
Victim->>API : "POST /api/sos"
API->>AI : "classify(message)"
AI-->>API : "severity score/label"
API->>DB : "create SOSSignal"
API->>Pri : "calculate(priority)"
Pri-->>API : "priority_score"
API->>DB : "persist priority_score"
API->>WS : "broadcast new_sos"
alt "phone provided"
API->>SMS : "send confirmation"
SMS-->>Victim : "confirmation"
end
API-->>Victim : "SOS response"
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [backend/services/sms_service.py:96-104](file://backend/services/sms_service.py#L96-L104)

## Detailed Component Analysis

### Victim Workflow: SOS Submission to Rescue Completion
End-to-end flow from SOS submission to rescue completion, including voice triggers, SMS fallback, and offline queue processing.

```mermaid
sequenceDiagram
participant App as "Victim App"
participant SOS as "SOS Router"
participant AI as "Severity AI"
participant PRI as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant SMS as "SMS Service"
participant VolDash as "Volunteer Dashboard"
App->>App : "Capture GPS + optional voice transcript"
App->>SOS : "POST /api/sos"
SOS->>AI : "classify(message)"
AI-->>SOS : "score/label/confidence"
SOS->>DB : "insert SOSSignal"
SOS->>PRI : "compute priority_score"
PRI-->>SOS : "score"
SOS->>DB : "update priority_score"
SOS->>WS : "emit new_sos"
WS-->>VolDash : "real-time alert"
alt "phone present"
SOS->>SMS : "send confirmation"
end
App->>SOS : "GET /api/sos/{id}/tracking"
SOS->>DB : "lookup SOS + mission"
SOS-->>App : "volunteer + route + ETA"
App->>WS : "connect /ws/victim/{sos_id}"
loop "Live updates"
WS-->>App : "volunteer_moved / victim_update"
end
App->>SOS : "GET /api/sos/{id}/resolve"
SOS->>DB : "mark SOS resolved"
SOS->>WS : "emit sos_resolved"
```

Key features:
- Voice triggers: the victim app captures voice and live captions, optionally base64-encoded audio, and sends them with the SOS payload.
- Multi-language support: severity classifier supports multiple languages; the SOS router also supports manual translation to English.
- Offline-first: the victim app registers a service worker and queues submissions; background sync flushes when online.
- SMS fallback: Twilio inbound webhook parses incoming SOS messages and converts them to SOS signals.
- Real-time tracking: WebSocket channels deliver live volunteer location updates and ETA adjustments.

**Diagram sources**
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [backend/services/sms_service.py:352-406](file://backend/services/sms_service.py#L352-L406)

**Section sources**
- [README.md:117-130](file://README.md#L117-L130)
- [README.md:150-167](file://README.md#L150-L167)
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/sos.py:352-406](file://backend/routers/sos.py#L352-L406)
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)

### Volunteer Workflow: Registration to Mission Completion
Volunteer registration, GPS updates, mission assignment, live tracking, and mission completion.

```mermaid
sequenceDiagram
participant Dash as "Volunteer Dashboard"
participant VolAPI as "Volunteer Router"
participant ResAPI as "Rescue Router"
participant SOS as "SOS Router"
participant DB as "Database"
participant WS as "WebSocket Hub"
Dash->>VolAPI : "POST /api/volunteer/register"
VolAPI->>DB : "insert Volunteer"
VolAPI->>WS : "broadcast volunteer_joined"
Dash->>VolAPI : "PATCH /api/volunteer/{id}/location"
VolAPI->>DB : "update GPS + last_seen"
VolAPI->>WS : "broadcast volunteer_moved"
Dash->>ResAPI : "POST /api/rescue/claim/{sos_id}"
ResAPI->>DB : "validate SOS status"
ResAPI->>DB : "set SOS.status=claimed"
ResAPI->>DB : "create RescueMission"
ResAPI->>WS : "broadcast sos_claimed"
ResAPI->>WS : "broadcast victim_update"
loop "Live tracking"
Dash->>ResAPI : "PATCH /api/rescue/{mission_id}/status"
ResAPI->>DB : "update mission + SOS status"
ResAPI->>WS : "broadcast mission_update"
end
```

Duplicate prevention ensures a single volunteer claims a given SOS. Live tracking updates volunteer position and recalculates ETA.

**Diagram sources**
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)
- [backend/routers/rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)

**Section sources**
- [README.md:216-224](file://README.md#L216-L224)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

### Administrator Workflow: Monitoring, Resource Allocation, and System Management
Administrative capabilities include real-time dashboards, analytics, and system statistics.

```mermaid
sequenceDiagram
participant Admin as "Administrator"
participant Dash as "Volunteer Dashboard"
participant Ana as "Analytics Router"
participant Clu as "Clustering Service"
participant DB as "Database"
Admin->>Dash : "view live SOS map + heatmap"
Dash->>Ana : "GET /api/analytics/heatmap"
Ana->>DB : "select active/claimed SOS"
Ana->>Clu : "cluster_sos_signals()"
Clu-->>Ana : "clusters + heatmap"
Ana-->>Dash : "clustered data"
Admin->>Dash : "view risk zones"
Dash->>Ana : "GET /api/analytics/risk-zones"
Ana->>DB : "select SOS history"
Ana->>Clu : "get_risk_zones()"
Clu-->>Ana : "risk polygons"
Ana-->>Dash : "risk zones"
Admin->>Dash : "view priority list"
Dash->>Ana : "GET /api/analytics/priority-list"
Ana->>DB : "select active SOS order by priority"
Ana-->>Dash : "priority-sorted list"
Admin->>Dash : "view system stats"
Dash->>Ana : "GET /api/analytics/stats"
Ana->>DB : "aggregate counts"
Ana-->>Dash : "SOS/Volunteer/Mission stats"
```

Administrators can monitor coverage, average response distances, and dispatch resources accordingly.

**Diagram sources**
- [backend/routers/analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)
- [backend/routers/analytics.py:31-38](file://backend/routers/analytics.py#L31-L38)
- [backend/routers/analytics.py:41-51](file://backend/routers/analytics.py#L41-L51)
- [backend/routers/analytics.py:125-169](file://backend/routers/analytics.py#L125-L169)

**Section sources**
- [backend/routers/analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

### Multi-Language Support Workflows
- Message classification: severity AI supports keywords in English, Hindi, Tamil, Telugu, Kannada, and Malayalam.
- SMS parsing: inbound SMS detection identifies SOS keywords in multiple languages and extracts coordinates or defaults to Chennai.
- Translation: SOS transcripts can be translated to English either manually or via background task.

```mermaid
flowchart TD
Start(["Incoming Message"]) --> DetectLang["Detect Language"]
DetectLang --> Classify["Severity Classification"]
Classify --> Translate{"Voice Transcript<br/>Non-English?"}
Translate --> |Yes| BGTask["Background Translation to English"]
Translate --> |No| Done["Proceed"]
BGTask --> Done
Done --> End(["Ready for Dispatch"])
```

**Diagram sources**
- [backend/services/severity_ai.py:25-87](file://backend/services/severity_ai.py#L25-L87)
- [backend/services/sms_service.py:120-127](file://backend/services/sms_service.py#L120-L127)
- [backend/routers/sos.py:57-87](file://backend/routers/sos.py#L57-L87)

**Section sources**
- [README.md:227-236](file://README.md#L227-L236)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/routers/sos.py:189-231](file://backend/routers/sos.py#L189-L231)

### Geographic Clustering and Risk Zones
Spatial clustering groups nearby SOS signals into clusters and generates heatmap overlays. Risk zones predict high-risk areas based on SOS density grids.

```mermaid
flowchart TD
Fetch(["Fetch Active SOS"]) --> Cluster["DBSCAN Clustering"]
Cluster --> Heatmap["Build Heatmap Points"]
Heatmap --> Output1["Clusters + Noise + Heatmap"]
Fetch --> Grid["Grid Density Analysis"]
Grid --> Risk["Risk Polygons"]
Risk --> Output2["Risk Zones"]
```

**Diagram sources**
- [backend/routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [backend/routers/analytics.py:31-38](file://backend/routers/analytics.py#L31-L38)
- [backend/services/clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

**Section sources**
- [README.md:61-67](file://README.md#L61-L67)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

### Priority-Based Rescue Assignment
Priority scoring combines severity, time decay, proximity to volunteers, and risk zone bonuses. Administrators can review priority lists to allocate resources effectively.

```mermaid
flowchart TD
Start(["SOS Created"]) --> Severity["Severity Score"]
Severity --> Time["Time Decay"]
Time --> Proximity["Proximity to Nearest Active Volunteer"]
Proximity --> Risk["Risk Zone Bonus"]
Risk --> Total["Total Priority Score (0–100)"]
Total --> Assign["Dispatch Highest Priority First"]
```

**Diagram sources**
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/routers/analytics.py:41-51](file://backend/routers/analytics.py#L41-L51)

**Section sources**
- [README.md:56-59](file://README.md#L56-L59)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

### Scenario-Based Examples
- Earthquake in a multi-language urban area:
  - Victims submit SOS via voice or SMS; severity AI classifies messages in Hindi/Tamil/English; SMS fallback handles low-connectivity areas; priority engine prioritizes older, distant, or high-risk signals; administrators deploy specialized volunteers (medical/search/fire) based on risk zones and priority lists.
- Flood evacuation:
  - Crowd-reported SOS signals increase urgency; SMS templates guide victims to include city names or GPS; clustering highlights hotspots; volunteers receive targeted alerts; real-time tracking keeps victims informed.
- Rural disaster with intermittent connectivity:
  - Offline queue processing ensures SOS submissions persist; background sync flushes when connectivity returns; SMS confirmation confirms receipt; WebSocket updates resume upon reconnect.

**Section sources**
- [README.md:205-213](file://README.md#L205-L213)
- [README.md:150-167](file://README.md#L150-L167)
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

## Dependency Analysis
The SOS router orchestrates severity classification, priority computation, broadcasting, and SMS confirmation. The rescue router enforces duplicate prevention and manages mission lifecycles. The analytics router aggregates data for clustering and risk zones. The WebSocket router provides real-time updates to dashboards and victim tracking channels.

```mermaid
graph LR
SOS_R["SOS Router"] --> Severity["Severity AI"]
SOS_R --> Priority["Priority Engine"]
SOS_R --> SMS["SMS Service"]
SOS_R --> WS["WebSocket Router"]
SOS_R --> ModelS["SOSSignal Model"]
Res_R["Rescue Router"] --> ModelR["RescueMission Model"]
Res_R --> ModelS
Res_R --> ModelV["Volunteer Model"]
Res_R --> WS
Vol_R["Volunteer Router"] --> ModelV
Vol_R --> WS
Ana_R["Analytics Router"] --> Cluster["Clustering Service"]
Ana_R --> ModelS
Ana_R --> ModelV
Ana_R --> ModelR
WS --> Dash["Volunteer Dashboard"]
WS --> VictimWS["/ws/victim/{sos_id}"]
```

**Diagram sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/volunteer.py:41-88](file://backend/routers/volunteer.py#L41-L88)
- [backend/routers/analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)
- [backend/routers/websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)

**Section sources**
- [backend/routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [backend/routers/rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [backend/routers/analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)

## Performance Considerations
- Priority scoring uses logarithmic time decay and proximity scaling to balance load across older and nearby signals.
- Clustering leverages DBSCAN with haversine distance for scalable hotspot detection; falls back gracefully when dependencies are missing.
- WebSocket broadcast maintains connection counts and selectively targets victim channels to reduce overhead.
- Background tasks handle translation to avoid blocking request-response cycles.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- Duplicate rescue claims: the rescue router prevents claiming an already-claimed or resolved SOS; ensure status checks before claiming.
- SMS confirmation failures: verify Twilio credentials; the system operates in simulation mode when credentials are missing.
- Translation provider unavailability: manual translation endpoint returns a gateway error if translation service is down.
- WebSocket disconnections: victim tracking reconnects automatically; verify subscription payloads and SOS existence.

**Section sources**
- [README.md:216-224](file://README.md#L216-L224)
- [backend/routers/rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/routers/sos.py:211-225](file://backend/routers/sos.py#L211-L225)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

## Conclusion
ResQnet’s workflows integrate offline-first victim apps, robust SMS fallback, AI-driven severity and priority scoring, geographic clustering, and real-time dashboards. The platform supports diverse emergency types and environments through multi-language capabilities, priority-based assignment, and flexible resource deployment strategies.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices
- API endpoints and WebSocket events are documented in the project README.
- Demo mode seeds realistic SOS and volunteer data for demonstration.

**Section sources**
- [README.md:71-114](file://README.md#L71-L114)
- [README.md:205-213](file://README.md#L205-L213)