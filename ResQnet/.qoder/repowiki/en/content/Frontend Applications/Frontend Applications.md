# Frontend Applications

<cite>
**Referenced Files in This Document**
- [victim-app/index.html](file://frontend/victim-app/index.html)
- [victim-app/app.js](file://frontend/victim-app/app.js)
- [victim-app/sw.js](file://frontend/victim-app/sw.js)
- [victim-app/manifest.json](file://frontend/victim-app/manifest.json)
- [mobile/index.html](file://frontend/mobile/index.html)
- [mobile/app.js](file://frontend/mobile/app.js)
- [mobile/sw.js](file://frontend/mobile/sw.js)
- [dashboard/index.html](file://frontend/dashboard/index.html)
- [dashboard/app.js](file://frontend/dashboard/app.js)
- [volunteer-dashboard/index.html](file://frontend/volunteer-dashboard/index.html)
- [volunteer-dashboard/app.js](file://frontend/volunteer-dashboard/app.js)
- [victim-dashboard/index.html](file://frontend/victim-dashboard/index.html)
- [victim-dashboard/app.js](file://frontend/victim-dashboard/app.js)
- [victim-tracker/index.html](file://frontend/victim-tracker/index.html)
- [victim-tracker/app.js](file://frontend/victim-tracker/app.js)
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
This document describes the ResQnet frontend applications that serve distinct emergency response roles:
- Victim app (PWA): Offline-first SOS with voice trigger, GPS capture, background sync, and rescue tracking.
- Volunteer dashboard (two variants): Real-time map visualization, color-coded SOS markers, mission controls, and WebSocket-driven live updates.
- Mobile interface: Touch-optimized SOS submission, voice capture, and integrated rescue tracking.
- Victim tracker: Real-time location sharing and rescue progress visualization.
It covers Progressive Web App features, service worker offline behavior, client-side state management, WebSocket integration, responsive design, browser compatibility, and performance for low-bandwidth environments.

## Project Structure
The frontend is organized by functional role and platform:
- Victim app (PWA): offline-first, voice-trigger, GPS, rescue tracking, and offline queue.
- Volunteer dashboards: two implementations (dashboard and volunteer-dashboard) with live feeds, maps, and mission controls.
- Mobile interface: simplified SOS submission and tracking.
- Victim tracker: dedicated page for real-time rescue progress.
- Shared libraries: Leaflet.js for maps and heatmap visualization.

```mermaid
graph TB
subgraph "Victim App (PWA)"
VA_Index["victim-app/index.html"]
VA_App["victim-app/app.js"]
VA_SW["victim-app/sw.js"]
VA_Manifest["victim-app/manifest.json"]
end
subgraph "Mobile Interface"
M_Index["mobile/index.html"]
M_App["mobile/app.js"]
M_SW["mobile/sw.js"]
end
subgraph "Dashboards"
D_Index["dashboard/index.html"]
D_App["dashboard/app.js"]
VD_Index["volunteer-dashboard/index.html"]
VD_App["volunteer-dashboard/app.js"]
end
subgraph "Tracker"
VT_Index["victim-tracker/index.html"]
VT_App["victim-tracker/app.js"]
VBD_Index["victim-dashboard/index.html"]
VBD_App["victim-dashboard/app.js"]
end
VA_Index --> VA_App
VA_App --> VA_SW
VA_Index --> VA_Manifest
M_Index --> M_App
M_App --> M_SW
D_Index --> D_App
VD_Index --> VD_App
VT_Index --> VT_App
VBD_Index --> VBD_App
```

**Diagram sources**
- [victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [victim-app/app.js:1-1095](file://frontend/victim-app/app.js#L1-L1095)
- [victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [mobile/app.js:1-366](file://frontend/mobile/app.js#L1-L366)
- [mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)
- [dashboard/index.html:1-107](file://frontend/dashboard/index.html#L1-L107)
- [dashboard/app.js:1-255](file://frontend/dashboard/app.js#L1-L255)
- [volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [volunteer-dashboard/app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)
- [victim-tracker/index.html:1-460](file://frontend/victim-tracker/index.html#L1-L460)
- [victim-tracker/app.js:1-431](file://frontend/victim-tracker/app.js#L1-L431)
- [victim-dashboard/index.html:1-99](file://frontend/victim-dashboard/index.html#L1-L99)
- [victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)

**Section sources**
- [victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [dashboard/index.html:1-107](file://frontend/dashboard/index.html#L1-L107)
- [volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [victim-tracker/index.html:1-460](file://frontend/victim-tracker/index.html#L1-L460)
- [victim-dashboard/index.html:1-99](file://frontend/victim-dashboard/index.html#L1-L99)

## Core Components
- Victim app (PWA)
  - Offline-first architecture with service worker caching and offline SOS queue.
  - Voice trigger system using speech recognition APIs.
  - GPS acquisition and accuracy display.
  - Rescue tracking with embedded Leaflet map and live updates via WebSocket.
  - Multilingual UI with dynamic language switching and RTL support.
  - Offline options: SMS SOS and LAN hotspot mode.
- Volunteer dashboards
  - Real-time SOS feed and tactical heatmap.
  - Color-coded SOS markers and route highlighting.
  - Volunteer registration and claiming missions.
  - WebSocket-driven live updates for new SOS and status changes.
- Mobile interface
  - Touch-optimized SOS submission with voice recording and transcript.
  - Integrated rescue tracking with live map and ETA.
  - WebSocket and polling for live updates.
- Victim tracker
  - Dedicated page for real-time rescue progress with ETA, distance, and live map.
  - WebSocket and periodic polling for updates.
  - Share location and call volunteer actions.

**Section sources**
- [victim-app/app.js:1-1095](file://frontend/victim-app/app.js#L1-L1095)
- [dashboard/app.js:1-255](file://frontend/dashboard/app.js#L1-L255)
- [volunteer-dashboard/app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)
- [mobile/app.js:1-366](file://frontend/mobile/app.js#L1-L366)
- [victim-tracker/app.js:1-431](file://frontend/victim-tracker/app.js#L1-L431)

## Architecture Overview
The frontend relies on:
- Leaflet.js for map visualization and heatmap overlays.
- WebSocket connections for real-time updates across dashboards and trackers.
- Service workers for offline caching and background sync of SOS submissions.
- Responsive design patterns for mobile touch interaction and accessibility.

```mermaid
graph TB
Client_VA["Victim App (PWA)"]
Client_M["Mobile Interface"]
Client_Dash["Dashboard"]
Client_VD["Volunteer Dashboard"]
Client_VT["Victim Tracker"]
Client_VBD["Victim Dashboard Page"]
WS["WebSocket Server"]
API["Backend API"]
SW_VA["Service Worker (VA)"]
SW_M["Service Worker (Mobile)"]
Client_VA --> API
Client_M --> API
Client_Dash --> API
Client_VD --> API
Client_VT --> API
Client_VBD --> API
Client_VA --> WS
Client_Dash --> WS
Client_VD --> WS
Client_VT --> WS
Client_VA -. offline queue .-> SW_VA
Client_M -. offline cache .-> SW_M
SW_VA --> API
SW_M --> API
```

**Diagram sources**
- [victim-app/app.js:528-547](file://frontend/victim-app/app.js#L528-L547)
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [volunteer-dashboard/app.js:6-31](file://frontend/volunteer-dashboard/app.js#L6-L31)
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)
- [victim-tracker/app.js:100-124](file://frontend/victim-tracker/app.js#L100-L124)
- [victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

## Detailed Component Analysis

### Victim App (PWA)
- Offline-first behavior
  - Service worker registers and intercepts network requests.
  - Network-first strategy for static assets; API responses are not cached.
  - SOS POSTs are queued offline and flushed on reconnect via background sync.
- Voice trigger system
  - SpeechRecognition API used to detect “SOS” phrases.
  - Automatic SOS submission after three triggers.
- GPS capture
  - Geolocation watch with accuracy display and status indicators.
- Rescue tracking
  - Embedded Leaflet map showing victim and volunteer positions.
  - Live route visualization and periodic updates.
- Offline options
  - SMS SOS panel with templates and copy-to-clipboard.
  - LAN hotspot mode to route SOS via local IP.
- Progressive Web App
  - Manifest defines standalone display, theme color, icons, and shortcuts.
  - Install banner and iOS-specific tip.

```mermaid
sequenceDiagram
participant U as "User"
participant VA as "Victim App"
participant SW as "Service Worker"
participant API as "Backend API"
U->>VA : "Click SOS"
VA->>VA : "Collect GPS + message + voice"
VA->>API : "POST /api/sos/"
alt "Network OK"
API-->>VA : "200 OK + SOS id"
VA->>VA : "Show success state"
else "Offline"
API-->>SW : "Fail"
SW->>SW : "Cache request + postMessage()"
SW-->>VA : "Queued notification"
VA->>VA : "Store in offline queue"
end
```

**Diagram sources**
- [victim-app/app.js:247-277](file://frontend/victim-app/app.js#L247-L277)
- [victim-app/sw.js:57-78](file://frontend/victim-app/sw.js#L57-L78)

**Section sources**
- [victim-app/index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [victim-app/app.js:1-1095](file://frontend/victim-app/app.js#L1-L1095)
- [victim-app/sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [victim-app/manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)

### Volunteer Dashboards
- Dashboard (dashboard)
  - Live SOS feed with severity badges and action buttons.
  - Real-time heatmap overlay and color-coded SOS markers.
  - Volunteer registration and claiming missions.
  - WebSocket updates for new SOS and status changes.
- Volunteer dashboard (volunteer-dashboard)
  - Similar live feed and map with severity classification and translation.
  - Volunteer profile and GPS location capture.
  - WebSocket connection with automatic reconnect.

```mermaid
sequenceDiagram
participant Dash as "Dashboard"
participant WS as "WebSocket"
participant API as "Backend API"
API-->>WS : "Push new_sos / sos_update"
WS-->>Dash : "JSON payload"
Dash->>Dash : "Render feed + map markers"
Dash->>API : "POST /api/rescue/claim/{id}"
API-->>WS : "mission_update"
WS-->>Dash : "Update SOS status"
Dash->>Dash : "Refresh stats + heatmap"
```

**Diagram sources**
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [volunteer-dashboard/app.js:22-31](file://frontend/volunteer-dashboard/app.js#L22-L31)

**Section sources**
- [dashboard/index.html:1-107](file://frontend/dashboard/index.html#L1-L107)
- [dashboard/app.js:1-255](file://frontend/dashboard/app.js#L1-L255)
- [volunteer-dashboard/index.html:1-147](file://frontend/volunteer-dashboard/index.html#L1-L147)
- [volunteer-dashboard/app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)

### Mobile Interface
- Touch-optimized UI for SOS submission, voice recording, and rescue tracking.
- Uses Leaflet for live map visualization and route drawing.
- WebSocket connection for real-time updates with fallback polling.
- Service worker caching for offline availability.

```mermaid
flowchart TD
Start(["Open Mobile Interface"]) --> GPS["Get Device GPS"]
GPS --> Ready{"GPS Available?"}
Ready --> |Yes| Capture["Capture Voice + Message"]
Ready --> |No| Prompt["Prompt to Allow GPS"]
Capture --> Submit["Submit SOS to /api/sos"]
Submit --> Track["Enable Track Rescue"]
Track --> WS["Connect WebSocket /api/ws"]
WS --> Live["Live Updates Every 10s"]
Live --> Map["Update Map + ETA"]
```

**Diagram sources**
- [mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [mobile/app.js:1-366](file://frontend/mobile/app.js#L1-L366)
- [mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

**Section sources**
- [mobile/index.html:1-100](file://frontend/mobile/index.html#L1-L100)
- [mobile/app.js:1-366](file://frontend/mobile/app.js#L1-L366)
- [mobile/sw.js:1-18](file://frontend/mobile/sw.js#L1-L18)

### Victim Tracker
- Dedicated page for real-time rescue progress with ETA, distance, and live map.
- WebSocket and periodic polling for updates.
- Share location and call volunteer actions.

```mermaid
sequenceDiagram
participant VT as "Victim Tracker"
participant WS as "WebSocket"
participant API as "Backend API"
VT->>API : "GET /api/sos/{id}/tracking"
API-->>VT : "Initial tracking data"
VT->>WS : "Connect ws : //host/ws/victim/{id}"
loop Every 10s
VT->>API : "GET /api/sos/{id}/tracking"
end
WS-->>VT : "volunteer_moved / victim_update"
VT->>VT : "Update ETA, distance, map"
```

**Diagram sources**
- [victim-tracker/index.html:1-460](file://frontend/victim-tracker/index.html#L1-L460)
- [victim-tracker/app.js:1-431](file://frontend/victim-tracker/app.js#L1-L431)

**Section sources**
- [victim-tracker/index.html:1-460](file://frontend/victim-tracker/index.html#L1-L460)
- [victim-tracker/app.js:1-431](file://frontend/victim-tracker/app.js#L1-L431)

### Victim Dashboard
- Real-time SOS status, assigned volunteer, and live map.
- Periodic polling and optional translation of voice transcripts.

**Section sources**
- [victim-dashboard/index.html:1-99](file://frontend/victim-dashboard/index.html#L1-L99)
- [victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)

## Dependency Analysis
- Client-side state management
  - Victim app maintains GPS, SOS state, offline queue, and rescue tracking in memory and localStorage.
  - Mobile app tracks location, recording state, SOS ID, and live tracking intervals.
  - Dashboards maintain SOS lists, volunteer info, and map layers.
- WebSocket integration
  - All dashboards and trackers connect to backend WebSocket endpoints for live updates.
- Offline and caching
  - Victim app service worker handles network-or-queue for SOS and caches static assets.
  - Mobile app caches core pages for offline availability.
- Map dependencies
  - Leaflet and optional heatmap plugin used across dashboards and trackers.

```mermaid
graph LR
VA["victim-app/app.js"] -- "Leaflet" --> Map["Leaflet Tiles"]
D["dashboard/app.js"] -- "Leaflet + Heat" --> Map
VD["volunteer-dashboard/app.js"] -- "Leaflet + Heat" --> Map
M["mobile/app.js"] -- "Leaflet" --> Map
VT["victim-tracker/app.js"] -- "Leaflet" --> Map
VBD["victim-dashboard/app.js"] -- "Leaflet" --> Map
```

**Diagram sources**
- [dashboard/app.js:133-141](file://frontend/dashboard/app.js#L133-L141)
- [volunteer-dashboard/app.js:175-184](file://frontend/volunteer-dashboard/app.js#L175-L184)
- [mobile/app.js:327-347](file://frontend/mobile/app.js#L327-L347)
- [victim-tracker/app.js:236-250](file://frontend/victim-tracker/app.js#L236-L250)
- [victim-dashboard/app.js:21-28](file://frontend/victim-dashboard/app.js#L21-L28)

**Section sources**
- [dashboard/app.js:1-255](file://frontend/dashboard/app.js#L1-L255)
- [volunteer-dashboard/app.js:1-294](file://frontend/volunteer-dashboard/app.js#L1-L294)
- [mobile/app.js:1-366](file://frontend/mobile/app.js#L1-L366)
- [victim-tracker/app.js:1-431](file://frontend/victim-tracker/app.js#L1-L431)
- [victim-dashboard/app.js:1-189](file://frontend/victim-dashboard/app.js#L1-L189)

## Performance Considerations
- Offline-first
  - Service workers cache static assets and queue SOS submissions to minimize latency and improve reliability.
- Low-bandwidth optimization
  - Periodic polling (every 10 seconds) balances freshness and bandwidth.
  - WebSocket fallback reduces repeated polling overhead.
- Map rendering
  - Lightweight Leaflet markers and optional heatmap reduce CPU/GPU load.
- Client-side state
  - Local storage and in-memory state avoid redundant network calls and improve responsiveness.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Voice trigger not working
  - Browser may lack SpeechRecognition support; the app disables the toggle and shows an error toast.
- GPS errors
  - The app displays GPS lock status and error messages; ensure location permissions are granted.
- Offline SOS delivery
  - Service worker queues SOS and posts messages when reconnected; verify background sync capability.
- WebSocket disconnections
  - Automatic reconnect with exponential backoff; monitor connection status indicators.
- LAN hotspot mode
  - Ensure the local IP is reachable and the backend is configured to accept local routing.

**Section sources**
- [victim-app/app.js:479-517](file://frontend/victim-app/app.js#L479-L517)
- [victim-app/app.js:221-245](file://frontend/victim-app/app.js#L221-L245)
- [victim-app/sw.js:80-104](file://frontend/victim-app/sw.js#L80-L104)
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [volunteer-dashboard/app.js:13-21](file://frontend/volunteer-dashboard/app.js#L13-L21)
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)

## Conclusion
The ResQnet frontend provides robust, role-specific user interfaces for emergency response:
- Victim app delivers an offline-first PWA with voice-trigger SOS, GPS capture, and rescue tracking.
- Volunteer dashboards offer real-time visibility and mission controls with WebSocket-driven updates.
- Mobile interface optimizes SOS submission and tracking for touch and low-bandwidth conditions.
- Victim tracker enhances transparency with ETA, distance, and live map updates.
These implementations emphasize reliability, responsiveness, and accessibility across diverse devices and connectivity scenarios.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices
- Browser compatibility
  - SpeechRecognition and MediaRecorder require modern browsers; fallbacks inform users when unsupported.
  - Service workers and background sync require HTTPS in production; development may use localhost.
- Responsive design
  - All pages use viewport meta tags and CSS-friendly layouts for mobile and desktop.
- Progressive Web App
  - Manifest entries define installability, theme colors, and icons; service worker enables offline caching.

[No sources needed since this section provides general guidance]