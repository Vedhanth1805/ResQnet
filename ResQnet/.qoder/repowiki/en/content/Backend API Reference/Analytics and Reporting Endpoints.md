# Analytics and Reporting Endpoints

<cite>
**Referenced Files in This Document**
- [main.py](file://backend/main.py)
- [analytics.py](file://backend/routers/analytics.py)
- [clustering.py](file://backend/services/clustering.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [sos.py](file://backend/models/sos.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [rescue.py](file://backend/models/rescue.py)
- [database.py](file://backend/database.py)
- [config.py](file://backend/config.py)
- [seed.py](file://backend/seed.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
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
This document provides API documentation for analytics and reporting endpoints focused on spatial analytics, risk zone prediction, priority ranking, and system metrics. It covers HTTP methods, URL patterns, request/response schemas, parameter specifications, and the analytics workflow. It also documents integrations with clustering services, routing analytics, and real-time broadcasting for dynamic visualization.

## Project Structure
The analytics endpoints are exposed under /api/analytics and are integrated into the main FastAPI application. Supporting services handle clustering, priority scoring, and routing. Data models define the SOS signals, volunteers, and rescue missions used by analytics.

```mermaid
graph TB
subgraph "Application"
A["FastAPI App<br/>backend/main.py"]
R["Analytics Router<br/>backend/routers/analytics.py"]
S1["Clustering Service<br/>backend/services/clustering.py"]
S2["Priority Engine<br/>backend/services/priority_engine.py"]
S3["Routing Service<br/>backend/services/routing_service.py"]
M1["SOSSignal Model<br/>backend/models/sos.py"]
M2["Volunteer Model<br/>backend/models/volunteer.py"]
M3["RescueMission Model<br/>backend/models/rescue.py"]
DB["Database Session<br/>backend/database.py"]
CFG["Config<br/>backend/config.py"]
end
A --> R
R --> DB
R --> S1
R --> S2
R --> S3
R --> M1
R --> M2
R --> M3
DB --> CFG
```

**Diagram sources**
- [main.py:76-98](file://backend/main.py#L76-L98)
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)
- [sos.py:8-70](file://backend/models/sos.py#L8-L70)
- [volunteer.py:8-44](file://backend/models/volunteer.py#L8-L44)
- [rescue.py:8-40](file://backend/models/rescue.py#L8-L40)
- [database.py:25-30](file://backend/database.py#L25-L30)
- [config.py:6-10](file://backend/config.py#L6-L10)

**Section sources**
- [main.py:76-98](file://backend/main.py#L76-L98)
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)

## Core Components
- Analytics Router: Exposes endpoints for heatmap generation, risk zones, priority lists, routing analytics, coverage, and system stats.
- Clustering Service: DBSCAN-based spatial clustering for SOS signals with fallback behavior.
- Priority Engine: Composite scoring model for SOS signals considering severity, time decay, proximity, and risk zones.
- Routing Service: OSRM integration for optimal route calculation and ETA.
- Data Models: SOSSignal, Volunteer, and RescueMission used by analytics endpoints.
- Database Session: Async SQLAlchemy session provider.
- Config: OSRM base URL and profile used by routing service.

**Section sources**
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)
- [sos.py:8-70](file://backend/models/sos.py#L8-L70)
- [volunteer.py:8-44](file://backend/models/volunteer.py#L8-L44)
- [rescue.py:8-40](file://backend/models/rescue.py#L8-L40)
- [database.py:25-30](file://backend/database.py#L25-L30)
- [config.py:6-10](file://backend/config.py#L6-L10)

## Architecture Overview
The analytics workflow integrates data retrieval, spatial clustering, risk zone computation, priority scoring, and routing analytics. Real-time updates are broadcast via WebSocket for dynamic visualization.

```mermaid
sequenceDiagram
participant Client as "Client"
participant API as "Analytics Router"
participant DB as "Database Session"
participant Cluster as "Clustering Service"
participant Priority as "Priority Engine"
participant Route as "Routing Service"
Client->>API : GET /api/analytics/heatmap
API->>DB : Query active/claimed SOS signals
DB-->>API : SOS records
API->>Cluster : cluster_sos_signals(sos_list)
Cluster-->>API : {clusters, noise, heatmap}
API-->>Client : Clustered heatmap data
Client->>API : GET /api/analytics/risk-zones
API->>DB : Query all SOS signals
DB-->>API : SOS records
API->>Cluster : get_risk_zones(sos_list)
Cluster-->>API : [{risk polygons...}]
API-->>Client : Risk zones
Client->>API : GET /api/analytics/priority-list
API->>DB : Query active SOS signals ordered by priority_score
DB-->>API : SOS records
API-->>Client : Priority-sorted SOS list
Client->>API : GET /api/analytics/route
API->>Route : calculate_route(origin, dest, profile)
Route-->>API : RouteResult
API-->>Client : Route metrics and geometry
Client->>API : GET /api/analytics/coverage
API->>DB : Query active volunteers and active SOS signals
DB-->>API : Volunteers and SOS signals
API-->>Client : Coverage metrics
Client->>API : GET /api/analytics/stats
API->>DB : Aggregate counts for SOS, volunteers, missions
DB-->>API : Counts
API-->>Client : System stats
```

**Diagram sources**
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)

## Detailed Component Analysis

### Endpoint Catalog and Workflows

#### GET /api/analytics/heatmap
- Purpose: Return clustered SOS data for heatmap visualization.
- Request
  - Method: GET
  - URL: /api/analytics/heatmap
  - Query Parameters: None
- Response
  - Body: JSON object with keys:
    - clusters: array of cluster objects with center coordinates, count, average/max severity, and member IDs
    - noise: array of SOS signals not belonging to any cluster
    - heatmap: array of point objects with lat, lon, and intensity for Leaflet Heat
- Processing Logic
  - Fetch active and claimed SOS signals
  - Convert to dictionaries
  - Cluster using DBSCAN with haversine metric and optional fallback
- Notes
  - Intended for real-time dashboard overlays

**Section sources**
- [analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

#### GET /api/analytics/risk-zones
- Purpose: Return predicted risk zone polygons based on SOS density.
- Request
  - Method: GET
  - URL: /api/analytics/risk-zones
  - Query Parameters: None
- Response
  - Body: JSON object with key:
    - zones: array of risk zone objects with bounding box, risk level, density, average severity, and risk score
- Processing Logic
  - Aggregate SOS signals on a geographic grid
  - Compute density and average severity per cell
  - Derive risk score and categorize risk level
  - Sort zones by risk score descending
- Notes
  - Suitable for polygon overlays on maps

**Section sources**
- [analytics.py:31-38](file://backend/routers/analytics.py#L31-L38)
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

#### GET /api/analytics/priority-list
- Purpose: Return active SOS signals sorted by priority score (highest first).
- Request
  - Method: GET
  - URL: /api/analytics/priority-list
  - Query Parameters: None
- Response
  - Body: Array of SOS signal objects (limited to top results)
- Processing Logic
  - Query active SOS signals
  - Order by priority_score descending
  - Limit to a small number for dashboard display
- Notes
  - Integrates with Priority Engine scoring

**Section sources**
- [analytics.py:41-51](file://backend/routers/analytics.py#L41-L51)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

#### GET /api/analytics/route
- Purpose: Calculate optimal route between two points using OSRM.
- Request
  - Method: GET
  - URL: /api/analytics/route
  - Query Parameters:
    - origin_lat: float, required, origin latitude
    - origin_lon: float, required, origin longitude
    - dest_lat: float, required, destination latitude
    - dest_lon: float, required, destination longitude
    - profile: string, optional, routing profile (driving, walking, cycling)
- Response
  - Body: RouteResult with:
    - distance_meters: integer
    - duration_seconds: integer
    - distance_formatted: string
    - eta_formatted: string
    - polyline: string (encoded)
    - geometry: array of {lat, lon}
    - steps: array of turn-by-turn steps
- Processing Logic
  - Call OSRM route service with given profile
  - Decode polyline and compute formatted metrics
- Notes
  - Uses OSRM base URL and profile from config

**Section sources**
- [analytics.py:54-78](file://backend/routers/analytics.py#L54-L78)
- [routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)
- [config.py:8-10](file://backend/config.py#L8-L10)

#### GET /api/analytics/coverage
- Purpose: Return volunteer coverage analysis.
- Request
  - Method: GET
  - URL: /api/analytics/coverage
  - Query Parameters: None
- Response
  - Body: JSON object with:
    - total_volunteers: integer
    - available_volunteers: integer
    - on_mission: integer
    - active_sos: integer
    - avg_response_distance_meters: float or null
    - avg_response_distance_formatted: string or null
- Processing Logic
  - Count active volunteers and on-mission volunteers
  - Compute average response distance across SOS signals with distance_meters populated
- Notes
  - Uses formatted helpers from routing service

**Section sources**
- [analytics.py:81-122](file://backend/routers/analytics.py#L81-L122)
- [routing_service.py:113-134](file://backend/services/routing_service.py#L113-L134)

#### GET /api/analytics/stats
- Purpose: Return comprehensive system statistics.
- Request
  - Method: GET
  - URL: /api/analytics/stats
  - Query Parameters: None
- Response
  - Body: JSON object with nested counts for SOS, volunteers, and missions
- Processing Logic
  - Perform SQL COUNT queries grouped by status where applicable
- Notes
  - Provides high-level operational KPIs

**Section sources**
- [analytics.py:125-169](file://backend/routers/analytics.py#L125-L169)

### Parameter Specifications

- Geographic Queries
  - origin_lat, origin_lon, dest_lat, dest_lon: floats representing WGS84 coordinates
  - profile: string from driving, walking, cycling
- Time Range Filters
  - Not directly supported by analytics endpoints; consider filtering upstream or at the caller level
- Severity Thresholds
  - severity: integer scale used by clustering and priority scoring
- Clustering Algorithms
  - DBSCAN with haversine metric and ball_tree algorithm
  - Parameters: eps_km (default 1.0), min_samples (default 2)
  - Fallback behavior when scikit-learn unavailable or insufficient data

**Section sources**
- [analytics.py:54-78](file://backend/routers/analytics.py#L54-L78)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

### Request/Response Schemas

- Heatmap Generation
  - Request: GET /api/analytics/heatmap
  - Response: {
      clusters: [ { cluster_id, center_lat, center_lon, count, avg_severity, max_severity, ids } ],
      noise: [ { SOS objects } ],
      heatmap: [ { lat, lon, intensity } ]
    }
- Risk Zone Analysis
  - Request: GET /api/analytics/risk-zones
  - Response: { zones: [ { lat, lon, lat_min, lat_max, lon_min, lon_max, risk_level, density, avg_severity, risk_score } ] }
- Priority Lists
  - Request: GET /api/analytics/priority-list
  - Response: [ { SOS objects }, ... ] ordered by priority_score desc
- Routing Analytics
  - Request: GET /api/analytics/route?origin_lat={float}&origin_lon={float}&dest_lat={float}&dest_lon={float}&profile={string}
  - Response: {
      distance_meters: integer,
      duration_seconds: integer,
      distance_formatted: string,
      eta_formatted: string,
      polyline: string,
      geometry: [ { lat, lon } ],
      steps: [ { instruction, distance, duration, maneuver } ]
    }
- Coverage Metrics
  - Request: GET /api/analytics/coverage
  - Response: {
      total_volunteers: integer,
      available_volunteers: integer,
      on_mission: integer,
      active_sos: integer,
      avg_response_distance_meters: number|null,
      avg_response_distance_formatted: string|null
    }
- System Stats
  - Request: GET /api/analytics/stats
  - Response: {
      sos: { total, active, claimed, resolved },
      volunteers: { total, active },
      missions: { total, active }
    }

**Section sources**
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [routing_service.py:18-25](file://backend/services/routing_service.py#L18-L25)

### Analytics Workflow Details

#### Spatial Aggregation and Clustering
- Input: SOS signals with lat/lon and severity
- Steps:
  - Validate presence of SOS data
  - Compute haversine distance matrix
  - Apply DBSCAN clustering with configurable eps and min_samples
  - Build heatmap points weighted by severity
- Outputs: clusters, noise, and heatmap arrays

```mermaid
flowchart TD
Start(["Start"]) --> Load["Load SOS signals"]
Load --> Empty{"Any SOS?"}
Empty --> |No| ReturnEmpty["Return empty clusters/noise/heatmap"]
Empty --> |Yes| Prepare["Prepare coordinates"]
Prepare --> Sklearn{"Scikit-learn available<br/>and sufficient data?"}
Sklearn --> |No| Fallback["Fallback: single-point clusters<br/>and heatmap"]
Sklearn --> |Yes| Fit["Fit DBSCAN with haversine"]
Fit --> Labels["Get cluster labels"]
Labels --> Build["Aggregate clusters<br/>compute stats"]
Build --> Heatmap["Build heatmap points"]
Fallback --> Heatmap
Heatmap --> Done(["Done"])
ReturnEmpty --> Done
```

**Diagram sources**
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

**Section sources**
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

#### Risk Zone Identification
- Input: SOS signals with lat/lon and severity
- Steps:
  - Grid aggregation with configurable grid size
  - Compute density and average severity per grid cell
  - Derive risk score and categorize risk level
  - Sort zones by risk score descending
- Outputs: risk zones with bounding boxes and metadata

```mermaid
flowchart TD
Start(["Start"]) --> Load["Load SOS signals"]
Load --> Empty{"Any SOS?"}
Empty --> |No| ReturnEmpty["Return empty zones"]
Empty --> |Yes| Grid["Grid aggregation"]
Grid --> Score["Compute density and severity"]
Score --> Risk["Derive risk score and level"]
Risk --> Sort["Sort by risk score desc"]
Sort --> Done(["Done"])
ReturnEmpty --> Done
```

**Diagram sources**
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

**Section sources**
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

#### Priority Ranking
- Input: SOS signal attributes and current volunteers
- Steps:
  - Compute severity score (0–40)
  - Compute time decay score (0–25)
  - Compute proximity score to nearest available volunteer (0–25)
  - Add risk zone bonus (0–10)
  - Sum and cap at 100
- Outputs: priority score and urgency label

```mermaid
flowchart TD
Start(["Start"]) --> Params["Collect inputs:<br/>lat, lon, severity, created_at,<br/>volunteers, risk_zones"]
Params --> Severity["Severity score (0–40)"]
Params --> Time["Time decay score (0–25)"]
Params --> Proximity["Proximity score (0–25)"]
Params --> Risk["Risk zone bonus (0–10)"]
Severity --> Sum["Sum scores ≤ 100"]
Time --> Sum
Proximity --> Sum
Risk --> Sum
Sum --> Label["Urgency label"]
Label --> Done(["Done"])
```

**Diagram sources**
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

**Section sources**
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

#### Real-Time Dashboard Metrics
- Integration points:
  - WebSocket router broadcasts live updates to connected dashboards
  - Analytics endpoints supply static metrics and spatial data
- Typical flow:
  - Client connects to WebSocket
  - Server sends connection count and welcomes client
  - Clients may subscribe to SOS-specific channels for tracking

```mermaid
sequenceDiagram
participant Client as "Dashboard Client"
participant WS as "WebSocket Router"
participant Manager as "ConnectionManager"
Client->>WS : Connect /ws
WS->>Manager : register connection
Manager-->>Client : Welcome + dashboard_count
Client->>WS : Subscribe to SOS channel (optional)
WS->>Manager : add subscription
Manager-->>Client : Confirmation
Note over Client,Manager : Live updates broadcast to subscribed clients
```

**Diagram sources**
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)

**Section sources**
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)

### Examples

- Heatmap Generation
  - Request: GET /api/analytics/heatmap
  - Expected Response: clusters, noise, heatmap arrays suitable for Leaflet Heat
- Geographic Clustering
  - Adjust clustering parameters via clustering service; default eps_km=1.0, min_samples=2
- Priority Queue Management
  - Request: GET /api/analytics/priority-list
  - Use the returned list to drive dispatch decisions
- System Performance Monitoring
  - Request: GET /api/analytics/stats
  - Monitor SOS, volunteer, and mission counts over time

**Section sources**
- [analytics.py:19-51](file://backend/routers/analytics.py#L19-L51)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

## Dependency Analysis
- Analytics Router depends on:
  - Database session provider for ORM queries
  - Clustering service for spatial analytics
  - Priority engine for scoring
  - Routing service for route analytics
  - Data models for serialization
- Routing service depends on:
  - OSRM base URL and profile from config
- Database session depends on:
  - Configured DATABASE_URL

```mermaid
graph LR
Analytics["Analytics Router"] --> DB["Database Session"]
Analytics --> Cluster["Clustering Service"]
Analytics --> Priority["Priority Engine"]
Analytics --> Route["Routing Service"]
Route --> Config["Config"]
DB --> Config
Analytics --> Models["SOSSignal/Volunteer/RescueMission"]
```

**Diagram sources**
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)
- [config.py:6-10](file://backend/config.py#L6-L10)
- [database.py:25-30](file://backend/database.py#L25-L30)

**Section sources**
- [analytics.py:19-169](file://backend/routers/analytics.py#L19-L169)
- [routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)
- [database.py:25-30](file://backend/database.py#L25-L30)
- [config.py:6-10](file://backend/config.py#L6-L10)

## Performance Considerations
- Clustering
  - DBSCAN with haversine metric scales with O(n^2) distance computations; consider reducing input size or enabling fallback for large datasets
- Risk Zone Aggregation
  - Grid-based aggregation is linear in the number of SOS signals; tune grid_size for balance between granularity and performance
- Priority Scoring
  - Proximity scoring iterates available volunteers; pre-filter volunteers to reduce cost
- Routing
  - OSRM calls are external; cache frequently requested routes and apply timeouts to avoid blocking
- Database
  - Use appropriate indexes on SOS status and timestamps; limit result sets for priority-list and stats

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- No SOS data returned
  - Verify database connectivity and seeding; check that SOS signals exist with active/claimed status where required
- Empty clusters or heatmap
  - Ensure SOS signals have valid lat/lon; confirm scikit-learn availability for clustering
- Routing failures
  - Confirm OSRM_BASE_URL and OSRM_PROFILE; check network connectivity and OSRM service availability
- Coverage metrics show null average
  - Some SOS signals may lack distance_meters; populate route tracking fields to enable accurate averages
- Real-time updates not received
  - Ensure WebSocket connection is established and subscriptions are sent; verify connection manager state

**Section sources**
- [database.py:25-30](file://backend/database.py#L25-L30)
- [seed.py:56-129](file://backend/seed.py#L56-L129)
- [routing_service.py:56-93](file://backend/services/routing_service.py#L56-L93)
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)

## Conclusion
The analytics and reporting endpoints provide a cohesive foundation for spatial visualization, risk assessment, priority management, and system monitoring. They integrate clustering, routing, and real-time broadcasting to support dynamic dashboards and informed dispatch decisions. Tuning clustering parameters, optimizing database queries, and leveraging caching can further improve performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Models Used by Analytics
```mermaid
erDiagram
SOS_SIGNALS {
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
int volunteer_id FK
text route_polyline
int eta_seconds
int distance_meters
datetime created_at
datetime updated_at
}
VOLUNTEERS {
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
RESCUE_MISSIONS {
int id PK
int sos_id FK
int volunteer_id FK
string status
string notes
datetime claimed_at
datetime completed_at
text route_polyline
int eta_seconds
int distance_meters
}
VOLUNTEERS ||--o{ SOS_SIGNALS : "claims"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "generates"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "performs"
```

**Diagram sources**
- [sos.py:8-70](file://backend/models/sos.py#L8-L70)
- [volunteer.py:8-44](file://backend/models/volunteer.py#L8-L44)
- [rescue.py:8-40](file://backend/models/rescue.py#L8-L40)