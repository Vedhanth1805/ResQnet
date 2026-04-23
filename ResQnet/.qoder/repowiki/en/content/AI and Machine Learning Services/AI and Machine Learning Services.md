# AI and Machine Learning Services

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [backend/config.py](file://backend/config.py)
- [backend/main.py](file://backend/main.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/analytics.py](file://backend/routers/analytics.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/requirements.txt](file://backend/requirements.txt)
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
This document explains the AI and machine learning services that power ResQnet’s emergency response capabilities. It covers:
- Severity classification engine using multilingual keyword matching
- Priority scoring algorithm combining severity, time decay, proximity, and risk zone factors
- Geographic clustering using DBSCAN for hotspot identification
- Risk zone prediction via grid-density analysis
- SMS service integration with Twilio for fallback communication
- Routing service using OSRM for turn-by-turn navigation
It also documents configuration options, performance characteristics, accuracy considerations, and integration patterns with the main application workflow.

## Project Structure
The AI/ML services are implemented as modular Python packages under backend/services and orchestrated by FastAPI routers under backend/routers. The SOS router integrates severity classification, priority scoring, SMS, routing, and WebSocket broadcasting. Analytics router exposes clustering and risk-zone endpoints.

```mermaid
graph TB
subgraph "Backend"
MAIN["main.py"]
CFG["config.py"]
MODELS["models/sos.py"]
SOS_ROUTER["routers/sos.py"]
ANA_ROUTER["routers/analytics.py"]
SEV["services/severity_ai.py"]
PRI["services/priority_engine.py"]
CLU["services/clustering.py"]
SMS["services/sms_service.py"]
ROUTE["services/routing_service.py"]
end
MAIN --> SOS_ROUTER
MAIN --> ANA_ROUTER
SOS_ROUTER --> SEV
SOS_ROUTER --> PRI
SOS_ROUTER --> SMS
SOS_ROUTER --> ROUTE
ANA_ROUTER --> CLU
MODELS --> SOS_ROUTER
CFG --> MAIN
```

**Diagram sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:22-24](file://backend/routers/sos.py#L22-L24)
- [backend/routers/analytics.py:14-16](file://backend/routers/analytics.py#L14-L16)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

**Section sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:22-24](file://backend/routers/sos.py#L22-L24)
- [backend/routers/analytics.py:14-16](file://backend/routers/analytics.py#L14-L16)

## Core Components
- Severity Classification Engine: Multilingual keyword matching across English, Hindi, Tamil, Telugu, Kannada, Malayalam, Urdu, Marathi, French, and Arabic. Produces a severity score (1–5) and confidence.
- Priority Scoring Engine: Composite scoring combining severity, time decay, proximity to nearest available volunteer, and risk zone bonus into a 0–100 score.
- Geographic Clustering: DBSCAN-based clustering of SOS signals with fallback behavior when scikit-learn is unavailable.
- Risk Zone Prediction: Grid-density analysis to compute risk-level polygons for overlay rendering.
- SMS Service (Twilio): Inbound parsing, confirmation replies, and alerting nearby volunteers for critical SOS signals.
- Routing Service (OSRM): Turn-by-turn directions, ETA, and route polyline extraction for volunteer navigation.

**Section sources**
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)

## Architecture Overview
The SOS submission pipeline integrates AI/ML services end-to-end:
- Incoming SMS or API request triggers severity classification and creation of an SOS record.
- Priority score is computed using current volunteers and risk zones.
- The system broadcasts updates via WebSocket and optionally sends SMS confirmations.
- Analytics endpoints expose clustering and risk zones for visualization.

```mermaid
sequenceDiagram
participant Client as "Victim App / SMS"
participant SOS as "SOS Router"
participant SEV as "Severity AI"
participant DB as "Database"
participant PRI as "Priority Engine"
participant SMS as "SMS Service"
participant WS as "WebSocket Hub"
Client->>SOS : "POST /api/sos/"
SOS->>SEV : "classify(message)"
SEV-->>SOS : "SeverityResult"
SOS->>DB : "Create SOSSignal"
SOS->>PRI : "calculate(lat, lon, severity, created_at, volunteers)"
PRI-->>SOS : "priority_score"
SOS->>DB : "Update priority_score"
SOS->>WS : "Broadcast new_sos"
alt "Phone provided"
SOS->>SMS : "send_sos_confirmation(phone, lat, lon, sos_id)"
end
SOS-->>Client : "SOS payload"
```

**Diagram sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/services/sms_service.py:96-104](file://backend/services/sms_service.py#L96-L104)

## Detailed Component Analysis

### Severity Classification Engine
- Purpose: Convert multilingual SOS messages into a severity score (1–5) with confidence and detected keywords.
- Implementation highlights:
  - Keyword banks per severity tier include English, Hindi, Tamil, Telugu, Kannada, Malayalam.
  - Normalization and substring matching for keyword detection.
  - Heuristics: exclamation mark boost and uppercase emphasis increase confidence.
  - Default classification for unknown messages to medium severity for safety.
- Output: SeverityResult with score, label, confidence, and matched keywords.

```mermaid
flowchart TD
Start(["classify(message)"]) --> CheckEmpty["Empty or blank?"]
CheckEmpty --> |Yes| ReturnDefault["Return medium severity (score=3)"]
CheckEmpty --> |No| Normalize["Normalize text to lowercase"]
Normalize --> MatchCritical["Count critical keywords"]
MatchCritical --> MatchHigh["Count high keywords"]
MatchHigh --> MatchMedium["Count medium keywords"]
MatchMedium --> MatchLow["Count low keywords"]
MatchLow --> Boosts["Apply exclamation and caps boosts"]
Boosts --> Decision{"Any critical/ high/ medium?"}
Decision --> |Critical| ReturnCritical["Return critical with confidence"]
Decision --> |High| ReturnHigh["Return high with confidence"]
Decision --> |Medium| ReturnMedium["Return medium with confidence"]
Decision --> |Low| ReturnLow["Return low with fixed confidence"]
Decision --> |None| ReturnUnknown["Return medium default"]
```

**Diagram sources**
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)

**Section sources**
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)

### Priority Scoring Algorithm
- Purpose: Produce a 0–100 composite priority score for SOS signals.
- Formula breakdown:
  - Severity contribution: normalized to 0–40 points based on 1–5 severity.
  - Time decay: logarithmic aging factor with a cap at 25 points after 2 hours.
  - Proximity: scaled penalty from 0–25 points based on distance to nearest available volunteer.
  - Risk zone: bonus points (default 10) if SOS falls within a known risk polygon.
- Final score: sum of components, capped at 100.

```mermaid
flowchart TD
Start(["calculate(...)"]) --> Severity["Severity score (0–40)"]
Start --> Time["Time decay (0–25)"]
Start --> Proximity["Proximity (0–25)"]
Start --> Risk["Risk zone bonus (0–10)"]
Severity --> Sum["Sum components"]
Time --> Sum
Proximity --> Sum
Risk --> Sum
Sum --> Cap["Cap at 100"]
Cap --> Round["Round to 2 decimals"]
Round --> End(["Return score"])
```

**Diagram sources**
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

**Section sources**
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)

