# Geospatial Data Handling

<cite>
**Referenced Files in This Document**
- [models/sos.py](file://backend/models/sos.py)
- [models/volunteer.py](file://backend/models/volunteer.py)
- [models/rescue.py](file://backend/models/rescue.py)
- [database.py](file://backend/database.py)
- [routers/sos.py](file://backend/routers/sos.py)
- [routers/volunteer.py](file://backend/routers/volunteer.py)
- [routers/analytics.py](file://backend/routers/analytics.py)
- [services/clustering.py](file://backend/services/clustering.py)
- [services/routing_service.py](file://backend/services/routing_service.py)
- [services/priority_engine.py](file://backend/services/priority_engine.py)
- [config.py](file://backend/config.py)
- [seed.py](file://backend/seed.py)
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
This document explains how geospatial data is modeled, stored, queried, and optimized in the ResQnet backend. It covers coordinate storage formats, spatial indexing strategies, spatial query optimization, PostGIS integration notes, coordinate systems, spatial data types, and indexing approaches. It also documents distance calculations, proximity searches, geographic clustering, and the generation of geographic heatmaps. Finally, it addresses performance implications, caching strategies for frequently accessed spatial data, and coordinate precision and validation considerations for emergency scenarios.

## Project Structure
The geospatial capabilities are implemented across models, routers, services, and configuration:
- Models define latitude/longitude fields and related route tracking fields.
- Routers expose endpoints for SOS submission, tracking, routing, and analytics.
- Services implement clustering, routing via OSRM, and priority scoring with proximity calculations.
- Configuration defines database connectivity and routing service endpoints.

```mermaid
graph TB
subgraph "Models"
M1["SOSSignal<br/>latitude, longitude, route fields"]
M2["Volunteer<br/>latitude, longitude, heading, speed"]
M3["RescueMission<br/>route fields"]
end
subgraph "Routers"
R1["/api/sos/*"]
R2["/api/volunteer/*"]
R3["/api/analytics/*"]
end
subgraph "Services"
S1["Clustering<br/>DBSCAN + Haversine"]
S2["Routing Service<br/>OSRM integration"]
S3["Priority Engine<br/>Proximity scoring"]
end
C1["Config<br/>DATABASE_URL, OSRM_*"]
R1 --> M1
R2 --> M2
R3 --> M1
R3 --> M2
R3 --> M3
R1 --> S3
R1 --> S2
R3 --> S1
S1 --> M1
S2 --> M1
S3 --> M1
S3 --> M2
C1 --> R1
C1 --> R2
C1 --> R3
```

**Diagram sources**
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [config.py:6-10](file://backend/config.py#L6-L10)

**Section sources**
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [config.py:6-10](file://backend/config.py#L6-L10)

## Core Components
- Coordinate storage: latitude and longitude are stored as floating-point numbers in the SOS, Volunteer, and RescueMission models.
- Spatial data types: No PostGIS-specific types are used; coordinates are standard numeric fields.
- Indexing: Primary keys are indexed; no explicit spatial indexes are defined in the SQLAlchemy models.
- Routing: OSRM integration provides turn-by-turn directions, ETAs, and route polylines.
- Clustering: DBSCAN-based clustering with Haversine distance for heatmap generation and risk zones.
- Priority scoring: Proximity-based scoring using Haversine distance to the nearest available volunteer.

Key implementation references:
- [SOSSignal model:8-41](file://backend/models/sos.py#L8-L41)
- [Volunteer model:8-45](file://backend/models/volunteer.py#L8-L45)
- [RescueMission model:8-41](file://backend/models/rescue.py#L8-L41)
- [Routing service:27-93](file://backend/services/routing_service.py#L27-L93)
- [Clustering service:35-121](file://backend/services/clustering.py#L35-L121)
- [Priority engine:99-117](file://backend/services/priority_engine.py#L99-L117)

**Section sources**
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

## Architecture Overview
The system integrates location-aware models with routing and clustering services. SOS submissions trigger priority scoring and optional route computation. Analytics endpoints provide clustering and risk zone overlays for visualization.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant SOS as "SOS Router"
participant DB as "Database"
participant PE as "Priority Engine"
participant RS as "Routing Service"
participant WS as "WebSocket"
Client->>SOS : POST /api/sos (latitude, longitude, message)
SOS->>DB : Insert SOSSignal
SOS->>PE : calculate(sos_lat, sos_lon, severity, created_at, volunteers)
PE-->>SOS : priority_score
SOS->>DB : Update priority_score
SOS->>WS : Broadcast new_sos
alt Phone provided
SOS-->>Client : Confirmation SMS sent
end
opt Route requested
SOS->>RS : calculate_route(volunteer_lat, volunteer_lon, sos_lat, sos_lon)
RS-->>SOS : RouteResult (polyline, distance, duration)
SOS->>DB : Update route_polyline, eta_seconds, distance_meters
end
SOS-->>Client : SOS payload
```

**Diagram sources**
- [routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)

**Section sources**
- [routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)

## Detailed Component Analysis

### Coordinate Storage and Data Types
- SOSSignal stores latitude and longitude as Float and includes route tracking fields (polyline, ETA, distance).
- Volunteer stores latitude and longitude as Float and includes navigation fields (heading, speed).
- RescueMission stores route tracking fields mirroring SOS.

Coordinate system used:
- Coordinates are stored as WGS84 latitude/longitude (decimal degrees). This is evidenced by the use of standard Float fields and the Haversine formula used for distance calculations.

Spatial data types:
- No PostGIS geometry/geography types are used. Coordinates are scalar numeric fields.

Indexing approaches:
- Primary keys are indexed by SQLAlchemy ORM.
- No spatial GIST/GIN indexes are defined in the models.

Validation and precision:
- Latitude/longitude are Float; precision depends on client-side capture and server-side parsing.
- Validation rules are minimal in the models; coordinate bounds checks are not enforced in code.

**Section sources**
- [models/sos.py:12-13](file://backend/models/sos.py#L12-L13)
- [models/volunteer.py:13-14](file://backend/models/volunteer.py#L13-L14)
- [models/rescue.py:20-22](file://backend/models/rescue.py#L20-L22)
- [services/priority_engine.py:20-27](file://backend/services/priority_engine.py#L20-L27)

### Routing and Distance Calculations
- OSRM integration computes optimal routes, ETAs, and polylines.
- The routing service decodes encoded polylines and formats distances and ETAs.
- Nearest-road snapping is supported via OSRM’s nearest endpoint.

```mermaid
sequenceDiagram
participant SOS as "SOS Router"
participant RS as "Routing Service"
participant OSRM as "OSRM API"
SOS->>RS : calculate_route(origin_lat, origin_lon, dest_lat, dest_lon)
RS->>OSRM : GET /route/v1/driving/{o_lon,o_lat};{d_lon,d_lat}
OSRM-->>RS : Route JSON (distance, duration, geometry)
RS-->>SOS : RouteResult (polyline, geometry, steps)
SOS->>SOS : Persist route_polyline, eta_seconds, distance_meters
```

**Diagram sources**
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [routers/sos.py:262-281](file://backend/routers/sos.py#L262-L281)

**Section sources**
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [routers/sos.py:262-281](file://backend/routers/sos.py#L262-L281)

### Proximity Searches and Proximity-Based Scoring
- Proximity scoring is computed using the Haversine distance to the nearest available volunteer.
- The score scales with distance up to a threshold, contributing up to 25 points toward the composite priority score.

```mermaid
flowchart TD
Start(["Start proximity scoring"]) --> CheckVolunteers["Any active, available volunteers with coords?"]
CheckVolunteers --> |No| FullScore["Return max proximity penalty (25.0)"]
CheckVolunteers --> |Yes| ComputeMinDist["Compute min Haversine distance"]
ComputeMinDist --> Scale["Scale to 0–25 based on 10 km max"]
Scale --> End(["Return proximity score"])
```

**Diagram sources**
- [services/priority_engine.py:56-81](file://backend/services/priority_engine.py#L56-L81)

**Section sources**
- [services/priority_engine.py:56-81](file://backend/services/priority_engine.py#L56-L81)

### Geographic Clustering and Heatmaps
- DBSCAN clustering groups nearby SOS signals using Haversine distance and returns clusters, noise, and heatmap points.
- Heatmap points are weighted by severity for visualization.

```mermaid
flowchart TD
Start(["Cluster SOS signals"]) --> Fetch["Fetch SOS list with lat/lng/severity"]
Fetch --> CheckSklearn["Scikit-learn available and sufficient points?"]
CheckSklearn --> |No| Fallback["Treat each SOS as a point<br/>Build heatmap from SOS list"]
CheckSklearn --> |Yes| Fit["Fit DBSCAN with Haversine metric"]
Fit --> Labels["Get cluster labels"]
Labels --> Aggregate["Aggregate per cluster:<br/>center, count, avg/max severity"]
Aggregate --> Heatmap["Build heatmap points weighted by severity"]
Fallback --> Return["Return clusters=noise=heatmap"]
Heatmap --> Return
```

**Diagram sources**
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

**Section sources**
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [routers/analytics.py:19-28](file://backend/routers/analytics.py#L19-L28)

### Risk Zones and Density Aggregation
- Risk zones are computed by aggregating SOS density on a geographic grid and assigning risk levels based on density and average severity.

```mermaid
flowchart TD
Start(["Compute risk zones"]) --> Grid["Initialize grid cells"]
Grid --> Accumulate["For each SOS: add severity to cell"]
Accumulate --> Score["Compute density × avg severity per cell"]
Score --> Classify["Classify risk level (critical/high/medium/low)"]
Classify --> Sort["Sort zones by risk score desc"]
Sort --> Return(["Return zones"])
```

**Diagram sources**
- [services/clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

**Section sources**
- [services/clustering.py:124-163](file://backend/services/clustering.py#L124-L163)
- [routers/analytics.py:31-38](file://backend/routers/analytics.py#L31-L38)

### PostGIS Integration Notes
- The current implementation does not use PostGIS geometry/geography types or native spatial functions.
- All spatial operations are performed in Python (Haversine distance, DBSCAN clustering).
- To integrate PostGIS:
  - Replace Float latitude/longitude fields with PostGIS geometry(Point) fields.
  - Use ST_Distance, ST_DWithin, and spatial indexes (GIST) for efficient proximity queries.
  - Use PostGIS functions for clustering and density analysis where appropriate.

[No sources needed since this section provides conceptual guidance]

### Spatial Query Optimization Techniques
- Current state: No spatial indexes; queries rely on standard SQL filters and Python-side computations.
- Recommended optimizations:
  - Add GIST indexes on Point columns if migrating to PostGIS.
  - Use ST_DWithin for proximity searches instead of Python-side loops.
  - Precompute and cache frequently accessed route results and clusterings.
  - Paginate and filter by status/time windows to reduce dataset sizes.

[No sources needed since this section provides general guidance]

### Examples of Spatial Queries and Workflows
- Finding nearby volunteers:
  - Filter active, available volunteers and compute Haversine distance to a target location; select the minimum-distance volunteer.
  - Reference: [Proximity scoring:56-81](file://backend/services/priority_engine.py#L56-L81)
- Calculating distances between SOS locations and responder positions:
  - Use Haversine distance for point-to-point distance; optionally integrate OSRM for road distances.
  - References: [Haversine function:20-27](file://backend/services/priority_engine.py#L20-L27), [OSRM route:27-93](file://backend/services/routing_service.py#L27-L93)
- Generating geographic heatmaps:
  - Aggregate SOS points by severity and return heatmap entries for visualization.
  - Reference: [Heatmap construction:111-119](file://backend/services/clustering.py#L111-L119)

**Section sources**
- [services/priority_engine.py:20-27](file://backend/services/priority_engine.py#L20-L27)
- [services/priority_engine.py:56-81](file://backend/services/priority_engine.py#L56-L81)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [services/clustering.py:111-119](file://backend/services/clustering.py#L111-L119)

## Dependency Analysis
The geospatial pipeline connects routers, models, and services:

```mermaid
graph LR
SOSRouter["SOS Router"] --> SOSModel["SOSSignal Model"]
SOSRouter --> VolModel["Volunteer Model"]
SOSRouter --> ResModel["RescueMission Model"]
SOSRouter --> Priority["Priority Engine"]
SOSRouter --> Routing["Routing Service"]
AnalyticsRouter["Analytics Router"] --> SOSModel
AnalyticsRouter --> VolModel
AnalyticsRouter --> Clustering["Clustering Service"]
VolRouter["Volunteer Router"] --> VolModel
```

**Diagram sources**
- [routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

**Section sources**
- [routers/sos.py:92-146](file://backend/routers/sos.py#L92-L146)
- [routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [routers/volunteer.py:41-103](file://backend/routers/volunteer.py#L41-L103)
- [models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

## Performance Considerations
- Distance calculations:
  - Haversine distance is O(n) per SOS against volunteers; for large datasets, consider vectorized computation or spatial indexing.
- Routing:
  - OSRM calls are external HTTP requests; cache route results and polylines to avoid repeated network calls.
- Clustering:
  - DBSCAN with Haversine metric is O(n^2) for dense datasets; consider sampling or spatial partitioning for scalability.
- Database:
  - Without spatial indexes, filtering by proximity requires scanning or computing distances in-memory; adding GIST indexes would improve performance.
- Caching strategies:
  - Cache recent SOS lists, volunteer availability, and cluster results.
  - Cache route results keyed by origin/destination pairs and profiles.
  - Cache risk zones derived from historical SOS density.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- OSRM routing failures:
  - Symptoms: route calculation returns None or error payload.
  - Actions: Verify OSRM_BASE_URL and profile; check network connectivity; handle fallbacks gracefully.
  - Reference: [Routing service error handling:91-93](file://backend/services/routing_service.py#L91-L93)
- Missing volunteer coordinates:
  - Symptoms: proximity score capped at maximum.
  - Actions: Ensure volunteers update location; filter out missing coordinates.
  - Reference: [Proximity scoring:65-77](file://backend/services/priority_engine.py#L65-L77)
- Clustering not available:
  - Symptoms: sklearn import fails or insufficient data.
  - Actions: Install scikit-learn; fallback logic treats each SOS as a point.
  - Reference: [Clustering fallback:59-69](file://backend/services/clustering.py#L59-L69)
- Database initialization:
  - Ensure migrations add route and navigation fields safely.
  - Reference: [Safe column additions:47-56](file://backend/database.py#L47-L56)

**Section sources**
- [services/routing_service.py:91-93](file://backend/services/routing_service.py#L91-L93)
- [services/priority_engine.py:65-77](file://backend/services/priority_engine.py#L65-L77)
- [services/clustering.py:59-69](file://backend/services/clustering.py#L59-L69)
- [database.py:47-56](file://backend/database.py#L47-L56)

## Conclusion
ResQnet models geospatial data using standard Float fields for WGS84 latitude/longitude and implements spatial operations in Python (Haversine distance, DBSCAN clustering) and via OSRM routing. While effective for moderate-scale deployments, production systems should consider PostGIS integration with spatial indexes and caching strategies to optimize proximity searches, clustering, and routing performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Coordinate System and Precision
- Coordinate system: WGS84 latitude/longitude (decimal degrees).
- Precision: Float fields; client-side GPS accuracy varies (typical consumer devices ±5–10 meters).
- Validation: Minimal; consider bounds checks (latitude [-90, 90], longitude [-180, 180]) and rounding to a fixed number of decimal places for storage consistency.

**Section sources**
- [models/sos.py:12-13](file://backend/models/sos.py#L12-L13)
- [models/volunteer.py:13-14](file://backend/models/volunteer.py#L13-L14)
- [frontend/victim-lite/index.html:74-86](file://frontend/victim-lite/index.html#L74-L86)
- [frontend/victim-app/app.js:227-244](file://frontend/victim-app/app.js#L227-L244)

### Database Schema Highlights
- SOSSignal: latitude, longitude, route_polyline, eta_seconds, distance_meters.
- Volunteer: latitude, longitude, heading, speed.
- RescueMission: route_polyline, eta_seconds, distance_meters.

**Section sources**
- [models/sos.py:12-22](file://backend/models/sos.py#L12-L22)
- [models/volunteer.py:13-22](file://backend/models/volunteer.py#L13-L22)
- [models/rescue.py:20-22](file://backend/models/rescue.py#L20-L22)

### Demo Data and Seed Script
- Demo data simulates a disaster scenario in Chennai, India, with randomized coordinates around a central point.
- Volunteers and SOS signals are seeded with realistic attributes and priorities.

**Section sources**
- [seed.py:17-129](file://backend/seed.py#L17-L129)