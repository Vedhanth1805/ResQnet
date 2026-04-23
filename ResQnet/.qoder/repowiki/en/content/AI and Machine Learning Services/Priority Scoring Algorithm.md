# Priority Scoring Algorithm

<cite>
**Referenced Files in This Document**
- [priority_engine.py](file://backend/services/priority_engine.py)
- [sos.py](file://backend/models/sos.py)
- [sos.py (router)](file://backend/routers/sos.py)
- [severity_ai.py](file://backend/services/severity_ai.py)
- [analytics.py](file://backend/routers/analytics.py)
- [clustering.py](file://backend/services/clustering.py)
- [routing_service.py](file://backend/services/routing_service.py)
- [volunteer.py](file://backend/models/volunteer.py)
- [websocket_router.py](file://backend/routers/websocket_router.py)
- [config.py](file://backend/config.py)
- [app.js (dashboard)](file://frontend/dashboard/app.js)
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
This document explains the Priority Scoring Algorithm that computes a unified emergency response priority score ranging from 0 to 100 for SOS signals. The algorithm combines four factors:
- Severity score (0–40): derived from natural language severity classification
- Time decay (0–25): exponential/logarithmic aging penalty favoring recent incidents
- Proximity (0–25): distance to the nearest available volunteer
- Risk zone (0–10): bonus for SOS locations within known high-risk areas

The system integrates with the SOS management pipeline, broadcasting real-time updates and supporting real-time route computation for visualization and dispatch.

## Project Structure
The priority scoring lives in a dedicated service module and is invoked during SOS creation. Supporting services provide severity classification, risk zone inference, and routing. The frontend dashboard displays priority-sorted SOS signals and live updates.

```mermaid
graph TB
subgraph "SOS Management"
SOSModel["SOSSignal Model<br/>backend/models/sos.py"]
SOSRouter["SOS Router<br/>backend/routers/sos.py"]
end
subgraph "Scoring Engine"
PriorityEngine["Priority Engine<br/>backend/services/priority_engine.py"]
SeverityAI["Severity AI<br/>backend/services/severity_ai.py"]
end
subgraph "Risk & Proximity"
AnalyticsRouter["Analytics Router<br/>backend/routers/analytics.py"]
Clustering["Clustering Service<br/>backend/services/clustering.py"]
Routing["Routing Service<br/>backend/services/routing_service.py"]
VolunteerModel["Volunteer Model<br/>backend/models/volunteer.py"]
end
subgraph "Real-Time & Frontend"
WS["WebSocket Router<br/>backend/routers/websocket_router.py"]
Dashboard["Dashboard Frontend<br/>frontend/dashboard/app.js"]
end
Config["Config<br/>backend/config.py"]
SOSRouter --> SeverityAI
SOSRouter --> PriorityEngine
SOSRouter --> WS
PriorityEngine --> VolunteerModel
PriorityEngine --> Clustering
AnalyticsRouter --> Clustering
SOSModel --> PriorityEngine
Config --> Routing
Dashboard --> WS
```

**Diagram sources**
- [priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [sos.py (router):1-407](file://backend/routers/sos.py#L1-L407)
- [severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [analytics.py:1-170](file://backend/routers/analytics.py#L1-L170)
- [clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [config.py:1-38](file://backend/config.py#L1-L38)
- [app.js (dashboard):1-255](file://frontend/dashboard/app.js#L1-L255)

**Section sources**
- [priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [sos.py (router):1-407](file://backend/routers/sos.py#L1-L407)
- [severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [analytics.py:1-170](file://backend/routers/analytics.py#L1-L170)
- [clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [config.py:1-38](file://backend/config.py#L1-L38)
- [app.js (dashboard):1-255](file://frontend/dashboard/app.js#L1-L255)

## Core Components
- Priority Engine: Computes the composite score from severity, time decay, proximity, and risk zone. It also provides a human-readable urgency label.
- Severity AI: Converts textual SOS messages into a structured severity score and label.
- Risk Zone Detection: Uses historical SOS density to infer risk zones and returns bounding boxes for overlays.
- Proximity Calculation: Determines the nearest available volunteer and converts geographic distance to a proximity score.
- SOS Router: Orchestrates severity classification, priority scoring, persistence, real-time broadcast, and optional SMS confirmation.
- Analytics Router: Exposes endpoints for priority-sorted SOS lists, risk zones, and heatmap clustering.
- Routing Service: Provides route geometry and ETA for visualization and tracking.
- Models and WebSockets: Persist SOS records, broadcast updates, and support real-time dashboards.

Key implementation references:
- Priority Engine main calculation and scoring labels: [calculate:99-128](file://backend/services/priority_engine.py#L99-L128)
- Severity classification: [classify:102-149](file://backend/services/severity_ai.py#L102-L149)
- Risk zone inference: [get_risk_zones:124-164](file://backend/services/clustering.py#L124-L164)
- Proximity scoring: [_proximity_score:56-82](file://backend/services/priority_engine.py#L56-L82)
- SOS creation and scoring: [submit_sos:92-146](file://backend/routers/sos.py#L92-L146)
- Priority-sorted list: [get_priority_sorted:41-52](file://backend/routers/analytics.py#L41-L52)

**Section sources**
- [priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [clustering.py:124-164](file://backend/services/clustering.py#L124-L164)
- [sos.py (router):92-146](file://backend/routers/sos.py#L92-L146)
- [analytics.py:41-52](file://backend/routers/analytics.py#L41-L52)

## Architecture Overview
The SOS lifecycle integrates severity classification, priority scoring, persistence, and real-time distribution.

```mermaid
sequenceDiagram
participant Client as "Victim App"
participant Router as "SOS Router"
participant Severity as "Severity AI"
participant Engine as "Priority Engine"
participant DB as "SOSSignal Model"
participant WS as "WebSocket Router"
participant Dash as "Dashboard Frontend"
Client->>Router : POST /api/sos/ (SOSCreate)
Router->>Severity : classify(message)
Severity-->>Router : SeverityResult (score, label)
Router->>DB : create SOSSignal (persist)
Router->>Engine : calculate(lat, lon, severity, created_at, volunteers)
Engine-->>Router : priority_score
Router->>DB : update priority_score
Router->>WS : broadcast {type : "new_sos", data : sos}
WS-->>Dash : real-time updates
Dash-->>Dash : sort by priority_score desc
```

**Diagram sources**
- [sos.py (router):92-146](file://backend/routers/sos.py#L92-L146)
- [severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [app.js (dashboard):189-202](file://frontend/dashboard/app.js#L189-L202)

## Detailed Component Analysis

### Priority Engine: Mathematical System
The composite score is a weighted sum normalized to 0–100:
- Severity: 0–40 points
- Time Decay: 0–25 points
- Proximity: 0–25 points
- Risk Zone: 0–10 points

Final score capped at 100.

```mermaid
flowchart TD
Start(["Start: Inputs"]) --> S["Severity Score<br/>0–40"]
Start --> T["Time Decay Score<br/>0–25"]
Start --> P["Proximity Score<br/>0–25"]
Start --> RZ["Risk Zone Bonus<br/>0–10"]
S --> Sum["Sum = S + T + P + RZ"]
Sum --> Clamp["Clamp to ≤ 100"]
Clamp --> Label["Urgency Label"]
Label --> End(["End: priority_score, label"])
```

**Diagram sources**
- [priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)

**Section sources**
- [priority_engine.py:4-9](file://backend/services/priority_engine.py#L4-L9)
- [priority_engine.py:34-54](file://backend/services/priority_engine.py#L34-L54)
- [priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)
- [priority_engine.py:84-93](file://backend/services/priority_engine.py#L84-L93)
- [priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)

### Severity Classification
Severity AI maps textual SOS messages to a structured score and label. The score is later scaled into the 0–40 range for the priority engine.

Key references:
- [classify:102-149](file://backend/services/severity_ai.py#L102-L149)
- [SeverityResult:13-20](file://backend/services/severity_ai.py#L13-L20)

**Section sources**
- [severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)

### Time Decay Mechanism
Older SOS signals receive higher urgency using a logarithmic scaling that caps at 25 points after two hours. The implementation handles timezone-aware timestamps and rounds scores to two decimals.

References:
- [_time_decay_score:39-54](file://backend/services/priority_engine.py#L39-L54)

**Section sources**
- [priority_engine.py:39-54](file://backend/services/priority_engine.py#L39-L54)

### Proximity Calculation
The proximity score measures the distance to the nearest available volunteer. If no volunteers are present, the worst-case score is applied. Distance is computed using the haversine formula and scaled to 0–25 points.

References:
- [haversine:20-27](file://backend/services/priority_engine.py#L20-L27)
- [_proximity_score:56-82](file://backend/services/priority_engine.py#L56-L82)
- [Volunteer model:1-45](file://backend/models/volunteer.py#L1-L45)

**Section sources**
- [priority_engine.py:20-27](file://backend/services/priority_engine.py#L20-L27)
- [priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)

### Risk Zone Scoring
Risk zones are inferred from historical SOS density using a grid aggregation. Each grid cell yields a risk score and level. The priority engine checks whether an SOS falls within any risk zone and applies a bonus.

References:
- [get_risk_zones:124-164](file://backend/services/clustering.py#L124-L164)
- [_risk_zone_score:84-93](file://backend/services/priority_engine.py#L84-L93)

**Section sources**
- [clustering.py:124-164](file://backend/services/clustering.py#L124-L164)
- [priority_engine.py:84-93](file://backend/services/priority_engine.py#L84-L93)

### Weight Balancing and Urgency Labels
The weights are fixed by design:
- Severity: up to 40 points
- Time Decay: up to 25 points
- Proximity: up to 25 points
- Risk Zone: up to 10 points

Urgency labels are derived from the final score:
- Critical: ≥ 70
- High: ≥ 45
- Medium: ≥ 25
- Low: < 25

References:
- [get_urgency_label:120-128](file://backend/services/priority_engine.py#L120-L128)

**Section sources**
- [priority_engine.py:120-128](file://backend/services/priority_engine.py#L120-L128)

### Integration with SOS Management
During SOS creation, the system:
1. Classifies severity
2. Creates the SOS record
3. Computes priority score using current volunteers
4. Persists the score
5. Broadcasts updates to dashboards
6. Optionally sends SMS confirmation

References:
- [submit_sos:92-146](file://backend/routers/sos.py#L92-L146)

**Section sources**
- [sos.py (router):92-146](file://backend/routers/sos.py#L92-L146)

### Real-Time Visualization and Dispatch
- Priority-sorted SOS list: [get_priority_sorted:41-52](file://backend/routers/analytics.py#L41-L52)
- Risk zones overlay: [get_risk_zones:31-39](file://backend/routers/analytics.py#L31-L39)
- Live updates via WebSocket: [broadcast:34-44](file://backend/routers/websocket_router.py#L34-L44)
- Frontend sorting and rendering: [refreshFeed:119-124](file://frontend/dashboard/app.js#L119-L124)

**Section sources**
- [analytics.py:41-52](file://backend/routers/analytics.py#L41-L52)
- [analytics.py:31-39](file://backend/routers/analytics.py#L31-L39)
- [websocket_router.py:34-44](file://backend/routers/websocket_router.py#L34-L44)
- [app.js (dashboard):119-124](file://frontend/dashboard/app.js#L119-L124)

## Dependency Analysis
The priority engine depends on:
- Volunteer availability and location
- Historical SOS density for risk zones
- Severity classification results
- Real-time routing for visualization

```mermaid
graph LR
Volunteers["Volunteer Model<br/>backend/models/volunteer.py"] --> Proximity["_proximity_score"]
Clusters["Clustering Service<br/>backend/services/clustering.py"] --> RiskZone["_risk_zone_score"]
SeverityAI["Severity AI<br/>backend/services/severity_ai.py"] --> SeverityScore["_severity_score"]
PriorityEngine["Priority Engine<br/>backend/services/priority_engine.py"] --> Composite["calculate()"]
SOSRouter["SOS Router<br/>backend/routers/sos.py"] --> Composite
SOSModel["SOSSignal Model<br/>backend/models/sos.py"] --> Composite
```

**Diagram sources**
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [clustering.py:124-164](file://backend/services/clustering.py#L124-L164)
- [severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [priority_engine.py:34-93](file://backend/services/priority_engine.py#L34-L93)
- [sos.py (router):92-146](file://backend/routers/sos.py#L92-L146)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)

**Section sources**
- [priority_engine.py:34-93](file://backend/services/priority_engine.py#L34-L93)
- [volunteer.py:1-45](file://backend/models/volunteer.py#L1-L45)
- [clustering.py:124-164](file://backend/services/clustering.py#L124-L164)
- [severity_ai.py:102-149](file://backend/services/severity_ai.py#L102-L149)
- [sos.py (router):92-146](file://backend/routers/sos.py#L92-L146)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)

## Performance Considerations
- Minimize repeated proximity computations by caching volunteer positions and recalculating only when necessary.
- Use spatial indexing or bounding box filtering to reduce volunteer scans when computing proximity.
- Cap risk zone queries to recent or active SOS data to reduce clustering overhead.
- Batch WebSocket broadcasts for high-frequency updates to avoid network saturation.
- Offload heavy clustering to background tasks or scheduled jobs rather than request handlers.
- Cache severity classifications for identical messages to reduce NLP overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No volunteers available: Proximity score defaults to maximum; verify volunteer registration and availability flags.
- Incorrect time decay: Ensure created_at timestamps are timezone-aware; the engine normalizes them automatically.
- Risk zone not detected: Confirm risk zones endpoint returns data and SOS coordinates fall within bounding boxes.
- Outliers in proximity: Filter out stale or invalid volunteer GPS data; enforce bounds on latitude/longitude.
- Real-time updates missing: Verify WebSocket connections and broadcast logic; confirm frontend subscribes to the correct channel.

**Section sources**
- [priority_engine.py:39-54](file://backend/services/priority_engine.py#L39-L54)
- [priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)
- [clustering.py:124-164](file://backend/services/clustering.py#L124-L164)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)

## Conclusion
The Priority Scoring Algorithm provides a robust, interpretable, and scalable foundation for emergency response prioritization. By combining severity, recency, proximity, and risk context, it supports efficient dispatch decisions and real-time visualization. The modular design allows incremental improvements, such as replacing severity classification with advanced NLP models or refining risk zone detection with machine learning.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Step-by-Step Priority Calculation Example
- Input: severity (1–5), created_at (UTC), SOS coordinates, volunteers (active, not on mission, with GPS), risk zones (optional)
- Steps:
  1. Convert severity to 0–40 range.
  2. Compute time decay using logarithmic scaling capped at 25.
  3. Find nearest available volunteer and compute haversine distance; scale to 0–25.
  4. Check if SOS lies within any risk zone; apply bonus if applicable.
  5. Sum components and clamp to 100; derive urgency label.
- References:
  - [calculate:99-128](file://backend/services/priority_engine.py#L99-L128)
  - [_severity_score:34-36](file://backend/services/priority_engine.py#L34-L36)
  - [_time_decay_score:39-54](file://backend/services/priority_engine.py#L39-L54)
  - [_proximity_score:56-82](file://backend/services/priority_engine.py#L56-L82)
  - [_risk_zone_score:84-93](file://backend/services/priority_engine.py#L84-L93)

**Section sources**
- [priority_engine.py:99-128](file://backend/services/priority_engine.py#L99-L128)
- [priority_engine.py:34-54](file://backend/services/priority_engine.py#L34-L54)
- [priority_engine.py:56-82](file://backend/services/priority_engine.py#L56-L82)
- [priority_engine.py:84-93](file://backend/services/priority_engine.py#L84-L93)

### Parameter Tuning Guidelines
- Severity weight: Adjust contribution to overall score; ensure it dominates life-threatening scenarios.
- Time decay cap: Increase to emphasize very recent incidents; decrease to balance older but critical cases.
- Proximity cap: Tune to reflect acceptable response time targets; consider regional traffic conditions.
- Risk zone bonus: Calibrate based on historical fatality/incapacitation rates in high-density areas.
- Urgency thresholds: Align labels with operational response tiers (e.g., immediate vs. follow-up).

[No sources needed since this section provides general guidance]

### Integration Patterns with SOS Management
- Invoke priority scoring immediately after SOS creation and before persistence.
- Persist priority_score alongside SOS metadata for reporting and analytics.
- Broadcast priority-sorted SOS lists to dashboards for real-time dispatch.
- Use risk zones and heatmap clustering to inform resource allocation and coverage analysis.
- Reference:
  - [submit_sos:92-146](file://backend/routers/sos.py#L92-L146)
  - [get_priority_sorted:41-52](file://backend/routers/analytics.py#L41-L52)
  - [get_risk_zones:31-39](file://backend/routers/analytics.py#L31-L39)

**Section sources**
- [sos.py (router):92-146](file://backend/routers/sos.py#L92-L146)
- [analytics.py:41-52](file://backend/routers/analytics.py#L41-L52)
- [analytics.py:31-39](file://backend/routers/analytics.py#L31-L39)

### Real-Time Calculation Strategies
- Precompute proximity for active volunteers periodically; cache nearest volunteer per grid cell.
- Use asynchronous clustering for risk zones; expose cached results via analytics endpoints.
- Stream updates via WebSocket; batch frequent updates to reduce bandwidth.
- Reference:
  - [routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
  - [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
  - [app.js (dashboard):189-202](file://frontend/dashboard/app.js#L189-202)

**Section sources**
- [routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [websocket_router.py:1-165](file://backend/routers/websocket_router.py#L1-L165)
- [app.js (dashboard):189-202](file://frontend/dashboard/app.js#L189-L202)

### Scoring Visualization System
- Dashboard sorts SOS by priority_score descending and renders severity badges and urgency labels.
- WebSocket updates keep the list current without polling.
- Reference:
  - [refreshFeed:119-124](file://frontend/dashboard/app.js#L119-L124)
  - [broadcast:34-44](file://backend/routers/websocket_router.py#L34-L44)

**Section sources**
- [app.js (dashboard):119-124](file://frontend/dashboard/app.js#L119-L124)
- [websocket_router.py:34-44](file://backend/routers/websocket_router.py#L34-L44)

### Edge Cases and Adaptability
- Edge cases:
  - Naive timestamps: Normalized to UTC internally.
  - No volunteers: Proximity capped at maximum.
  - Empty risk zones: No bonus applied.
  - Geographic outliers: Validate coordinate ranges before scoring.
- Regional adaptability:
  - Adjust risk zone thresholds and bonuses per region.
  - Support multiple languages in severity classification.
  - Configure routing profiles and OSRM endpoints per region.
- References:
  - [config.py:1-38](file://backend/config.py#L1-L38)
  - [clustering.py:124-164](file://backend/services/clustering.py#L124-164)
  - [severity_ai.py:25-87](file://backend/services/severity_ai.py#L25-L87)

**Section sources**
- [config.py:1-38](file://backend/config.py#L1-L38)
- [clustering.py:124-164](file://backend/services/clustering.py#L124-L164)
- [severity_ai.py:25-87](file://backend/services/severity_ai.py#L25-L87)