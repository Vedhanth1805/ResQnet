# Volunteer Management Endpoints

<cite>
**Referenced Files in This Document**
- [main.py](file://backend/main.py)
- [volunteer.py](file://backend/routers/volunteer.py)
- [rescue.py](file://backend/routers/rescue.py)
- [volunteer_model.py](file://backend/models/volunteer.py)
- [rescue_model.py](file://backend/models/rescue.py)
- [sos_model.py](file://backend/models/sos.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [database.py](file://backend/database.py)
- [config.py](file://backend/config.py)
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

## Introduction
This document provides comprehensive API documentation for the volunteer management endpoints in the ResQNet disaster response system. It covers HTTP methods, URL patterns, request/response schemas, and the complete volunteer workflow including registration, GPS location updates, availability management, mission claiming, and status reporting. The documentation also explains integration with the priority scoring system for mission allocation and geographic routing capabilities.

## Project Structure
The volunteer management functionality is implemented as part of the FastAPI backend with dedicated routers and models:

```mermaid
graph TB
subgraph "Backend"
MAIN["main.py<br/>Application entrypoint"]
VOL_ROUTER["routers/volunteer.py<br/>Volunteer endpoints"]
RESCUE_ROUTER["routers/rescue.py<br/>Mission endpoints"]
VOL_MODEL["models/volunteer.py<br/>Volunteer model"]
SOS_MODEL["models/sos.py<br/>SOS model"]
RESCUE_MODEL["models/rescue.py<br/>RescueMission model"]
ROUTING["services/routing_service.py<br/>OSRM routing"]
PRIORITY["services/priority_engine.py<br/>Priority scoring"]
DB["database.py<br/>Database configuration"]
CONFIG["config.py<br/>Environment config"]
end
MAIN --> VOL_ROUTER
MAIN --> RESCUE_ROUTER
VOL_ROUTER --> VOL_MODEL
RESCUE_ROUTER --> SOS_MODEL
RESCUE_ROUTER --> RESCUE_MODEL
RESCUE_ROUTER --> ROUTING
PRIORITY --> SOS_MODEL
DB --> VOL_MODEL
DB --> SOS_MODEL
DB --> RESCUE_MODEL
CONFIG --> ROUTING
```

**Diagram sources**
- [main.py:94-98](file://backend/main.py#L94-L98)
- [volunteer.py:17](file://backend/routers/volunteer.py#L17)
- [rescue.py:22](file://backend/routers/rescue.py#L22)

**Section sources**
- [main.py:94-98](file://backend/main.py#L94-L98)
- [README.md:30-45](file://README.md#L30-L45)

## Core Components
The volunteer management system consists of three primary components:

### Volunteer Router
Handles volunteer registration, location updates, and availability status management. Exposes endpoints under `/api/volunteer`.

### Rescue Router  
Manages mission claiming, status updates, and real-time location tracking during active missions. Integrates with routing services for ETA calculations.

### Data Models
SQLAlchemy models define the persistent structure for volunteers, SOS signals, and rescue missions with comprehensive field definitions for tracking and reporting.

**Section sources**
- [volunteer.py:17](file://backend/routers/volunteer.py#L17)
- [rescue.py:22](file://backend/routers/rescue.py#L22)
- [volunteer_model.py:8](file://backend/models/volunteer.py#L8)
- [rescue_model.py:8](file://backend/models/rescue.py#L8)
- [sos_model.py:8](file://backend/models/sos.py#L8)

## Architecture Overview
The volunteer management system integrates with the broader ResQNet ecosystem through several key architectural patterns:

```mermaid
sequenceDiagram
participant Client as "Mobile/Volunteer App"
participant API as "FastAPI Backend"
participant DB as "Database"
participant WS as "WebSocket Hub"
participant Routing as "OSRM Service"
Note over Client,WS : Volunteer Registration Workflow
Client->>API : POST /api/volunteer/register
API->>DB : Create Volunteer record
DB-->>API : Volunteer saved
API->>WS : Broadcast volunteer_joined event
API-->>Client : Volunteer details
Note over Client,WS : Location Update Workflow
Client->>API : PATCH /api/volunteer/{id}/location
API->>DB : Update coordinates
DB-->>API : Location updated
API->>WS : Broadcast volunteer_moved event
API-->>Client : {"status" : "updated"}
Note over Client,Routing : Mission Claiming Workflow
Client->>API : POST /api/rescue/claim/{sos_id}
API->>DB : Check volunteer/SOS existence
API->>Routing : Calculate route (if available)
Routing-->>API : Route data (polyline, ETA)
API->>DB : Update SOS and create mission
API->>WS : Broadcast sos_claimed event
API-->>Client : Mission details
```

**Diagram sources**
- [volunteer.py:41-56](file://backend/routers/volunteer.py#L41-L56)
- [volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

## Detailed Component Analysis

### Volunteer Registration Endpoint
The registration endpoint creates new volunteer records with comprehensive profile information.

**Endpoint**: `POST /api/volunteer/register`

**Request Schema**:
- `name`: string (required) - Volunteer's full name
- `latitude`: number (optional) - Initial GPS latitude coordinate
- `longitude`: number (optional) - Initial GPS longitude coordinate  
- `phone`: string (optional) - Contact phone number
- `specialty`: string (required, default: "general") - Volunteer skill specialization

**Available Specialties**:
- `general` - General responder
- `medical` - Medical/paramedic
- `search` - Search and rescue
- `fire` - Fire and hazmat
- `logistics` - Logistics support

**Response Schema**:
Returns the complete volunteer record with all tracking fields:
- `id`: integer - Unique volunteer identifier
- `name`: string - Volunteer name
- `latitude`: number (nullable) - Current latitude
- `longitude`: number (nullable) - Current longitude
- `phone`: string (nullable) - Contact phone
- `specialty`: string - Skill specialization
- `is_active`: boolean - Availability status
- `is_on_mission`: boolean - Current mission status
- `heading`: number (nullable) - Direction in degrees
- `speed`: number (nullable) - Speed in km/h
- `registered_at`: string (ISO 8601) - Registration timestamp
- `last_seen`: string (ISO 8601) - Last activity timestamp

**Example Request**:
```json
{
  "name": "Dr. Sarah Johnson",
  "latitude": 13.0827,
  "longitude": 80.2707,
  "phone": "+91 98765 43210",
  "specialty": "medical"
}
```

**Example Response**:
```json
{
  "id": 1,
  "name": "Dr. Sarah Johnson",
  "latitude": 13.0827,
  "longitude": 80.2707,
  "phone": "+91 98765 43210",
  "specialty": "medical",
  "is_active": true,
  "is_on_mission": false,
  "heading": null,
  "speed": null,
  "registered_at": "2024-01-15T10:30:00Z",
  "last_seen": "2024-01-15T10:30:00Z"
}
```

**Section sources**
- [volunteer.py:24-56](file://backend/routers/volunteer.py#L24-L56)
- [volunteer_model.py:30-44](file://backend/models/volunteer.py#L30-L44)

### Volunteer Location Update Endpoint
Real-time GPS location updates with automatic timestamping and broadcast notifications.

**Endpoint**: `PATCH /api/volunteer/{volunteer_id}/location`

**Path Parameters**:
- `volunteer_id`: integer (required) - Target volunteer identifier

**Request Schema**:
- `latitude`: number (required) - New latitude coordinate
- `longitude`: number (required) - New longitude coordinate

**Response Schema**:
```json
{
  "status": "updated"
}
```

**Behavior**:
- Updates volunteer coordinates and `last_seen` timestamp
- Broadcasts `volunteer_moved` WebSocket event with updated volunteer data
- Requires existing volunteer record

**Section sources**
- [volunteer.py:74-88](file://backend/routers/volunteer.py#L74-L88)

### Volunteer Availability Status Endpoint
Toggle volunteer availability for receiving rescue missions.

**Endpoint**: `PATCH /api/volunteer/{volunteer_id}/status`

**Path Parameters**:
- `volunteer_id`: integer (required) - Target volunteer identifier

**Query Parameters**:
- `is_active`: boolean (required) - New availability status

**Response Schema**:
```json
{
  "status": "updated"
}
```

**Behavior**:
- Toggles `is_active` flag for volunteer
- Does not affect `is_on_mission` status
- No broadcast notification for status changes

**Section sources**
- [volunteer.py:91-102](file://backend/routers/volunteer.py#L91-L102)

### Volunteer Listing Endpoint
Retrieve all currently active volunteers for dashboard and allocation systems.

**Endpoint**: `GET /api/volunteer/`

**Response Schema**: Array of volunteer objects (same as registration response)

**Filtering**: Automatically filters to only active volunteers (`is_active = true`)

**Section sources**
- [volunteer.py:59-63](file://backend/routers/volunteer.py#L59-L63)

### Volunteer Details Endpoint
Fetch individual volunteer information by ID.

**Endpoint**: `GET /api/volunteer/{volunteer_id}`

**Path Parameters**:
- `volunteer_id`: integer (required) - Target volunteer identifier

**Response Schema**: Complete volunteer object

**Error Handling**: Returns 404 if volunteer not found

**Section sources**
- [volunteer.py:66-71](file://backend/routers/volunteer.py#L66-L71)

### Mission Claiming Workflow
Volunteers can claim SOS signals through the rescue router, triggering route calculation and mission creation.

**Endpoint**: `POST /api/rescue/claim/{sos_id}`

**Path Parameters**:
- `sos_id`: integer (required) - Target SOS signal identifier

**Query Parameters**:
- `volunteer_id`: integer (required) - Volunteer claiming the mission

**Response Schema**: Complete rescue mission object with route data

**Mission Fields**:
- `id`: integer - Mission identifier
- `sos_id`: integer - Associated SOS signal
- `volunteer_id`: integer - Claiming volunteer
- `status`: string - Current mission status
- `notes`: string - Additional information
- `claimed_at`: string (ISO 8601) - Claim timestamp
- `completed_at`: string (nullable) - Completion timestamp
- `route_polyline`: string (nullable) - Encoded route polyline
- `eta_seconds`: integer (nullable) - Estimated arrival time
- `distance_meters`: integer (nullable) - Distance to victim

**Workflow**:
1. Validates SOS exists and is not already claimed/resolved
2. Validates volunteer exists and is available
3. Calculates optimal route using OSRM service if volunteer location available
4. Updates SOS status to "claimed"
5. Marks volunteer as `is_on_mission = true`
6. Creates rescue mission record with route data
7. Broadcasts `sos_claimed` WebSocket event

**Section sources**
- [rescue.py:30-124](file://backend/routers/rescue.py#L30-L124)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

### Real-Time Location Tracking During Missions
Volunteers can update their location during active missions, enabling dynamic ETA recalculations.

**Endpoint**: `POST /api/rescue/{mission_id}/update-location`

**Path Parameters**:
- `mission_id`: integer (required) - Active mission identifier

**Query Parameters**:
- `latitude`: number (required) - Current latitude
- `longitude`: number (required) - Current longitude
- `heading`: number (optional) - Direction in degrees (0-360)
- `speed`: number (optional) - Speed in km/h

**Response Schema**:
```json
{
  "status": "updated",
  "mission": { /* Mission details */ },
  "volunteer": { /* Volunteer details */ }
}
```

**Behavior**:
- Validates mission exists and is in "en_route" or "on_scene" status
- Updates volunteer location and navigation fields
- Recalculates route and ETA using current position
- Broadcasts `victim_update` WebSocket event with updated route information

**Section sources**
- [rescue.py:172-239](file://backend/routers/rescue.py#L172-L239)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

### Mission Status Updates
Track and update mission progress through completion or abort scenarios.

**Endpoint**: `PATCH /api/rescue/{mission_id}/status`

**Path Parameters**:
- `mission_id`: integer (required) - Target mission identifier

**Request Schema**:
- `status`: string (required) - New mission status
- `notes`: string (optional) - Additional information

**Valid Status Values**:
- `en_route` - On the way to victim
- `on_scene` - At victim location  
- `completed` - Mission finished successfully
- `aborted` - Mission cancelled

**Behavior**:
- Updates mission status and notes
- On completion/abort: frees volunteer (`is_on_mission = false`)
- Updates associated SOS status accordingly
- Broadcasts `mission_update` WebSocket event

**Section sources**
- [rescue.py:127-158](file://backend/routers/rescue.py#L127-L158)

### Geographic Filtering and Priority Integration
The system integrates with priority scoring and geographic services for intelligent mission allocation:

```mermaid
flowchart TD
SOS_RECEIVED["SOS Signal Received"] --> SEVERITY_CLASSIFY["Severity Classification"]
SEVERITY_CLASSIFY --> CALCULATE_PRIORITY["Priority Score Calculation"]
CALCULATE_PRIORITY --> PROXIMITY_SCORE["Proximity Score<br/>Distance to nearest available volunteer"]
CALCULATE_PRIORITY --> TIMDECAY_SCORE["Time Decay Score<br/>Age of SOS signal"]
CALCULATE_PRIORITY --> RISKZONE_SCORE["Risk Zone Bonus<br/>Geographic risk factors"]
PROXIMITY_SCORE --> ALLOCATION["Mission Allocation"]
TIMDECAY_SCORE --> ALLOCATION
RISKZONE_SCORE --> ALLOCATION
ALLOCATION --> ROUTE_CALCULATION["Route Calculation via OSRM"]
ROUTE_CALCULATION --> ETA_UPDATE["ETA and Distance Updates"]
ETA_UPDATE --> VICTIM_NOTIFICATION["Victim App Notification"]
```

**Diagram sources**
- [priority_engine.py:56-92](file://backend/services/priority_engine.py#L56-L92)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)

**Section sources**
- [priority_engine.py:56-92](file://backend/services/priority_engine.py#L56-L92)
- [README.md:56-68](file://README.md#L56-L68)

## Dependency Analysis
The volunteer management system has several key dependencies and relationships:

```mermaid
graph LR
subgraph "External Services"
OSRM["OSRM Routing Service"]
TWILIO["Twilio SMS Service"]
end
subgraph "Internal Components"
VOL_ROUTER["Volunteer Router"]
RESCUE_ROUTER["Rescue Router"]
VOL_MODEL["Volunteer Model"]
SOS_MODEL["SOS Model"]
RESCUE_MODEL["RescueMission Model"]
ROUTING_SERVICE["Routing Service"]
PRIORITY_ENGINE["Priority Engine"]
WEBSOCKET["WebSocket Hub"]
end
VOL_ROUTER --> VOL_MODEL
VOL_ROUTER --> WEBSOCKET
RESCUE_ROUTER --> SOS_MODEL
RESCUE_ROUTER --> RESCUE_MODEL
RESCUE_ROUTER --> ROUTING_SERVICE
RESCUE_ROUTER --> WEBSOCKET
PRIORITY_ENGINE --> SOS_MODEL
ROUTING_SERVICE --> OSRM
VOL_ROUTER --> OSRM
SOS_MODEL --> TWILIO
```

**Diagram sources**
- [volunteer.py:15](file://backend/routers/volunteer.py#L15)
- [rescue.py:19](file://backend/routers/rescue.py#L19)
- [routing_service.py:12](file://backend/services/routing_service.py#L12)

**Section sources**
- [volunteer.py:15](file://backend/routers/volunteer.py#L15)
- [rescue.py:19](file://backend/routers/rescue.py#L19)
- [database.py:33-57](file://backend/database.py#L33-L57)

## Performance Considerations
The volunteer management system is designed for real-time performance in disaster scenarios:

### Database Design
- Asynchronous SQLAlchemy sessions for non-blocking operations
- Indexes on frequently queried fields (volunteer ID, SOS ID, status)
- Efficient serialization using custom `to_dict()` methods

### Routing Performance
- OSRM integration for optimal route calculation
- Cached route data to minimize repeated calculations
- Asynchronous HTTP requests to avoid blocking

### WebSocket Broadcasting
- Minimal payload broadcasting for real-time updates
- Event-driven architecture for efficient client updates

### Geographic Operations
- Haversine distance calculations for proximity scoring
- Optimized SQL queries for volunteer filtering
- Batch operations for bulk updates

## Troubleshooting Guide

### Common Issues and Solutions

**Volunteer Registration Failures**
- Verify required fields: `name` and `specialty`
- Check database connectivity and migrations
- Ensure volunteer position data is valid (latitude/longitude ranges)

**Location Update Errors**
- Confirm volunteer exists before updating location
- Validate GPS coordinates are within acceptable ranges
- Check WebSocket connection for broadcast failures

**Mission Claiming Problems**
- Verify SOS status is "active" (not claimed/resolved)
- Ensure volunteer has location data for route calculation
- Check duplicate prevention logic for race conditions

**Priority Scoring Issues**
- Validate proximity calculations for available volunteers
- Check risk zone polygon intersections
- Review time decay calculations for SOS age

**Section sources**
- [volunteer.py:79-82](file://backend/routers/volunteer.py#L79-L82)
- [rescue.py:40-44](file://backend/routers/rescue.py#L40-L44)
- [database.py:47-57](file://backend/database.py#L47-L57)

## Conclusion
The volunteer management endpoints provide a comprehensive foundation for disaster response coordination. The system supports complete volunteer lifecycle management from registration through mission completion, with integrated geographic routing, priority scoring, and real-time communication through WebSocket broadcasts. The modular architecture enables easy extension for additional features while maintaining performance and reliability in critical situations.

The endpoints are designed for both mobile applications and web dashboards, supporting offline-first operation with background synchronization capabilities. The integration with the priority scoring system ensures optimal resource allocation based on severity, proximity, and geographic risk factors.