### Geographic Clustering (DBSCAN)
- Purpose: Group nearby SOS signals into clusters to identify hotspots and reduce map clutter.
- Implementation:
  - Haversine distance matrix computation for spherical geometry.
  - DBSCAN clustering with haversine metric and ball-tree algorithm.
  - Fallback behavior when scikit-learn is unavailable: treat each SOS as a separate “cluster” and produce a heatmap.
- Output: clusters with center coordinates, count, average/max severity, and member IDs; noise SOS; heatmap points weighted by severity.

```mermaid
flowchart TD
Start(["cluster_sos_signals(sos_list, eps_km, min_samples)"]) --> CheckEmpty["Empty list?"]
CheckEmpty --> |Yes| ReturnEmpty["Return empty clusters/noise/heatmap"]
CheckEmpty --> |No| ExtractCoords["Extract (lat, lon)"]
ExtractCoords --> SklearnCheck["sklearn available and enough points?"]
SklearnCheck --> |No| Fallback["Fallback: treat each SOS as noise<br/>Build heatmap"]
SklearnCheck --> |Yes| FitDBSCAN["Fit DBSCAN with haversine metric"]
FitDBSCAN --> GroupLabels["Group by labels (-1=noise)"]
GroupLabels --> BuildClusters["Aggregate per cluster:<br/>center, count, severity stats, ids"]
BuildClusters --> Heatmap["Build heatmap with severity-weighted intensity"]
Heatmap --> Return["Return clusters, noise, heatmap"]
Fallback --> Return
```

**Diagram sources**
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

**Section sources**
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)

### Risk Zone Prediction (Grid-Density Analysis)
- Purpose: Predict risk zones by aggregating SOS density and average severity on a geographic grid.
- Implementation:
  - Round coordinates to grid cells and collect severities per cell.
  - Compute density and average severity; derive risk score as density × average severity.
  - Assign risk level thresholds and return bounding boxes with metadata.
- Output: Sorted list of risk zones with risk level, density, average severity, and risk score.

```mermaid
flowchart TD
Start(["get_risk_zones(sos_list, grid_size)"]) --> CheckEmpty["Empty list?"]
CheckEmpty --> |Yes| ReturnEmpty["Return []"]
CheckEmpty --> |No| GridInit["Initialize grid dictionary"]
GridInit --> Aggregate["Round coords to grid cells<br/>Collect severities"]
Aggregate --> Compute["For each cell:<br/>density, avg_severity, risk_score"]
Compute --> Thresholds["Assign risk level by thresholds"]
Thresholds --> Sort["Sort zones by risk_score desc"]
Sort --> Return["Return zones"]
```

