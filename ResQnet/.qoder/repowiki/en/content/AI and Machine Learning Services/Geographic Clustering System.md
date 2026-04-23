# Geographic Clustering System

<cite>
**Referenced Files in This Document**
- [clustering.py](file://backend/services/clustering.py)
- [analytics.py](file://backend/routers/analytics.py)
- [sos.py](file://backend/models/sos.py)
- [main.py](file://backend/main.py)
- [config.py](file://backend/config.py)
- [database.py](file://backend/database.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [seed.py](file://backend/seed.py)
- [app.js (Dashboard)](file://frontend/dashboard/app.js)
- [app.js (Volunteer Dashboard)](file://frontend/volunteer-dashboard/app.js)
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
10. [Appendices](#appendices)

## Introduction
This document describes the Geographic Clustering System that powers emergency hotspot detection and risk zone prediction for the ResQNet platform. The system uses DBSCAN-based spatial clustering on SOS signals to identify dense activity areas and generates risk zones from historical SOS density. It integrates with mapping frontends via heatmap overlays and supports real-time updates through WebSockets. The document explains parameter configuration for eps (cluster radius) and min_samples (minimum points per cluster), grid-based preprocessing for large datasets, dynamic risk scoring thresholds, and export formats suitable for heatmap generation. It also covers performance optimization strategies for real-time clustering across multiple concurrent incidents, parameter tuning approaches, and scalability across neighborhood to city-wide scales.

## Project Structure
The Geographic Clustering System spans backend services, API routers, models, and frontend mapping integrations:
- Backend services implement DBSCAN clustering and risk zone prediction.
- API routers expose endpoints for heatmap and risk zones.
- Models define SOS signal schema and conversion to dictionaries.
- Frontend dashboards consume clustering endpoints and render heatmaps.
- Supporting services integrate routing and WebSocket broadcasting.

```mermaid
graph TB
subgraph "Backend"
A["main.py"]
B["routers/analytics.py"]
C["services/clustering.py"]
D["models/sos.py"]
E["services/routing_service.py"]
F["routers/websocket_router.py"]
G["database.py"]
H["config.py"]
end
subgraph "Frontend"
I["dashboard/app.js"]
J["volunteer-dashboard/app.js"]
end
A --> B
B --> C
B --> D
C --> I
C --> J
E --> B
F --> I
F --> J
G --> D
H --> A
```

**Diagram sources**
- [main.py:76-98](file://backend/main.py#L76-L98)
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [sos.py:43-70](file://backend/models/sos.py#L43-L70)
- [routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)
- [database.py:33-44](file://backend/database.py#L33-L44)
- [config.py:6-23](file://backend/config.py#L6-L23)
- [app.js (Dashboard):159-187](file://frontend/dashboard/app.js#L159-L187)
- [app.js (Volunteer Dashboard):199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)

**Section sources**
- [main.py:76-98](file://backend/main.py#L76-L98)
- [README.md:30-45](file://README.md#L30-L45)

## Core Components
- DBSCAN-based clustering service: Computes pairwise haversine distances, applies DBSCAN with a spherical metric, and aggregates clusters with center coordinates, counts, and severity statistics. It also generates heatmap points weighted by severity.
- Risk zone prediction: Aggregates SOS density on a geographic grid and computes risk scores combining density and average severity to produce bounding boxes with risk levels.
- Analytics router: Exposes endpoints to return clustered SOS data and risk zones for mapping overlays.
- SOS model: Converts database records to dictionary format for clustering and risk zone computation.
- Frontend integration: Fetches clustering results and renders Leaflet heat layers.

Key outputs and formats:
- Clusters: Center coordinates, member counts, average/max severity, and member IDs.
- Noise: Individual SOS signals not belonging to any cluster.
- Heatmap: Points with latitude, longitude, and intensity for Leaflet heat layers.
- Risk zones: Bounding boxes with risk levels and aggregated statistics.

**Section sources**
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [sos.py:43-70](file://backend/models/sos.py#L43-L70)
- [app.js (Dashboard):159-169](file://frontend/dashboard/app.js#L159-L169)
- [app.js (Volunteer Dashboard):199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)

## Architecture Overview
The Geographic Clustering System follows a layered architecture:
- API Layer: FastAPI endpoints for heatmap and risk zones.
- Service Layer: Clustering and risk zone computation.
- Data Access Layer: SQLAlchemy models and async sessions.
- Presentation Layer: Frontend dashboards consuming clustering endpoints and WebSocket updates.

```mermaid
sequenceDiagram
participant FE as "Frontend Dashboard"
participant API as "Analytics Router"
participant SVC as "Clustering Service"
participant DB as "Database"
FE->>API : GET /api/analytics/heatmap
API->>DB : Query active/claimed SOS signals
DB-->>API : SOS records
API->>SVC : cluster_sos_signals(sos_list)
SVC-->>API : {clusters, noise, heatmap}
API-->>FE : JSON payload for heatmap
FE->>API : GET /api/analytics/risk-zones
API->>DB : Query all SOS signals
DB-->>API : SOS records
API->>SVC : get_risk_zones(sos_list)
SVC-->>API : [{risk_level, bounds, stats}]
API-->>FE : JSON zones
```

**Diagram sources**
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)
- [sos.py:43-70](file://backend/models/sos.py#L43-L70)

## Detailed Component Analysis

### DBSCAN-Based Spatial Clustering
The clustering service transforms geographic coordinates into radians, converts the eps parameter from kilometers to radians, and applies DBSCAN with a spherical metric. It aggregates clusters with center coordinates, counts, and severity statistics, and produces a heatmap payload for visualization.

```mermaid
flowchart TD
Start(["Input SOS list"]) --> CheckEmpty{"Empty list?"}
CheckEmpty --> |Yes| ReturnEmpty["Return empty clusters/noise/heatmap"]
CheckEmpty --> |No| ExtractCoords["Extract (lat, lon) tuples"]
ExtractCoords --> SklearnCheck{"sklearn available<br/>and n>=2?"}
SklearnCheck --> |No| Fallback["Fallback: treat each SOS as a point<br/>Build heatmap with severity weights"]
SklearnCheck --> |Yes| ConvertRad["Convert coords to radians"]
ConvertRad --> EpsRad["Convert eps from km to radians"]
EpsRad --> FitDBSCAN["Fit DBSCAN with haversine metric"]
FitDBSCAN --> Labels["Extract labels and unique set"]
Labels --> Group["Group members by label"]
Group --> Noise{"Label == -1?"}
Noise --> |Yes| AppendNoise["Append to noise list"]
Noise --> |No| Aggregate["Aggregate center, count, severity stats"]
Aggregate --> NextLabel["Next label"]
AppendNoise --> NextLabel
NextLabel --> DoneLabels{"Done iterating labels?"}
DoneLabels --> |No| Group
DoneLabels --> |Yes| BuildHeatmap["Build heatmap points weighted by severity"]
BuildHeatmap --> Return["Return {clusters, noise, heatmap}"]
```

**Diagram sources**
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

Implementation highlights:
- Distance metric: Haversine applied via scikit-learn’s DBSCAN with metric="haversine".
- Parameter conversion: eps_km scaled to radians using Earth’s mean radius.
- Output: clusters with center coordinates and severity stats; noise points; heatmap points with intensity derived from severity.

Parameter configuration:
- eps_km: Neighborhood radius in kilometers; controls cluster merging sensitivity.
- min_samples: Minimum number of points to form a cluster; affects noise classification.

Grid-based risk zone prediction:
- Aggregates SOS signals into a geographic grid using a configurable grid_size.
- Computes density and average severity per cell; derives a risk score as density × average severity.
- Assigns risk levels based on thresholds and returns bounding boxes for overlay rendering.

Risk zone scoring thresholds:
- Critical: risk_score ≥ 15
- High: risk_score ≥ 8
- Medium: otherwise (risk_score < 8)
- Only cells with density ≥ 2 are considered for risk zones.

Export formats for heatmap generation:
- Frontends expect arrays of [lat, lon, intensity] for Leaflet heat layers.
- Intensity values are normalized severity scores.

Real-time clustering updates:
- Frontends poll clustering endpoints periodically (e.g., every 30 seconds).
- WebSocket broadcasts keep dashboards synchronized with live SOS events.

**Section sources**
- [clustering.py:18-32](file://backend/services/clustering.py#L18-L32)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [app.js (Dashboard):159-169](file://frontend/dashboard/app.js#L159-L169)
- [app.js (Volunteer Dashboard):199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)

### Risk Zone Prediction Model
Risk zones are computed by aggregating SOS signals on a geographic grid and scoring each cell by density and average severity. The resulting bounding boxes can be overlaid on maps to visualize high-risk areas.

```mermaid
flowchart TD
Start(["Input SOS list"]) --> Empty{"Empty?"}
Empty --> |Yes| ReturnEmpty["Return empty zones"]
Empty --> |No| InitGrid["Initialize grid dict"]
InitGrid --> Iterate["For each SOS:<br/>compute cell key<br/>append severity"]
Iterate --> Cells["Cells with severity lists"]
Cells --> Score["For each cell:<br/>density=len(severities)<br/>avg_severity=sum/severity<br/>risk_score=density*avg_severity"]
Score --> Level{"density >= 2?"}
Level --> |No| Skip["Skip cell"]
Level --> |Yes| RiskLevel["Assign risk level by thresholds"]
RiskLevel --> Bounds["Compute bounding box from cell center and grid_size"]
Bounds --> Collect["Collect zone with stats"]
Collect --> Sort["Sort zones by risk_score desc"]
Sort --> Return["Return zones"]
```

**Diagram sources**
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

Thresholds and risk levels:
- Critical: risk_score ≥ 15
- High: risk_score ≥ 8
- Medium: otherwise
- Only cells with density ≥ 2 are included.

**Section sources**
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

### API Workflows and Integration Points
- Heatmap endpoint: Returns clustered SOS data and raw heatmap points for Leaflet overlays.
- Risk zones endpoint: Returns bounding boxes with risk levels for polygon overlays.
- Frontend integration: Dashboards fetch these endpoints and render overlays; WebSocket events keep the UI updated.

```mermaid
sequenceDiagram
participant FE as "Frontend"
participant API as "Analytics Router"
participant CL as "Clustering Service"
participant DB as "Database"
FE->>API : GET /api/analytics/heatmap
API->>DB : SELECT sos where status in ('active','claimed')
DB-->>API : SOS list
API->>CL : cluster_sos_signals(sos_list)
CL-->>API : {clusters, noise, heatmap}
API-->>FE : JSON payload
FE->>API : GET /api/analytics/risk-zones
API->>DB : SELECT sos
DB-->>API : SOS list
API->>CL : get_risk_zones(sos_list)
CL-->>API : zones
API-->>FE : {zones}
```

**Diagram sources**
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

**Section sources**
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [app.js (Dashboard):159-187](file://frontend/dashboard/app.js#L159-L187)
- [app.js (Volunteer Dashboard):199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)

### Real-Time Updates and WebSocket Integration
- WebSocket hub broadcasts live SOS events, rescue updates, and dashboard connection counts.
- Frontends subscribe to updates and refresh overlays accordingly.
- Periodic polling of clustering endpoints ensures heatmap freshness.

```mermaid
sequenceDiagram
participant WS as "WebSocket Hub"
participant FE as "Frontend"
participant API as "Analytics Router"
WS-->>FE : {type : new_sos/sos_claimed/...}
FE->>API : GET /api/analytics/heatmap (poll)
API-->>FE : Updated heatmap payload
FE->>API : GET /api/analytics/risk-zones (poll)
API-->>FE : Updated risk zones
```

**Diagram sources**
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)
- [app.js (Dashboard):189-202](file://frontend/dashboard/app.js#L189-L202)
- [app.js (Volunteer Dashboard):199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)

**Section sources**
- [websocket_router.py:90-135](file://backend/routers/websocket_router.py#L90-L135)
- [app.js (Dashboard):189-202](file://frontend/dashboard/app.js#L189-L202)

## Dependency Analysis
- Clustering service depends on scikit-learn DBSCAN and NumPy for numerical operations.
- Analytics router depends on SOS model conversion and clustering service.
- Frontend dashboards depend on clustering endpoints and WebSocket events.
- Routing service integrates with external OSRM for turn-by-turn directions and ETAs.

```mermaid
graph LR
FE["Frontend Dashboards"] --> API["Analytics Router"]
API --> CL["Clustering Service"]
API --> DB["Database"]
CL --> NP["NumPy"]
CL --> SK["scikit-learn DBSCAN"]
API --> RS["Routing Service"]
WS["WebSocket Hub"] --> FE
```

**Diagram sources**
- [clustering.py:10-15](file://backend/services/clustering.py#L10-L15)
- [analytics.py:14](file://backend/routers/analytics.py#L14)
- [routing_service.py:12](file://backend/services/routing_service.py#L12)
- [websocket_router.py:87](file://backend/routers/websocket_router.py#L87)

**Section sources**
- [clustering.py:10-15](file://backend/services/clustering.py#L10-L15)
- [analytics.py:14](file://backend/routers/analytics.py#L14)
- [routing_service.py:12](file://backend/services/routing_service.py#L12)
- [websocket_router.py:87](file://backend/routers/websocket_router.py#L87)

## Performance Considerations
- DBSCAN with haversine metric and ball_tree algorithm is efficient for moderate-scale SOS datasets. For very large datasets, consider:
  - Pre-filtering by time windows to reduce input size.
  - Increasing min_samples to reduce small, noisy clusters.
  - Tuning eps_km to balance cluster granularity and performance.
- Grid-based risk zones scale linearly with the number of SOS signals; adjust grid_size to trade off resolution vs. computation cost.
- Frontend polling intervals (e.g., 30 seconds) should be tuned to network conditions and UI responsiveness.
- WebSocket broadcasting avoids redundant backend computations by pushing updates to clients.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing scikit-learn: The clustering service falls back to treating each SOS as a separate point and returns a heatmap payload. Ensure dependencies are installed for full clustering functionality.
- Empty SOS lists: Both clustering and risk zone functions return empty results gracefully.
- Incorrect parameter units: eps_km must be converted to radians internally; verify that the value aligns with expected spatial scale.
- Frontend heatmap not updating: Confirm periodic polling of the heatmap endpoint and that the frontend expects [lat, lon, intensity] arrays.

**Section sources**
- [clustering.py:59-69](file://backend/services/clustering.py#L59-L69)
- [clustering.py:54-55](file://backend/services/clustering.py#L54-L55)
- [clustering.py:74](file://backend/services/clustering.py#L74)
- [app.js (Dashboard):159-169](file://frontend/dashboard/app.js#L159-L169)

## Conclusion
The Geographic Clustering System provides robust, scalable spatial analysis for emergency response operations. DBSCAN clustering identifies hotspots using haversine distances and severity-weighted heatmaps, while grid-based risk zones offer actionable insights for resource allocation. The system integrates seamlessly with mapping frontends and real-time WebSocket updates, enabling responsive decision-making across neighborhood to city-wide scales. Proper parameter tuning and performance optimizations ensure reliable operation under active emergency conditions.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Implementation Examples and Usage Patterns
- Coordinate processing: Extract (latitude, longitude) tuples from SOS records and pass to clustering functions.
- Cluster formation: Call clustering service with eps_km and min_samples to obtain clusters, noise, and heatmap.
- Risk zone visualization: Request risk zones endpoint and render bounding boxes with risk levels on the map.
- Export formats: Use [lat, lon, intensity] arrays for Leaflet heat layers; risk zones use bounding box coordinates and risk levels.

**Section sources**
- [clustering.py:35-121](file://backend/services/clustering.py#L35-L121)
- [clustering.py:124-163](file://backend/services/clustering.py#L124-L163)
- [analytics.py:19-38](file://backend/routers/analytics.py#L19-L38)
- [app.js (Dashboard):159-169](file://frontend/dashboard/app.js#L159-L169)
- [app.js (Volunteer Dashboard):199-210](file://frontend/volunteer-dashboard/app.js#L199-L210)

### Parameter Configuration Guidelines
- eps_km: Adjust based on target spatial scale. Smaller values increase granularity; larger values merge nearby signals into broader clusters.
- min_samples: Increase to reduce noise and small clusters; decrease to capture more localized activity.
- grid_size: Control risk zone resolution. Smaller grid_size increases detail; larger grid_size smooths variability.
- Polling interval: Balance UI responsiveness and server load (e.g., 30 seconds).

**Section sources**
- [clustering.py:37-38](file://backend/services/clustering.py#L37-L38)
- [clustering.py:124](file://backend/services/clustering.py#L124)

### Validation and Tuning Strategies
- Ground truth validation: Compare clusters against known incident hotspots and adjust eps_km and min_samples accordingly.
- Cross-validation: Split SOS data temporally and evaluate cluster stability across time windows.
- Sensitivity analysis: Sweep eps_km and min_samples to observe impact on cluster count, noise ratio, and heatmap density.
- Risk zone thresholds: Calibrate risk_score thresholds using historical incident outcomes and response times.

[No sources needed since this section provides general guidance]

### Scalability Across Geographic Scales
- Neighborhood-level: Use smaller eps_km and min_samples to detect fine-grained hotspots.
- City-wide: Increase eps_km and grid_size to aggregate activity across larger regions.
- Real-time clustering: Combine periodic endpoint polling with WebSocket updates for timely visualizations.

**Section sources**
- [README.md:61-68](file://README.md#L61-L68)
- [app.js (Dashboard):250-254](file://frontend/dashboard/app.js#L250-L254)
- [app.js (Volunteer Dashboard):287-293](file://frontend/volunteer-dashboard/app.js#L287-L293)