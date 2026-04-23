# WebSocket Real-time API

<cite>
**Referenced Files in This Document**
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [main.py](file://backend/main.py)
- [sos.py](file://backend/routers/sos.py)
- [rescue.py](file://backend/routers/rescue.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [sos.py (model)](file://backend/models/sos.py)
- [volunteer.py (model)](file://backend/models/volunteer.py)
- [dashboard/app.js](file://frontend/dashboard/app.js)
- [volunteer-dashboard/app.js](file://frontend/volunteer-dashboard/app.js)
- [mobile/app.js](file://frontend/mobile/app.js)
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
This document specifies the WebSocket real-time API used by ResQNet for live dashboards and tracking systems. It covers connection handling, message formats, event types, and real-time interaction patterns. The system supports:
- Live broadcast of SOS events to volunteer dashboards
- Victim-specific tracking channels for SOS updates
- Ping/pong keepalive and subscription management
- Event broadcasting for new SOS, SOS claimed, SOS resolved, SOS updates, victim updates, and mission updates
- Client-side examples for dashboard and victim tracking

## Project Structure
The WebSocket hub is implemented in the backend router and integrated with FastAPI. Frontend dashboards and victim apps consume the WebSocket feeds.

```mermaid
graph TB
subgraph "Backend"
A["FastAPI App<br/>main.py"]
B["WebSocket Router<br/>websocket_router.py"]
C["SOS Router<br/>sos.py"]
D["Rescue Router<br/>rescue.py"]
E["Routing Service<br/>routing_service.py"]
F["Models<br/>sos.py (model)<br/>volunteer.py (model)"]
end
subgraph "Frontend"
G["Volunteer Dashboard<br/>volunteer-dashboard/app.js"]
H["Operator Dashboard<br/>dashboard/app.js"]
I["Victim Mobile App<br/>mobile/app.js"]
end
A --> B
A --> C
A --> D
C --> B
D --> B
C --> E
D --> E
B --> G
B --> H
B --> I
C --> F
D --> F
```

**Diagram sources**
- [main.py:76-136](file://backend/main.py#L76-L136)
- [websocket_router.py:14-165](file://backend/routers/websocket_router.py#L14-L165)
- [sos.py:92-343](file://backend/routers/sos.py#L92-L343)
- [rescue.py:30-239](file://backend/routers/rescue.py#L30-L239)
- [routing_service.py:27-160](file://backend/services/routing_service.py#L27-L160)
- [sos.py (model):8-77](file://backend/models/sos.py#L8-L77)
- [volunteer.py (model):8-45](file://backend/models/volunteer.py#L8-L45)
- [volunteer-dashboard/app.js:1-314](file://frontend/volunteer-dashboard/app.js#L1-L314)
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)

**Section sources**
- [main.py:76-136](file://backend/main.py#L76-L136)
- [websocket_router.py:14-165](file://backend/routers/websocket_router.py#L14-L165)

## Core Components
- WebSocket Hub: Central connection manager and broadcaster
- Event Producers: SOS and Rescue routers emit real-time events
- Event Consumers: Dashboards and victim apps subscribe and render updates
- Routing Service: Supplies ETA and route polyline for tracking

Key responsibilities:
- Manage active connections and victim-specific subscriptions
- Broadcast events to subscribed clients
- Support ping/pong keepalive and subscription control messages
- Deliver victim-specific updates via dedicated channel

**Section sources**
- [websocket_router.py:14-165](file://backend/routers/websocket_router.py#L14-L165)
- [sos.py:92-343](file://backend/routers/sos.py#L92-L343)
- [rescue.py:30-239](file://backend/routers/rescue.py#L30-L239)
- [routing_service.py:27-160](file://backend/services/routing_service.py#L27-L160)

## Architecture Overview
The WebSocket hub acts as a central broker:
- Global feed: All dashboards receive live SOS and mission updates
- Victim feed: Dedicated channel for SOS-specific updates
- Producer-driven events: SOS creation and rescue updates trigger broadcasts
- Client-driven subscriptions: Clients can subscribe/unsubscribe to SOS-specific updates

```mermaid
sequenceDiagram
participant Client as "Dashboard/Victim App"
participant Hub as "ConnectionManager<br/>websocket_router.py"
participant SOS as "SOS Router<br/>sos.py"
participant Rescue as "Rescue Router<br/>rescue.py"
Client->>Hub : "Connect /ws"
Hub-->>Client : "{type : connected, data : ...}"
Hub-->>Client : "{type : dashboard_count, data : {count}}"
SOS->>Hub : "Broadcast {type : new_sos, data : sos}"
Hub-->>Client : "{type : new_sos, data : sos}"
Client->>Hub : "{type : subscribe_sos, sos_id}"
SOS->>Hub : "Broadcast {type : sos_claimed, data : ...}"
Hub-->>Client : "{type : sos_claimed, data : ...}"
Hub-->>Client : "{type : victim_update, sos_id : ...}"
Rescue->>Hub : "Broadcast {type : mission_update, data : ...}"
Hub-->>Client : "{type : mission_update, data : ...}"
Client->>Hub : "{type : ping}"
Hub-->>Client : "{type : pong}"
```

**Diagram sources**
- [websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)
- [sos.py:131-145](file://backend/routers/sos.py#L131-L145)
- [rescue.py:93-124](file://backend/routers/rescue.py#L93-L124)
- [rescue.py:217-232](file://backend/routers/rescue.py#L217-L232)

## Detailed Component Analysis

### WebSocket Hub: ConnectionManager
Responsibilities:
- Accept connections and maintain active connection list
- Broadcast to all clients or to SOS-specific subscribers
- Handle client keepalive and subscriptions
- Clean up disconnected clients and stale subscriptions

```mermaid
classDiagram
class ConnectionManager {
+list active_connections
+dict victim_subscriptions
+connect(websocket)
+disconnect(websocket)
+broadcast(message)
+send_personal(websocket, message)
+subscribe_to_sos(websocket, sos_id)
+unsubscribe_from_sos(websocket, sos_id)
+broadcast_to_sos_subscribers(sos_id, message)
+connection_count() int
}
```

**Diagram sources**
- [websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)

**Section sources**
- [websocket_router.py:14-84](file://backend/routers/websocket_router.py#L14-L84)

### Endpoints and Message Flow

#### Global WebSocket Endpoint
- Path: /ws
- Behavior:
  - On connect: send welcome and broadcast dashboard count
  - Listen for ping, subscribe_sos, unsubscribe_sos
  - On disconnect: broadcast updated dashboard count

```mermaid
sequenceDiagram
participant Client as "Client"
participant WS as "websocket_endpoint"
participant CM as "ConnectionManager"
Client->>WS : "Connect"
WS->>CM : "connect()"
WS-->>Client : "{type : connected, data : {active_dashboards}}"
WS->>CM : "broadcast({type : dashboard_count, ...})"
loop Keepalive/Subscription
Client->>WS : "{type : ping | subscribe_sos | unsubscribe_sos}"
alt ping
WS->>CM : "send_personal({type : pong})"
else subscribe_sos
WS->>CM : "subscribe_to_sos()"
WS-->>Client : "{type : subscribed}"
else unsubscribe_sos
WS->>CM : "unsubscribe_from_sos()"
end
end
WS->>CM : "disconnect()"
WS->>CM : "broadcast({type : dashboard_count, ...})"
```

**Diagram sources**
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)

**Section sources**
- [websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)

#### Victim Tracking Endpoint
- Path: /ws/victim/{sos_id}
- Behavior:
  - On connect: subscribe to SOS-specific updates and send connected message
  - Listen for ping keepalive
  - On disconnect: unsubscribe from SOS

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant VictimWS as "victim_websocket_endpoint"
participant CM as "ConnectionManager"
Client->>VictimWS : "Connect /ws/victim/{sos_id}"
VictimWS->>CM : "connect()"
VictimWS->>CM : "subscribe_to_sos(sos_id)"
VictimWS-->>Client : "{type : connected, data : {sos_id}}"
loop Keepalive
Client->>VictimWS : "{type : ping}"
VictimWS->>CM : "send_personal({type : pong})"
end
VictimWS->>CM : "disconnect()"
VictimWS->>CM : "unsubscribe_from_sos(sos_id)"
```

**Diagram sources**
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

**Section sources**
- [websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)

### Event Types and Payloads
Events are JSON objects with a type field and a data payload. The following event types are produced by the backend:

- new_sos
  - Purpose: Notify dashboards of a newly submitted SOS
  - Payload: sos object (full SOS details)
  - Producer: SOS router on submission

- sos_claimed
  - Purpose: Notify dashboards and victim when a volunteer claims an SOS
  - Payload: claim details (sos_id, volunteer_id, volunteer_name, route_polyline, eta_seconds, distance_meters, eta_formatted)
  - Producer: Rescue router on claim

- sos_resolved
  - Purpose: Notify dashboards when an SOS is resolved
  - Payload: { sos_id }
  - Producer: SOS router on resolution

- sos_update
  - Purpose: Notify dashboards of SOS updates (e.g., translation completion)
  - Payload: sos object (slim or full depending on context)
  - Producer: SOS router background translation

- victim_update
  - Purpose: Notify victim-specific channel about volunteer and route updates
  - Payload: { status, volunteer, route }
  - Producer: Rescue router on claim and periodic location updates

- mission_update
  - Purpose: Notify dashboards of mission status changes
  - Payload: mission object
  - Producer: Rescue router on status updates

- dashboard_count
  - Purpose: Inform clients of current dashboard connection count
  - Payload: { count }
  - Producer: WebSocket endpoints on connect/disconnect

- ping/pong
  - Purpose: Keepalive messages
  - Payload: none for ping; pong response for pong

- subscribe_sos/unsubscribe_sos
  - Purpose: Manage victim-specific subscriptions
  - Payload: { sos_id }
  - Producer: Client to server

- connected
  - Purpose: Welcome message on initial connection
  - Payload: { message, active_dashboards }
  - Producer: Server to client

- subscribed
  - Purpose: Confirmation of SOS subscription
  - Payload: { sos_id, message }
  - Producer: Server to client

**Section sources**
- [sos.py:131-145](file://backend/routers/sos.py#L131-L145)
- [rescue.py:93-124](file://backend/routers/rescue.py#L93-L124)
- [rescue.py:217-232](file://backend/routers/rescue.py#L217-L232)
- [websocket_router.py:94-135](file://backend/routers/websocket_router.py#L94-L135)
- [websocket_router.py:147-163](file://backend/routers/websocket_router.py#L147-L163)

### Client-Side Implementation Patterns

#### Volunteer Dashboard (Real-time Updates)
- Establish WebSocket to /ws
- Subscribe to ping/pong keepalive
- Render new_sos, sos_claimed, sos_update, mission_update events
- Update statistics and map markers accordingly

```mermaid
sequenceDiagram
participant UI as "Volunteer Dashboard"
participant WS as "WebSocket /ws"
UI->>WS : "Connect"
WS-->>UI : "{type : connected}"
WS-->>UI : "{type : dashboard_count}"
WS-->>UI : "{type : new_sos, data : sos}"
UI->>UI : "Render SOS card"
WS-->>UI : "{type : sos_claimed, data : ...}"
UI->>UI : "Highlight route, enable navigation"
WS-->>UI : "{type : mission_update, data : ...}"
UI->>UI : "Update mission status"
```

**Diagram sources**
- [volunteer-dashboard/app.js:6-31](file://frontend/volunteer-dashboard/app.js#L6-L31)

**Section sources**
- [volunteer-dashboard/app.js:6-31](file://frontend/volunteer-dashboard/app.js#L6-L31)

#### Operator Dashboard (Real-time Updates)
- Establish WebSocket to /ws
- Subscribe to ping/pong keepalive
- Render new_sos and sos_update events
- Update statistics and map markers

```mermaid
sequenceDiagram
participant UI as "Operator Dashboard"
participant WS as "WebSocket /ws"
UI->>WS : "Connect"
WS-->>UI : "{type : connected}"
WS-->>UI : "{type : dashboard_count}"
WS-->>UI : "{type : new_sos, data : sos}"
UI->>UI : "Render SOS card"
WS-->>UI : "{type : sos_update, data : sos}"
UI->>UI : "Refresh stats"
```

**Diagram sources**
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)

**Section sources**
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)

#### Victim Tracking Integration
- Connect to dedicated victim channel /ws/victim/{sos_id}
- Listen for victim_update and ping/pong
- Update volunteer info, ETA, and route visualization

```mermaid
sequenceDiagram
participant App as "Victim App"
participant WS as "WebSocket /ws/victim/{sos_id}"
App->>WS : "Connect"
WS-->>App : "{type : connected, data : {sos_id}}"
WS-->>App : "{type : victim_update, data : {status, volunteer, route}}"
App->>App : "Update map and ETA"
App->>WS : "{type : ping}"
WS-->>App : "{type : pong}"
```

**Diagram sources**
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)

**Section sources**
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)

### Data Models for Events
The SOS and Volunteer models define the shape of data included in events.

```mermaid
erDiagram
SOS_SIGNAL {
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
boolean is_crowd_reported
boolean is_auto_triggered
text voice_note_b64
text voice_transcript
text voice_transcript_en
int volunteer_id FK
text route_polyline
int eta_seconds
int distance_meters
datetime created_at
datetime updated_at
}
VOLUNTEER {
int id PK
string name
float latitude
float longitude
string phone
string specialty
boolean is_active
boolean is_on_mission
float heading
float speed
datetime registered_at
datetime last_seen
}
SOS_SIGNAL ||--o{ VOLUNTEER : "claimed by"
```

**Diagram sources**
- [sos.py (model):8-77](file://backend/models/sos.py#L8-L77)
- [volunteer.py (model):8-45](file://backend/models/volunteer.py#L8-L45)

**Section sources**
- [sos.py (model):8-77](file://backend/models/sos.py#L8-L77)
- [volunteer.py (model):8-45](file://backend/models/volunteer.py#L8-L45)

## Dependency Analysis
- WebSockets depend on the ConnectionManager singleton
- SOS router produces new_sos and sos_update events
- Rescue router produces sos_claimed, victim_update, and mission_update events
- Routing service supplies ETA and route polyline used in victim_update and sos_claimed

```mermaid
graph LR
SOS["sos.py"] --> CM["websocket_router.py"]
Rescue["rescue.py"] --> CM
SOS --> RS["routing_service.py"]
Rescue --> RS
CM --> Dash["volunteer-dashboard/app.js"]
CM --> OpDash["dashboard/app.js"]
CM --> Victim["mobile/app.js"]
```

**Diagram sources**
- [sos.py:131-145](file://backend/routers/sos.py#L131-L145)
- [rescue.py:93-124](file://backend/routers/rescue.py#L93-L124)
- [rescue.py:217-232](file://backend/routers/rescue.py#L217-L232)
- [routing_service.py:27-160](file://backend/services/routing_service.py#L27-L160)
- [websocket_router.py:87](file://backend/routers/websocket_router.py#L87)
- [volunteer-dashboard/app.js:6-31](file://frontend/volunteer-dashboard/app.js#L6-L31)
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)

**Section sources**
- [sos.py:131-145](file://backend/routers/sos.py#L131-L145)
- [rescue.py:93-124](file://backend/routers/rescue.py#L93-L124)
- [rescue.py:217-232](file://backend/routers/rescue.py#L217-L232)
- [routing_service.py:27-160](file://backend/services/routing_service.py#L27-L160)
- [websocket_router.py:87](file://backend/routers/websocket_router.py#L87)

## Performance Considerations
- Connection cleanup: The hub removes dead connections after send failures to prevent resource leaks
- Targeted broadcasting: SOS-specific updates are sent only to subscribers to reduce bandwidth
- Keepalive: Clients should send ping messages to maintain connection health
- Backpressure: Consider client-side throttling for frequent updates (e.g., map redraws)
- Scalability: For high concurrency, deploy behind a reverse proxy and consider horizontal scaling with sticky sessions or external pub/sub

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Connection drops
  - Symptoms: Close event with reconnect attempts
  - Resolution: Client should implement exponential backoff and re-subscribe to SOS channels
- No updates received
  - Symptoms: Missing victim_update or sos_* events
  - Resolution: Verify subscription to SOS-specific channel; ensure client sends ping keepalive
- Stale data
  - Symptoms: Outdated ETA or route
  - Resolution: Trigger periodic polling fallback; rely on victim_update for live updates
- High CPU usage on client
  - Symptoms: Frequent map redraws
  - Resolution: Debounce map updates; batch DOM changes

**Section sources**
- [volunteer-dashboard/app.js:13-21](file://frontend/volunteer-dashboard/app.js#L13-L21)
- [mobile/app.js:282-286](file://frontend/mobile/app.js#L282-L286)

## Conclusion
The WebSocket real-time API provides a robust foundation for live dashboards and victim tracking. The hub architecture ensures efficient broadcast distribution, while client-side patterns enable responsive UI updates. By following the event specifications and connection management guidelines, developers can implement reliable real-time features for SOS monitoring and rescue tracking.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Definitions

#### WebSocket Endpoints
- /ws
  - Description: Global real-time feed for dashboards
  - Subscriptions: ping, subscribe_sos, unsubscribe_sos
  - Events: connected, dashboard_count, new_sos, sos_update, sos_claimed, mission_update

- /ws/victim/{sos_id}
  - Description: Victim-specific tracking channel
  - Subscriptions: ping
  - Events: connected, victim_update

**Section sources**
- [websocket_router.py:90-165](file://backend/routers/websocket_router.py#L90-L165)

#### Event Reference

- new_sos
  - Type: broadcast
  - Payload: sos object
  - Producer: SOS router

- sos_claimed
  - Type: broadcast
  - Payload: claim details
  - Producer: Rescue router

- sos_resolved
  - Type: broadcast
  - Payload: { sos_id }
  - Producer: SOS router

- sos_update
  - Type: broadcast
  - Payload: sos object
  - Producer: SOS router

- victim_update
  - Type: broadcast
  - Payload: { status, volunteer, route }
  - Producer: Rescue router

- mission_update
  - Type: broadcast
  - Payload: mission object
  - Producer: Rescue router

- dashboard_count
  - Type: broadcast
  - Payload: { count }
  - Producer: WebSocket endpoints

- ping/pong
  - Type: control
  - Payload: none
  - Producer: client/server

- subscribe_sos/unsubscribe_sos
  - Type: control
  - Payload: { sos_id }
  - Producer: client

- connected
  - Type: control
  - Payload: { message, active_dashboards }
  - Producer: server

- subscribed
  - Type: control
  - Payload: { sos_id, message }
  - Producer: server

**Section sources**
- [sos.py:131-145](file://backend/routers/sos.py#L131-L145)
- [rescue.py:93-124](file://backend/routers/rescue.py#L93-L124)
- [rescue.py:217-232](file://backend/routers/rescue.py#L217-L232)
- [websocket_router.py:94-135](file://backend/routers/websocket_router.py#L94-L135)
- [websocket_router.py:147-163](file://backend/routers/websocket_router.py#L147-L163)

### Client-Side Examples

#### Basic WebSocket Setup (Dashboard)
- Connect to wss://host/ws
- Listen for new_sos, sos_update, sos_claimed, mission_update
- Send ping keepalive periodically

**Section sources**
- [dashboard/app.js:186-202](file://frontend/dashboard/app.js#L186-L202)
- [volunteer-dashboard/app.js:6-31](file://frontend/volunteer-dashboard/app.js#L6-L31)

#### Victim Tracking WebSocket (Mobile App)
- Connect to wss://host/ws/victim/{sos_id}
- Listen for victim_update
- Implement reconnection on close

**Section sources**
- [mobile/app.js:262-286](file://frontend/mobile/app.js#L262-L286)