**Diagram sources**
- [backend/services/clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

**Section sources**
- [backend/services/clustering.py:124-164](file://backend/services/clustering.py#L124-L164)

### SMS Service Integration (Twilio)
- Purpose: Enable fallback communication via SMS and alert nearby volunteers for critical SOS signals.
- Key features:
  - Inbound parsing supporting multilingual SOS keywords and location extraction (GPS or city).
  - Confirmation replies and volunteer alerts with turn-by-turn links.
  - Simulation mode when credentials are missing.
  - Supported languages include English, Hindi, Tamil, Telugu, Kannada, Malayalam, Urdu, Marathi, French, and Arabic.
- Workflow:
  - Webhook receives incoming SMS, parses into SOS payload, and triggers the same submission pipeline as the API.
  - Sends confirmation to victim and optionally alerts nearby volunteers.

```mermaid
sequenceDiagram
participant Twilio as "Twilio"
participant Webhook as "SOS Router /sms-webhook"
participant Parser as "parse_incoming_sms"
participant SOS as "submit_sos"
participant SMS as "send_sos_confirmation/send_rescue_alert"
Twilio->>Webhook : "POST /api/sos/sms-webhook"
Webhook->>Parser : "parse_incoming_sms(Body, From)"
Parser-->>Webhook : "Parsed SOS dict or None"
alt "Valid SOS"
Webhook->>SOS : "submit_sos(parsed)"
SOS->>SMS : "send_sos_confirmation(phone, lat, lon, sos_id)"
SOS->>SMS : "send_rescue_alert(phone, sos_id, lat, lon, severity, message)"
else "Not SOS"
Webhook-->>Twilio : "TwiML reply (guidance)"
end
```

**Diagram sources**
- [backend/routers/sos.py:352-406](file://backend/routers/sos.py#L352-L406)
- [backend/services/sms_service.py:160-202](file://backend/services/sms_service.py#L160-L202)
- [backend/services/sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)

**Section sources**
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/routers/sos.py:352-406](file://backend/routers/sos.py#L352-L406)

### Routing Service (OSRM)
- Purpose: Provide turn-by-turn directions, ETA, and route polyline for volunteer navigation.
- Features:
  - Asynchronous HTTP client to OSRM with timeout handling.
  - Route calculation with steps and geometry decoding.
  - ETA and distance formatting helpers.
  - Nearest road snapping and multi-waypoint routing.
- Integration:
  - Used by SOS tracking endpoint to update victim-facing route data.
  - Exposed via analytics endpoints for manual route queries.

```mermaid
sequenceDiagram
participant Client as "Dashboard/Volunteer App"
participant Analytics as "Analytics Router"
participant RouteSvc as "routing_service.calculate_route"
Client->>Analytics : "GET /api/analytics/route?origin&dest&profile"
Analytics->>RouteSvc : "calculate_route(lat, lon, lat, lon, profile)"
RouteSvc-->>Analytics : "RouteResult (distance, duration, polyline, steps)"
Analytics-->>Client : "Formatted route data"
```

**Diagram sources**
- [backend/routers/analytics.py:54-78](file://backend/routers/analytics.py#L54-L78)
- [backend/services/routing_service.py:27-89](file://backend/services/routing_service.py#L27-L89)

**Section sources**
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/routers/analytics.py:54-78](file://backend/routers/analytics.py#L54-L78)

## Dependency Analysis
- External libraries:
  - scikit-learn, numpy, scipy for DBSCAN clustering and numerical computations.
  - twilio for SMS messaging.
  - httpx for asynchronous HTTP requests.
  - polyline for encoding/decoding route polylines.
- Internal dependencies:
  - SOS router depends on severity_ai, priority_engine, sms_service, routing_service.
  - Analytics router depends on clustering and routing_service.
  - Models define persistence and serialization for SOS records.

```mermaid
graph TB
REQ["requirements.txt"]
SEV["severity_ai.py"]
PRI["priority_engine.py"]
CLU["clustering.py"]
SMS["sms_service.py"]
ROUTE["routing_service.py"]
SOSR["routers/sos.py"]
ANAR["routers/analytics.py"]
REQ --> SEV
REQ --> PRI
REQ --> CLU
REQ --> SMS
REQ --> ROUTE
SOSR --> SEV
SOSR --> PRI
SOSR --> SMS
SOSR --> ROUTE
ANAR --> CLU
ANAR --> ROUTE
```

**Diagram sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/routers/sos.py:22-24](file://backend/routers/sos.py#L22-L24)
- [backend/routers/analytics.py:14-16](file://backend/routers/analytics.py#L14-L16)

**Section sources**
- [backend/requirements.txt:1-18](file://backend/requirements.txt#L1-L18)
- [backend/routers/sos.py:22-24](file://backend/routers/sos.py#L22-L24)
- [backend/routers/analytics.py:14-16](file://backend/routers/analytics.py#L14-L16)

## Performance Considerations
- Severity classification:
  - Keyword matching is O(k) per tier; total cost scales with number of keywords. Consider precomputing lowercased keyword sets and using efficient substring search for large vocabularies.
- Priority scoring:
  - Haversine distance and logarithmic time decay are lightweight. Proximity scoring iterates available volunteers; cache or precompute nearest volunteers for frequent queries.
- Clustering:
  - Haversine matrix is O(n^2); DBSCAN adds overhead. For large datasets, consider sampling or spatial indexing. Fallback avoids sklearn dependency but loses clustering benefits.
- Routing:
  - OSRM calls are network-bound; batch requests and cache frequently accessed routes. Use timeouts and exponential backoff for resilience.
- SMS:
  - Twilio initialization and outbound requests are asynchronous; simulate when credentials are missing to avoid blocking.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- SMS webhook not triggering:
  - Verify Twilio webhook URL and credentials in environment variables. Check logs for parsing failures and ensure inbound messages match supported formats.
- No clustering or risk zones:
  - Ensure scikit-learn is installed; otherwise clustering falls back to noise-only behavior.
- Routing errors:
  - Confirm OSRM_BASE_URL and OSRM_PROFILE are configured. Inspect returned error codes and geometry availability.
- Priority score anomalies:
  - Validate volunteer availability flags and GPS presence. Confirm timezone-aware timestamps for time decay.

**Section sources**
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/services/clustering.py:10-15](file://backend/services/clustering.py#L10-L15)
- [backend/services/routing_service.py:56-63](file://backend/services/routing_service.py#L56-L63)
- [backend/services/priority_engine.py:44-53](file://backend/services/priority_engine.py#L44-L53)

## Conclusion
ResQnet’s AI and ML services combine rule-based multilingual severity classification, composite priority scoring, spatial clustering, risk zone prediction, Twilio SMS fallback, and OSRM routing to deliver a robust emergency response workflow. The modular design enables easy integration, testing, and future enhancements such as replacing keyword matching with fine-tuned transformer models.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Configuration Options
- Environment variables:
  - OSRM_BASE_URL, OSRM_PROFILE for routing.
  - TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER for SMS.
  - DATABASE_URL for persistence.
  - SUPPORTED_LANGUAGES for UI and keyword support.
- Clustering parameters:
  - eps_km and min_samples for DBSCAN clustering.
- Routing profiles:
  - driving, walking, cycling supported.

**Section sources**
- [backend/config.py:8-37](file://backend/config.py#L8-L37)
- [backend/services/clustering.py:37-38](file://backend/services/clustering.py#L37-L38)
- [backend/services/routing_service.py:32-46](file://backend/services/routing_service.py#L32-L46)

### Mathematical Formulas and Data Structures
- Severity classification:
  - SeverityResult with score ∈ [1,5], label ∈ {"low","medium","high","critical"}, confidence ∈ [0,1], keywords_found: list[str].
- Priority scoring:
  - Severity score: linear normalization from 1–5 to 0–40.
  - Time decay: logarithmic scaling with cap at 25 after 2 hours.
  - Proximity: scaled from 0–25 based on min distance to nearest available volunteer.
  - Risk zone: bonus points if SOS is within a known risk polygon.
- Clustering:
  - Haversine distance matrix and DBSCAN labels with cluster statistics.
- Risk zones:
  - Grid cell aggregation with density, average severity, and risk score thresholds.

**Section sources**
- [backend/services/severity_ai.py:13-19](file://backend/services/severity_ai.py#L13-L19)
- [backend/services/priority_engine.py:34-92](file://backend/services/priority_engine.py#L34-L92)
- [backend/services/clustering.py:18-32](file://backend/services/clustering.py#L18-L32)
- [backend/services/clustering.py:124-163](file://backend/services/clustering.py#L124-L163)

### Integration Patterns with Main Application
- SOS submission pipeline:
  - Router orchestrates severity classification, priority calculation, database persistence, WebSocket broadcast, and optional SMS confirmations.
- Analytics endpoints:
  - Expose clustering, risk zones, priority lists, and routing for dashboards.
- Model persistence:
  - SOSSignal stores severity, priority_score, and route tracking fields for live updates.

**Section sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/analytics.py:19-78](file://backend/routers/analytics.py#L19-L78)
- [backend/models/sos.py:8-38](file://backend/models/sos.py#L8-L38)