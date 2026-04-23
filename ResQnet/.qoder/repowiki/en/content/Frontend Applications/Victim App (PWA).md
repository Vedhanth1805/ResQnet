# Victim App (PWA)

<cite>
**Referenced Files in This Document**
- [index.html](file://frontend/victim-app/index.html)
- [app.js](file://frontend/victim-app/app.js)
- [sw.js](file://frontend/victim-app/sw.js)
- [style.css](file://frontend/victim-app/style.css)
- [manifest.json](file://frontend/victim-app/manifest.json)
- [main.py](file://backend/main.py)
- [sos.py](file://backend/routers/sos.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [sms_service.py](file://backend/services/sms_service.py)
- [models/sos.py](file://backend/models/sos.py)
- [README.md](file://README.md)
- [mobile/app.js](file://frontend/mobile/app.js)
- [mobile/sw.js](file://frontend/mobile/sw.js)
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
This document describes the ResQnet Victim App Progressive Web App (PWA) designed for emergency responders and victims. It focuses on the offline-first architecture, voice-triggered SOS, GPS location capture, multi-language UI with RTL support, profile management, SMS fallback, LAN/WiFi hotspot mode, real-time rescue tracking with Leaflet.js, and toast notifications. It also covers the WebSocket integration for real-time updates, PWA features, browser compatibility, and emergency UX patterns optimized for high-stress scenarios.

## Project Structure
The Victim App is a single-page application packaged as a PWA with a companion Service Worker for offline caching and background synchronization. The frontend communicates with a FastAPI backend that exposes SOS, volunteer, rescue, analytics, and WebSocket endpoints. The backend integrates SMS services and routing for real-time tracking.

```mermaid
graph TB
subgraph "Frontend (Victim App)"
HTML["index.html"]
APP["app.js"]
SW["sw.js"]
CSS["style.css"]
MAN["manifest.json"]
end
subgraph "Backend"
MAIN["backend/main.py"]
SOS_R["backend/routers/sos.py"]
WS["backend/routers/websocket_router.py"]
SMS["backend/services/sms_service.py"]
MODELS["backend/models/sos.py"]
end
HTML --> APP
APP --> SW
APP --> MAIN
MAIN --> SOS_R
MAIN --> WS
SOS_R --> SMS
SOS_R --> MODELS
APP --> |"Leaflet.js"| HTML
```

**Diagram sources**
- [index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [app.js:1-1095](file://frontend/victim-app/app.js#L1-L1095)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [style.css:1-649](file://frontend/victim-app/style.css#L1-L649)
- [manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [main.py:1-136](file://backend/main.py#L1-L136)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [models/sos.py:1-77](file://backend/models/sos.py#L1-L77)

**Section sources**
- [README.md:30-46](file://README.md#L30-L46)
- [index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [app.js:1-1095](file://frontend/victim-app/app.js#L1-L1095)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [style.css:1-649](file://frontend/victim-app/style.css#L1-L649)
- [manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [main.py:1-136](file://backend/main.py#L1-L136)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [models/sos.py:1-77](file://backend/models/sos.py#L1-L77)

## Core Components
- Offline-first architecture with a Service Worker that caches static assets and queues SOS submissions when offline.
- Voice-triggered SOS using the Web Speech API with multi-language support and automatic retry on errors.
- GPS location capture with accuracy tracking and continuous watch for updates.
- Multi-language UI with right-to-left (RTL) layout for Arabic.
- LocalStorage-backed victim profile and offline queue management.
- SMS fallback panel with templates and number display for offline communication.
- LAN/WiFi hotspot mode to route SOS traffic to a local server.
- Real-time rescue tracking with Leaflet.js and WebSocket integration.
- Toast notification system for user feedback.

**Section sources**
- [app.js:24-40](file://frontend/victim-app/app.js#L24-L40)
- [app.js:56-152](file://frontend/victim-app/app.js#L56-L152)
- [app.js:221-245](file://frontend/victim-app/app.js#L221-L245)
- [app.js:469-517](file://frontend/victim-app/app.js#L469-L517)
- [app.js:318-357](file://frontend/victim-app/app.js#L318-L357)
- [app.js:561-631](file://frontend/victim-app/app.js#L561-L631)
- [app.js:694-717](file://frontend/victim-app/app.js#L694-L717)
- [app.js:719-800](file://frontend/victim-app/app.js#L719-L800)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [index.html:1-251](file://frontend/victim-app/index.html#L1-L251)
- [style.css:1-649](file://frontend/victim-app/style.css#L1-L649)

## Architecture Overview
The Victim App follows an offline-first model:
- Static assets are served via a network-first fetch strategy with cache fallback.
- SOS submissions are intercepted by the Service Worker; if network is unavailable, the request is queued in Cache Storage and a queued response is returned.
- Background Sync attempts to flush the queue when connectivity is restored.
- The app uses localStorage for persistent offline queue and victim profile.
- Real-time updates are delivered via WebSocket to the volunteer dashboard and victim tracker.

```mermaid
sequenceDiagram
participant User as "Victim"
participant App as "Victim App (app.js)"
participant SW as "Service Worker (sw.js)"
participant API as "Backend (FastAPI)"
participant DB as "Database"
User->>App : "Tap SOS"
App->>App : "Collect GPS + optional message"
App->>SW : "POST /api/sos/"
alt Online
SW->>API : "Forward request"
API->>DB : "Persist SOS"
API-->>SW : "200 OK with SOS data"
SW-->>App : "200 OK"
App->>App : "Show success state"
else Offline
SW->>SW : "Cache request as queued"
SW-->>App : "202 queued response"
App->>App : "Show queued state"
SW->>API : "Background Sync flush"
API->>DB : "Persist SOS"
API-->>SW : "200 OK"
SW-->>App : "Notify synced"
end
```

**Diagram sources**
- [app.js:247-277](file://frontend/victim-app/app.js#L247-L277)
- [sw.js:57-78](file://frontend/victim-app/sw.js#L57-L78)
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)

**Section sources**
- [sw.js:17-55](file://frontend/victim-app/sw.js#L17-L55)
- [sw.js:57-78](file://frontend/victim-app/sw.js#L57-L78)
- [app.js:336-357](file://frontend/victim-app/app.js#L336-L357)
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)

## Detailed Component Analysis

### Offline-First Architecture and Service Worker
- Network-first strategy for HTML/CSS/JS to ensure instant deployment of updates.
- POST /api/sos intercepted: tries network; on failure, caches the request body and posts a queued response.
- Background Sync flushes queued requests and notifies the app via postMessage.
- Cache cleanup removes old caches on activation.

```mermaid
flowchart TD
Start(["Fetch Event"]) --> CheckPath["Is path '/api/sos' and method 'POST'?"]
CheckPath --> |Yes| NetOrQueue["Attempt network fetch"]
NetOrQueue --> Ok{"Network OK?"}
Ok --> |Yes| ReturnOK["Return network response"]
Ok --> |No| CacheQueue["Cache request body in '__sos_queue'"]
CacheQueue --> PostMessage["Post 'SOS_QUEUED' to clients"]
PostMessage --> ReturnQueued["Return 202 queued response"]
CheckPath --> |No| IsAPI["Is path under '/api/'?"]
IsAPI --> |Yes| NetOnly["Always network (no cache)"]
IsAPI --> |No| GetReq["GET request"]
GetReq --> NetFirst["Network-first with cache fallback"]
NetFirst --> Done(["Done"])
ReturnOK --> Done
ReturnQueued --> Done
NetOnly --> Done
```

**Diagram sources**
- [sw.js:17-55](file://frontend/victim-app/sw.js#L17-L55)
- [sw.js:57-78](file://frontend/victim-app/sw.js#L57-L78)
- [sw.js:80-104](file://frontend/victim-app/sw.js#L80-L104)

**Section sources**
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [app.js:528-539](file://frontend/victim-app/app.js#L528-L539)
- [app.js:541-547](file://frontend/victim-app/app.js#L541-L547)

### Voice-Triggered SOS with Web Speech API
- Uses SpeechRecognition (or webkitSpeechRecognition) with language-specific models.
- Listens continuously for trigger phrases ("SOS", "help", "mayday") and auto-sends SOS after three occurrences.
- Automatically restarts on errors and resets count after inactivity.
- Supports multiple languages via language selection.

```mermaid
sequenceDiagram
participant User as "Victim"
participant App as "app.js"
participant SR as "SpeechRecognition"
participant GPS as "Geolocation"
participant API as "Backend"
User->>App : "Enable Voice SOS"
App->>SR : "Start recognition (lang=detected)"
loop While active
SR-->>App : "onresult(transcript)"
App->>App : "Count trigger words"
alt >= 3
App->>GPS : "Get current position"
App->>API : "POST /api/sos/"
API-->>App : "Success or queued"
App->>App : "Show toast + button state"
end
end
SR-->>App : "onerror/onend"
App->>SR : "Auto-restart"
```

**Diagram sources**
- [app.js:474-517](file://frontend/victim-app/app.js#L474-L517)
- [app.js:221-245](file://frontend/victim-app/app.js#L221-L245)
- [app.js:247-277](file://frontend/victim-app/app.js#L247-L277)

**Section sources**
- [app.js:474-517](file://frontend/victim-app/app.js#L474-L517)
- [index.html:125-155](file://frontend/victim-app/index.html#L125-L155)

### GPS Location Capture and Accuracy Tracking
- Uses watchPosition with high accuracy and reasonable timeouts.
- Updates UI with coordinates and accuracy.
- Stores last known coordinates for SOS payloads.

```mermaid
flowchart TD
Start(["Start GPS"]) --> Watch["navigator.geolocation.watchPosition"]
Watch --> Success{"Position OK?"}
Success --> |Yes| Update["Update state + UI + GPS lock"]
Success --> |No| Error["Update status + error message"]
Update --> Loop["Continue watching"]
Error --> Loop
```

**Diagram sources**
- [app.js:221-245](file://frontend/victim-app/app.js#L221-L245)

**Section sources**
- [app.js:221-245](file://frontend/victim-app/app.js#L221-L245)
- [index.html:100-108](file://frontend/victim-app/index.html#L100-L108)

### Multi-Language UI and RTL Support
- Translation dictionary supports English, Hindi, Tamil, French, and Arabic.
- Applies language-specific labels and flips directionality for Arabic (RTL).
- Language selector updates UI and sets document direction.

```mermaid
flowchart TD
Select["User selects language"] --> Apply["applyLang(lang)"]
Apply --> Load["Load translations for lang"]
Load --> Update["Update DOM labels"]
Update --> Dir{"lang == 'ar'?"}
Dir --> |Yes| RTL["Set dir='rtl'"]
Dir --> |No| LTR["Set dir='ltr'"]
RTL --> Done(["Done"])
LTR --> Done
```

**Diagram sources**
- [app.js:180-198](file://frontend/victim-app/app.js#L180-L198)
- [index.html:47-55](file://frontend/victim-app/index.html#L47-L55)

**Section sources**
- [app.js:56-152](file://frontend/victim-app/app.js#L56-L152)
- [app.js:180-198](file://frontend/victim-app/app.js#L180-L198)
- [index.html:47-55](file://frontend/victim-app/index.html#L47-L55)

### Profile Management with localStorage Persistence
- Victim profile stored in localStorage with name, phone, age, and medical info.
- Injects a profile bar with edit/logout actions.
- Modal allows saving profile and auto-fills phone input if present.

```mermaid
flowchart TD
Load["Page load"] --> Inject["Inject profile bar"]
Inject --> LoggedIn{"Profile exists?"}
LoggedIn --> |Yes| ShowBar["Show name, phone, edit/logout"]
LoggedIn --> |No| ShowLogin["Show login prompt"]
ShowBar --> Edit["Edit profile"]
ShowLogin --> Edit
Edit --> Save["save(name, phone, age, medical)"]
Save --> Update["Update UI + toast"]
Update --> Done(["Done"])
```

**Diagram sources**
- [app.js:24-40](file://frontend/victim-app/app.js#L24-L40)
- [app.js:380-464](file://frontend/victim-app/app.js#L380-L464)

**Section sources**
- [app.js:24-40](file://frontend/victim-app/app.js#L24-L40)
- [app.js:380-464](file://frontend/victim-app/app.js#L380-L464)
- [index.html:39-56](file://frontend/victim-app/index.html#L39-L56)

### SMS Fallback Functionality
- Loads SMS number and templates from backend endpoint.
- Displays number and copy-to-clipboard action.
- Shows demo badge when in simulation mode.
- On offline, scrolls SMS panel into view with visual emphasis.

```mermaid
sequenceDiagram
participant App as "app.js"
participant API as "Backend"
App->>API : "GET /api/sos/sms/info"
API-->>App : "{number, templates, simulation_mode}"
App->>App : "Render number + templates"
App->>App : "Copy to clipboard on click"
Note over App : "On offline, highlight SMS panel"
```

**Diagram sources**
- [app.js:563-631](file://frontend/victim-app/app.js#L563-L631)
- [sos.py:346-349](file://backend/routers/sos.py#L346-L349)
- [sms_service.py:205-228](file://backend/services/sms_service.py#L205-L228)

**Section sources**
- [app.js:563-631](file://frontend/victim-app/app.js#L563-L631)
- [sos.py:346-349](file://backend/routers/sos.py#L346-L349)
- [sms_service.py:205-228](file://backend/services/sms_service.py#L205-L228)

### LAN/WiFi Hotspot Mode
- Allows entering a local IP to route SOS traffic to a nearby server.
- Persists IP in localStorage and patches API base for subsequent requests.
- Validates connectivity and switches UI to reflect active mode.

```mermaid
flowchart TD
Enter["Enter IP + Click Connect"] --> Try["tryLANConnect(ip)"]
Try --> Ping["Ping http://ip:8000"]
Ping --> Ok{"OK?"}
Ok --> |Yes| Patch["Patch API base to http://ip:8000"]
Patch --> Save["Save IP to localStorage"]
Save --> Notify["Toast + UI update"]
Ok --> |No| Fail["Show error + retry"]
Notify --> Done(["Done"])
Fail --> Done
```

**Diagram sources**
- [app.js:633-693](file://frontend/victim-app/app.js#L633-L693)
- [app.js:671-677](file://frontend/victim-app/app.js#L671-L677)
- [app.js:694-717](file://frontend/victim-app/app.js#L694-L717)

**Section sources**
- [app.js:633-693](file://frontend/victim-app/app.js#L633-L693)
- [app.js:671-677](file://frontend/victim-app/app.js#L671-L677)
- [app.js:694-717](file://frontend/victim-app/app.js#L694-L717)

### Real-Time Rescue Tracking with Leaflet.js
- After SOS, the app starts tracking and periodically polls backend for updates.
- Displays volunteer status, ETA, and live route on a Leaflet map.
- Opens external Google Maps for navigation.

```mermaid
sequenceDiagram
participant App as "app.js"
participant API as "Backend"
participant Map as "Leaflet Map"
App->>API : "GET /api/sos/{id}/tracking"
API-->>App : "{status, volunteer, route}"
App->>Map : "Render markers + route"
App->>App : "Update ETA + status"
App->>Map : "Fit bounds + update positions"
App->>API : "Poll every 8s"
```

**Diagram sources**
- [app.js:719-800](file://frontend/victim-app/app.js#L719-L800)
- [sos.py:234-292](file://backend/routers/sos.py#L234-L292)

**Section sources**
- [app.js:719-800](file://frontend/victim-app/app.js#L719-L800)
- [sos.py:234-292](file://backend/routers/sos.py#L234-L292)

### Toast Notification System
- Centralized toast function with type-based styling and auto-hide.
- Used for connection status, queued/offline delivery, and user prompts.

```mermaid
flowchart TD
Call["showToast(msg, type)"] --> Set["Set message + class"]
Set --> Clear["Clear previous timer"]
Clear --> Schedule["Schedule hide after 4s"]
Schedule --> Done(["Done"])
```

**Diagram sources**
- [app.js:519-526](file://frontend/victim-app/app.js#L519-L526)

**Section sources**
- [app.js:519-526](file://frontend/victim-app/app.js#L519-L526)
- [index.html:244-245](file://frontend/victim-app/index.html#L244-L245)

### WebSocket Integration for Real-Time Updates
- Backend maintains a WebSocket hub broadcasting SOS events and rescue updates.
- Victim-specific channel allows tracking updates for a given SOS.
- Victim tracker connects to dedicated WebSocket endpoint for live volunteer movement and ETA.

```mermaid
sequenceDiagram
participant Victim as "Victim App"
participant WS as "WebSocket Hub"
participant Dash as "Volunteer Dashboard"
Victim->>WS : "Connect /ws"
WS-->>Victim : "Welcome + dashboard count"
Victim->>WS : "subscribe_sos {sos_id}"
Dash->>WS : "Connect /ws"
Note over WS : "Broadcast new_sos, sos_claimed, sos_resolved"
WS-->>Dash : "Event stream"
WS-->>Victim : "Updates for sos_id"
```

**Diagram sources**
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)
- [websocket_router.py:138-164](file://backend/routers/websocket_router.py#L138-L164)
- [victim-tracker/app.js:100-124](file://frontend/victim-tracker/app.js#L100-L124)

**Section sources**
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [victim-tracker/app.js:100-124](file://frontend/victim-tracker/app.js#L100-L124)

### Progressive Web App Features
- Manifest defines app metadata, icons, categories, and shortcuts.
- Service Worker registers and handles offline caching and background sync.
- PWA install banner and iOS tip for native-like experience.

```mermaid
graph TB
Manifest["manifest.json"] --> Install["Install Prompt"]
SWReg["Service Worker Registration"] --> Cache["Static asset caching"]
SWReg --> Queue["Offline SOS queue"]
Install --> Native["Native-like behavior"]
Cache --> Offline["Offline-capable UI"]
Queue --> Reconnect["Reconnect + flush"]
```

**Diagram sources**
- [manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [index.html:19-37](file://frontend/victim-app/index.html#L19-L37)

**Section sources**
- [manifest.json:1-39](file://frontend/victim-app/manifest.json#L1-L39)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [index.html:19-37](file://frontend/victim-app/index.html#L19-L37)

## Dependency Analysis
- Frontend depends on:
  - Leaflet.js for mapping.
  - Service Worker for offline caching and background sync.
  - Web Speech API for voice triggers.
  - localStorage for profile and offline queue.
- Backend depends on:
  - FastAPI for routing and WebSocket hub.
  - SQLAlchemy models for SOS and related entities.
  - Twilio SMS service for inbound/outbound messaging.
  - Routing service for ETA and route calculation.

```mermaid
graph LR
APP["frontend/victim-app/app.js"] --> LEAF["Leaflet.js"]
APP --> SW["frontend/victim-app/sw.js"]
APP --> LS["localStorage"]
APP --> SPEECH["Web Speech API"]
SW --> CACHE["Cache Storage"]
SW --> SYNC["Background Sync"]
BACK["backend/main.py"] --> ROUTER["routers/sos.py"]
ROUTER --> MODELS["models/sos.py"]
ROUTER --> SMS["services/sms_service.py"]
BACK --> WS["routers/websocket_router.py"]
```

**Diagram sources**
- [app.js:247-277](file://frontend/victim-app/app.js#L247-L277)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [main.py:76-98](file://backend/main.py#L76-L98)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)

**Section sources**
- [app.js:247-277](file://frontend/victim-app/app.js#L247-L277)
- [sw.js:1-105](file://frontend/victim-app/sw.js#L1-L105)
- [main.py:76-98](file://backend/main.py#L76-L98)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [models/sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)

## Performance Considerations
- Use high-accuracy GPS sparingly; the app requests position on demand and watches for updates.
- Debounce or throttle repeated SOS submissions to avoid queue storms.
- Minimize localStorage writes; batch offline queue updates.
- Prefer lightweight UI animations and defer non-critical tasks during emergencies.
- Cache only essential static assets; rely on network-first for dynamic content to reduce stale data.

## Troubleshooting Guide
- Voice recognition not supported:
  - The app disables the toggle and shows an error toast when SpeechRecognition is unavailable.
- GPS errors:
  - Displays error message and clears GPS lock indicator; ensure location permissions are granted.
- Offline mode:
  - When offline, the app shows an offline banner and queues SOS submissions; on reconnect, it flushes the queue and notifies the user.
- SMS fallback:
  - If backend is unreachable, the SMS panel still renders with guidance; number and templates are loaded with a timeout.
- LAN mode:
  - If the entered IP is invalid or server does not respond, the UI shows an error and allows retry.

**Section sources**
- [app.js:474-517](file://frontend/victim-app/app.js#L474-L517)
- [app.js:238-242](file://frontend/victim-app/app.js#L238-L242)
- [app.js:211-216](file://frontend/victim-app/app.js#L211-L216)
- [app.js:618-631](file://frontend/victim-app/app.js#L618-L631)
- [app.js:662-668](file://frontend/victim-app/app.js#L662-L668)

## Conclusion
The ResQnet Victim App PWA delivers a resilient, offline-first emergency response interface. Its combination of voice-triggered SOS, robust GPS capture, multi-language UI with RTL support, SMS fallback, LAN routing, and real-time tracking with Leaflet.js and WebSocket ensures reliable operation across diverse environments. The modular backend with Twilio integration and routing services completes the solution for comprehensive disaster response scenarios.

## Appendices

### Browser Compatibility Notes
- Web Speech API requires HTTPS in most browsers; ensure deployment over HTTPS for voice features.
- Service Worker requires HTTPS for registration; localhost is exempt for development.
- Leaflet.js and modern CSS features are used; ensure target browsers support ES6 and fetch API.

### Emergency UX Patterns
- Large, high-contrast SOS button with pulsing states for feedback.
- Minimal cognitive load: one-tap SOS, automatic GPS capture, optional voice recording.
- Clear status indicators for network, GPS, and offline queue.
- Immediate, actionable offline guidance via SMS panel and LAN mode.