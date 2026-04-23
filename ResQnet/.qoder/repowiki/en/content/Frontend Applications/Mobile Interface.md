# Mobile Interface

<cite>
**Referenced Files in This Document**
- [frontend/mobile/index.html](file://frontend/mobile/index.html)
- [frontend/mobile/app.js](file://frontend/mobile/app.js)
- [frontend/mobile/styles.css](file://frontend/mobile/styles.css)
- [frontend/mobile/sw.js](file://frontend/mobile/sw.js)
- [frontend/mobile/manifest.json](file://frontend/mobile/manifest.json)
- [backend/main.py](file://backend/main.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)
- [frontend/victim-app/app.js](file://frontend/victim-app/app.js)
- [frontend/victim-app/sw.js](file://frontend/victim-app/sw.js)
- [frontend/victim-app/manifest.json](file://frontend/victim-app/manifest.json)
- [frontend/victim-dashboard/index.html](file://frontend/victim-dashboard/index.html)
- [frontend/victim-dashboard/app.js](file://frontend/victim-dashboard/app.js)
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
This document describes the ResQnet Mobile Interface for the touch-optimized emergency response application. It focuses on the mobile-first responsive design, offline-first capabilities, simplified SOS submission, voice command integration, live tracking, and Progressive Web App features tailored for mobile browsers. It also covers mobile-specific WebSocket handling, touch gesture recognition, browser compatibility, and performance optimization for low-end devices.

## Project Structure
The mobile interface is implemented as a standalone Progressive Web App mounted under the backend’s static file serving. The victim app (offline-first) and the mobile SOS app share the same backend APIs and WebSocket infrastructure.

```mermaid
graph TB
subgraph "Backend"
M["FastAPI main.py"]
R1["SOS router<br/>routers/sos.py"]
R2["WebSocket router<br/>routers/websocket_router.py"]
DB["SOSSignal model<br/>models/sos.py"]
end
subgraph "Mobile App"
IDX["mobile/index.html"]
APP["mobile/app.js"]
CSS["mobile/styles.css"]
SW["mobile/sw.js"]
MAN["mobile/manifest.json"]
end
subgraph "Victim App (Offline-First)"
VIIDX["victim-app/index.html"]
VIAPP["victim-app/app.js"]
VISW["victim-app/sw.js"]
VIMAN["victim-app/manifest.json"]
end
M --> R1
M --> R2
R1 --> DB
IDX --> APP
APP --> R1
APP --> R2
APP --> SW
IDX --> CSS
IDX --> MAN
VIIDX --> VIAPP
VIAPP --> VISW
VIIDX --> VIMAN
```

**Diagram sources**
- [backend/main.py:100-111](file://backend/main.py#L100-L111)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/victim-app/app.js:528-547](file://frontend/victim-app/app.js#L528-L547)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)

**Section sources**
- [backend/main.py:100-111](file://backend/main.py#L100-L111)
- [frontend/mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [frontend/mobile/app.js:360-366](file://frontend/mobile/app.js#L360-L366)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [frontend/victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)

## Core Components
- Mobile SOS app: Touch-optimized UI with large buttons, simplified navigation, voice recording, and live tracking.
- Offline-first service worker: Caches assets and queues SOS submissions for later delivery.
- Progressive Web App: Manifest enables installation, standalone display, and theme integration.
- Backend APIs: SOS submission, tracking, and WebSocket endpoints for live updates.
- Live map: Leaflet-based rendering of victim and volunteer positions with route visualization.

**Section sources**
- [frontend/mobile/index.html:25-93](file://frontend/mobile/index.html#L25-L93)
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [frontend/mobile/app.js:208-260](file://frontend/mobile/app.js#L208-L260)
- [frontend/mobile/app.js:327-347](file://frontend/mobile/app.js#L327-L347)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

## Architecture Overview
The mobile interface integrates with the backend via HTTP and WebSocket. On load, the app registers a service worker for offline caching and offline queueing. SOS submission sends structured data including location, language, optional text, and optional voice transcription/audio. Live tracking updates are delivered via WebSocket and periodically refreshed via polling.

```mermaid
sequenceDiagram
participant U as "User"
participant UI as "Mobile UI<br/>mobile/index.html + app.js"
participant SW as "Service Worker<br/>mobile/sw.js"
participant API as "Backend API<br/>routers/sos.py"
participant WS as "WebSocket Hub<br/>websocket_router.py"
U->>UI : "Tap SEND SOS NOW"
UI->>UI : "Collect location + payload"
UI->>SW : "POST /api/sos"
alt Online
SW->>API : "Forward request"
API-->>SW : "HTTP 200 with SOS id"
SW-->>UI : "Success"
else Offline
SW->>SW : "Cache payload to queue"
SW-->>UI : "HTTP 202 queued"
end
UI->>WS : "Connect /ws/victim/{sos_id}"
WS-->>UI : "Live updates (volunteer moved, ETA)"
UI->>UI : "Periodic polling /api/sos/{id}/tracking"
```

**Diagram sources**
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [frontend/mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)
- [frontend/mobile/app.js:309-325](file://frontend/mobile/app.js#L309-L325)
- [frontend/mobile/sw.js:57-78](file://frontend/mobile/sw.js#L57-L78)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

## Detailed Component Analysis

### Mobile UI and Interaction Model
- Responsive design: Grid-based cards, large touch targets, and readable typography optimized for small screens.
- Status indicators: GPS lock and network mode display to inform the user.
- Input controls: Language selector, text area for incident details, voice recording controls, and transcript display.
- Action buttons: Primary SOS button with feedback, secondary Track Rescue and Live Tracking buttons.
- Live tracking: Volunteer info, ETA/distance, embedded map preview, and WebSocket-driven updates.

```mermaid
flowchart TD
Start(["Load mobile app"]) --> RegSW["Register Service Worker"]
RegSW --> FetchLoc["Get Device Location"]
FetchLoc --> UIReady{"Location Available?"}
UIReady --> |Yes| EnableSOS["Enable SOS button"]
UIReady --> |No| ShowPrompt["Show GPS prompt"]
EnableSOS --> VoiceOpt["Voice recording toggle"]
VoiceOpt --> Record["Start/Stop recording"]
Record --> Transcript["Display transcript"]
Transcript --> Submit["Submit SOS"]
Submit --> Track["Track Rescue"]
Track --> WS["WebSocket updates"]
Track --> Poll["Poll tracking endpoint"]
WS --> Map["Render route on map"]
Poll --> Map
```

**Diagram sources**
- [frontend/mobile/index.html:25-93](file://frontend/mobile/index.html#L25-L93)
- [frontend/mobile/app.js:43-61](file://frontend/mobile/app.js#L43-L61)
- [frontend/mobile/app.js:86-143](file://frontend/mobile/app.js#L86-L143)
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [frontend/mobile/app.js:208-260](file://frontend/mobile/app.js#L208-L260)
- [frontend/mobile/app.js:262-307](file://frontend/mobile/app.js#L262-L307)
- [frontend/mobile/app.js:327-347](file://frontend/mobile/app.js#L327-L347)

**Section sources**
- [frontend/mobile/styles.css:16-182](file://frontend/mobile/styles.css#L16-L182)
- [frontend/mobile/index.html:13-99](file://frontend/mobile/index.html#L13-L99)
- [frontend/mobile/app.js:1-36](file://frontend/mobile/app.js#L1-L36)
- [frontend/mobile/app.js:360-366](file://frontend/mobile/app.js#L360-L366)

### Offline Operation and Background Sync
- Service Worker caches core assets and intercepts SOS submissions.
- When offline, POSTs to /api/sos are queued in Cache Storage and reported to the UI.
- On reconnection, the queue is flushed to the backend.
- The victim app demonstrates a similar pattern with background sync registration.

```mermaid
flowchart TD
A["User submits SOS"] --> B{"Network available?"}
B --> |Yes| C["Fetch POST /api/sos"]
C --> D{"OK?"}
D --> |Yes| E["Success response"]
D --> |No| F["Queue payload in SW cache"]
B --> |No| F
F --> G["Respond 202 queued"]
G --> H["UI shows queued state"]
H --> I["On reconnect, SW flushes queue"]
I --> J["Retry failed requests"]
J --> K["Notify UI of synced items"]
```

**Diagram sources**
- [frontend/mobile/sw.js:13-17](file://frontend/mobile/sw.js#L13-L17)
- [frontend/mobile/sw.js:57-78](file://frontend/mobile/sw.js#L57-L78)
- [frontend/mobile/sw.js:80-105](file://frontend/mobile/sw.js#L80-L105)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)

**Section sources**
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)

### Simplified SOS Submission and Voice Integration
- SOS payload includes latitude/longitude, language, optional message, optional voice transcript, and optional base64-encoded voice note.
- Voice recording uses MediaRecorder; SpeechRecognition captures live transcripts.
- Language selection dynamically switches recognition language.
- Submission handles errors gracefully and resets UI state.

```mermaid
sequenceDiagram
participant UI as "Mobile UI"
participant GR as "Geolocation API"
participant MR as "MediaRecorder"
participant SR as "SpeechRecognition"
participant API as "Backend /api/sos"
UI->>GR : "getCurrentPosition()"
GR-->>UI : "Coordinates"
UI->>MR : "start()"
MR-->>UI : "audio blobs"
UI->>SR : "start()"
SR-->>UI : "transcript"
UI->>API : "POST SOS payload"
API-->>UI : "SOS id + status"
```

**Diagram sources**
- [frontend/mobile/app.js:43-61](file://frontend/mobile/app.js#L43-L61)
- [frontend/mobile/app.js:86-143](file://frontend/mobile/app.js#L86-L143)
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)

**Section sources**
- [frontend/mobile/app.js:63-84](file://frontend/mobile/app.js#L63-L84)
- [frontend/mobile/app.js:86-143](file://frontend/mobile/app.js#L86-L143)
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [backend/routers/sos.py:31-42](file://backend/routers/sos.py#L31-L42)

### Live Tracking and Map Visualization
- After SOS submission, the app fetches tracking data and renders a route between victim and assigned volunteer.
- WebSocket provides real-time updates; polling ensures resilience if WebSocket drops.
- Map markers and route polyline update dynamically.

```mermaid
sequenceDiagram
participant UI as "Mobile UI"
participant API as "Backend /api/sos/{id}/tracking"
participant WS as "WebSocket /ws/victim/{id}"
UI->>API : "GET tracking"
API-->>UI : "volunteer + route data"
UI->>UI : "drawRouteMap()"
UI->>WS : "connect"
WS-->>UI : "volunteer_moved / victim_update"
UI->>UI : "handleLiveUpdate()"
UI->>API : "poll every 10s"
```

**Diagram sources**
- [frontend/mobile/app.js:208-260](file://frontend/mobile/app.js#L208-L260)
- [frontend/mobile/app.js:262-307](file://frontend/mobile/app.js#L262-L307)
- [frontend/mobile/app.js:309-325](file://frontend/mobile/app.js#L309-L325)
- [frontend/mobile/app.js:327-347](file://frontend/mobile/app.js#L327-L347)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [frontend/mobile/app.js:208-260](file://frontend/mobile/app.js#L208-L260)
- [frontend/mobile/app.js:262-307](file://frontend/mobile/app.js#L262-L307)
- [frontend/mobile/app.js:327-347](file://frontend/mobile/app.js#L327-L347)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)

### Progressive Web App Features
- Manifest defines app metadata, display mode, icons, and orientation.
- Service Worker caches assets and manages offline queue.
- Standalone installation prompts and home screen integration are supported by the manifest and SW registration.

```mermaid
graph LR
MAN["Manifest.json"] --> SWREG["Service Worker Registration"]
SWREG --> CACHE["Cache Assets"]
CACHE --> FETCH["Intercept /api/sos POST"]
FETCH --> QUEUE["Queue on fail"]
QUEUE --> FLUSH["Flush on reconnect"]
```

**Diagram sources**
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/mobile/app.js:360-366](file://frontend/mobile/app.js#L360-L366)

**Section sources**
- [frontend/mobile/manifest.json:1-22](file://frontend/mobile/manifest.json#L1-L22)
- [frontend/mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [frontend/mobile/app.js:360-366](file://frontend/mobile/app.js#L360-L366)

### Backend Integration and Data Model
- SOS creation endpoint accepts structured payload and triggers severity classification, priority scoring, and WebSocket broadcast.
- Tracking endpoint returns assigned volunteer and route data for live visualization.
- WebSocket hub supports subscription to victim-specific channels for targeted updates.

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
+float priority_score
+Text route_polyline
+int eta_seconds
+int distance_meters
}
class SOSRouter {
+submit_sos(data)
+get_sos_tracking(sos_id)
}
class WebSocketManager {
+broadcast(message)
+subscribe_to_sos(websocket, sos_id)
}
SOSRouter --> SOSSignal : "creates/updates"
SOSRouter --> WebSocketManager : "broadcasts"
```

**Diagram sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)

**Section sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

## Dependency Analysis
- The mobile app depends on:
  - Backend SOS API for submission and tracking.
  - WebSocket endpoint for live updates.
  - Service Worker for offline caching and queueing.
  - Leaflet for map rendering.
- Coupling:
  - UI components are loosely coupled to backend via HTTP/WebSocket.
  - Service Worker isolates offline concerns from the UI.
- Cohesion:
  - App logic is centralized in app.js with clear separation of concerns (location, voice, submission, tracking).

```mermaid
graph TB
UI["mobile/app.js"] --> API["/api/sos (+/tracking)"]
UI --> WS["/ws/victim/{id}"]
UI --> MAP["Leaflet map"]
UI --> SW["mobile/sw.js"]
API --> DB["SOSSignal model"]
WS --> Hub["WebSocket manager"]
```

**Diagram sources**
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [frontend/mobile/app.js:208-260](file://frontend/mobile/app.js#L208-L260)
- [frontend/mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)
- [frontend/mobile/app.js:327-347](file://frontend/mobile/app.js#L327-L347)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/sos.py:234-292](file://backend/routers/sos.py#L234-L292)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)

**Section sources**
- [frontend/mobile/app.js:145-190](file://frontend/mobile/app.js#L145-L190)
- [frontend/mobile/app.js:208-260](file://frontend/mobile/app.js#L208-L260)
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

## Performance Considerations
- Battery-efficient location tracking:
  - Uses high-accuracy mode with reasonable timeouts and maximum age to balance freshness and power usage.
- Reduced network churn:
  - Polling interval for tracking is set to a moderate cadence to minimize wake-ups.
- Lightweight UI:
  - Minimal DOM and CSS animations reduce rendering overhead on low-end devices.
- Offline-first design:
  - Caching reduces repeated asset downloads and improves perceived performance.
- Image and icon assets:
  - SVG icons and minimal images reduce bandwidth and memory footprint.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- GPS not available:
  - The app displays a clear status and prompts the user to grant location access.
- Microphone permission denied:
  - The app informs the user and disables recording controls.
- Network failures during SOS:
  - The app queues the SOS and notifies the user; the Service Worker flushes the queue on reconnect.
- WebSocket disconnections:
  - The app reconnects automatically and continues polling for updates.
- Map rendering issues:
  - The app initializes the map only when needed and updates markers and routes efficiently.

**Section sources**
- [frontend/mobile/app.js:43-61](file://frontend/mobile/app.js#L43-L61)
- [frontend/mobile/app.js:86-143](file://frontend/mobile/app.js#L86-L143)
- [frontend/mobile/sw.js:57-78](file://frontend/mobile/sw.js#L57-L78)
- [frontend/mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)
- [frontend/mobile/app.js:309-325](file://frontend/mobile/app.js#L309-L325)

## Conclusion
The ResQnet Mobile Interface delivers a robust, offline-first emergency response experience optimized for touch interaction and constrained environments. Its integration with backend APIs and WebSocket hubs ensures timely, accurate updates, while the PWA features enable reliable installation and operation across diverse mobile platforms.