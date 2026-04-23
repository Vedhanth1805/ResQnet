# Design Patterns

<cite>
**Referenced Files in This Document**
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/models/sos.py](file://backend/models/sos.py)
- [backend/models/rescue.py](file://backend/models/rescue.py)
- [backend/models/volunteer.py](file://backend/models/volunteer.py)
- [backend/routers/sos.py](file://backend/routers/sos.py)
- [backend/routers/rescue.py](file://backend/routers/rescue.py)
- [backend/routers/volunteer.py](file://backend/routers/volunteer.py)
- [backend/routers/websocket_router.py](file://backend/routers/websocket_router.py)
- [backend/services/priority_engine.py](file://backend/services/priority_engine.py)
- [backend/services/routing_service.py](file://backend/services/routing_service.py)
- [backend/services/severity_ai.py](file://backend/services/severity_ai.py)
- [backend/services/clustering.py](file://backend/services/clustering.py)
- [backend/services/sms_service.py](file://backend/services/sms_service.py)
- [backend/config.py](file://backend/config.py)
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
This document explains the design patterns implemented in ResQnet and how they contribute to maintainability, testability, and extensibility. It focuses on:
- Repository pattern via SQLAlchemy ORM for database abstraction
- Service Layer pattern for business logic encapsulation
- Observer pattern for WebSocket-based real-time updates
- Factory-like dynamic service instantiation
- Strategy pattern in pluggable routing and priority calculation services
- MVC separation across FastAPI application structure
- Plugin architecture enabling extensible priority engines and severity classification algorithms

## Project Structure
ResQnet follows a layered FastAPI application structure:
- Models define domain entities and relationships using SQLAlchemy declarative base
- Routers expose HTTP endpoints and orchestrate cross-service workflows
- Services encapsulate business logic and external integrations
- WebSocket router manages real-time broadcast and subscriptions
- Configuration centralizes environment-driven settings

```mermaid
graph TB
subgraph "FastAPI Application"
Controllers["Routers<br/>HTTP Endpoints"]
Views["WebSocket Router<br/>Real-time Updates"]
Config["Config<br/>Environment Settings"]
end
subgraph "Domain Models"
SOS["SOSSignal Model"]
Rescue["RescueMission Model"]
Volunteer["Volunteer Model"]
end
subgraph "Services"
Priority["Priority Engine"]
Routing["Routing Service"]
Severity["Severity AI"]
Clustering["Clustering Service"]
SMS["SMS Service"]
end
Controllers --> SOS
Controllers --> Rescue
Controllers --> Volunteer
Controllers --> Priority
Controllers --> Routing
Controllers --> Severity
Controllers --> SMS
Views --> Controllers
Config --> Controllers
Config --> Routing
Config --> SMS
```

**Diagram sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/rescue.py:22-22](file://backend/routers/rescue.py#L22-L22)
- [backend/routers/volunteer.py:17-17](file://backend/routers/volunteer.py#L17-L17)
- [backend/routers/websocket_router.py:11-11](file://backend/routers/websocket_router.py#L11-L11)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

**Section sources**
- [backend/main.py:76-123](file://backend/main.py#L76-L123)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)

## Core Components
- Models: Declarative SQLAlchemy classes define domain entities and relationships
- Routers: FastAPI routers orchestrate requests, call services, and publish WebSocket updates
- Services: Business logic modules for priority scoring, routing, severity classification, clustering, and SMS
- WebSocket Manager: Centralized connection and subscription management for real-time updates
- Configuration: Environment-driven settings for database, routing, and third-party integrations

**Section sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/rescue.py:22-22](file://backend/routers/rescue.py#L22-L22)
- [backend/routers/volunteer.py:17-17](file://backend/routers/volunteer.py#L17-L17)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/clustering.py:1-164](file://backend/services/clustering.py#L1-L164)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/config.py:6-38](file://backend/config.py#L6-L38)

## Architecture Overview
ResQnet’s architecture separates concerns across layers:
- Controllers (routers) handle HTTP/WebSocket requests and delegate to services
- Services encapsulate business logic and integrate with external systems
- Models abstract persistence via SQLAlchemy ORM
- Configuration drives runtime behavior and integrations

```mermaid
graph TB
Client["Client Apps<br/>Victim, Volunteer, Dashboard"] --> API["FastAPI App"]
API --> Routers["Routers"]
API --> WS["WebSocket Router"]
Routers --> Services["Services"]
Services --> Models["SQLAlchemy Models"]
Services --> Ext["External APIs<br/>OSRM, Twilio, Translation"]
WS --> Broadcast["Broadcast Manager"]
Config["Config Module"] --> API
Config --> Services
```

**Diagram sources**
- [backend/main.py:76-98](file://backend/main.py#L76-L98)
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/rescue.py:22-22](file://backend/routers/rescue.py#L22-L22)
- [backend/routers/volunteer.py:17-17](file://backend/routers/volunteer.py#L17-L17)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/services/routing_service.py:12-14](file://backend/services/routing_service.py#L12-L14)
- [backend/services/sms_service.py:17-19](file://backend/services/sms_service.py#L17-L19)
- [backend/config.py:6-23](file://backend/config.py#L6-L23)

## Detailed Component Analysis

### Repository Pattern with SQLAlchemy ORM
- Abstraction: Models inherit from a shared declarative base and define tables and relationships
- Session Management: Asynchronous sessions are provided via a dependency to isolate persistence concerns
- Data Access: Routers fetch and persist domain objects through SQLAlchemy ORM, keeping SQL details encapsulated

Implementation highlights:
- Shared base class for models
  - [backend/database.py:7-9](file://backend/database.py#L7-L9)
- Asynchronous session factory and dependency
  - [backend/database.py:18-31](file://backend/database.py#L18-L31)
- Model definitions using the base
  - [backend/models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
  - [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
  - [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- Persistence usage in routers
  - [backend/routers/sos.py:96-117](file://backend/routers/sos.py#L96-L117)
  - [backend/routers/rescue.py:81-91](file://backend/routers/rescue.py#L81-L91)
  - [backend/routers/volunteer.py:42-56](file://backend/routers/volunteer.py#L42-L56)

Benefits:
- Database independence through ORM
- Testability via dependency injection of session
- Clear separation between persistence and business logic

**Section sources**
- [backend/database.py:7-31](file://backend/database.py#L7-L31)
- [backend/models/sos.py:8-41](file://backend/models/sos.py#L8-L41)
- [backend/models/rescue.py:8-25](file://backend/models/rescue.py#L8-L25)
- [backend/models/volunteer.py:8-28](file://backend/models/volunteer.py#L8-L28)
- [backend/routers/sos.py:96-117](file://backend/routers/sos.py#L96-L117)
- [backend/routers/rescue.py:81-91](file://backend/routers/rescue.py#L81-L91)
- [backend/routers/volunteer.py:42-56](file://backend/routers/volunteer.py#L42-L56)

### Service Layer Pattern
- Encapsulation: Business logic is centralized in dedicated modules
- Orchestration: Routers call services to compute priority, route, classify severity, and manage SMS
- External Integrations: Routing and SMS services wrap third-party APIs

Key services and usage:
- Priority scoring
  - [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
  - [backend/routers/sos.py:121-127](file://backend/routers/sos.py#L121-L127)
- Routing
  - [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
  - [backend/routers/rescue.py:56-65](file://backend/routers/rescue.py#L56-L65)
- Severity classification
  - [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
  - [backend/routers/sos.py:97-97](file://backend/routers/sos.py#L97-L97)
- SMS
  - [backend/services/sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)
  - [backend/routers/sos.py:139-139](file://backend/routers/sos.py#L139-L139)

Benefits:
- Single responsibility per module
- Easy mocking and unit testing
- Pluggable strategies for priority and routing

**Section sources**
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/sms_service.py:96-117](file://backend/services/sms_service.py#L96-L117)
- [backend/routers/sos.py:96-145](file://backend/routers/sos.py#L96-L145)
- [backend/routers/rescue.py:56-65](file://backend/routers/rescue.py#L56-L65)

### Observer Pattern in WebSocket-Based Real-Time Updates
- Centralized Manager: A singleton connection manager maintains active connections and SOS-specific subscriptions
- Publishers: Routers broadcast SOS, rescue, and volunteer updates to subscribed clients
- Subscribers: Clients subscribe/unsubscribe to SOS channels for targeted updates

Implementation:
- Connection manager and subscriptions
  - [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- Endpoint handlers
  - [backend/routers/websocket_router.py:90-136](file://backend/routers/websocket_router.py#L90-L136)
  - [backend/routers/websocket_router.py:138-165](file://backend/routers/websocket_router.py#L138-L165)
- Publishing from routers
  - [backend/routers/sos.py:132-135](file://backend/routers/sos.py#L132-L135)
  - [backend/routers/rescue.py:94-122](file://backend/routers/rescue.py#L94-L122)
  - [backend/routers/volunteer.py:55-55](file://backend/routers/volunteer.py#L55-L55)

Benefits:
- Loose coupling between publishers and subscribers
- Scalable real-time updates across multiple dashboards
- Subscription scoping for privacy and relevance

```mermaid
sequenceDiagram
participant Client as "Dashboard/Victim App"
participant Router as "SOS Router"
participant WS as "WebSocket Manager"
participant DB as "SQLAlchemy Models"
Client->>Router : "POST / (submit SOS)"
Router->>DB : "Create SOSSignal"
Router->>Router : "Calculate priority"
Router->>WS : "broadcast(new_sos)"
WS-->>Client : "real-time update"
```

**Diagram sources**
- [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)

**Section sources**
- [backend/routers/websocket_router.py:14-165](file://backend/routers/websocket_router.py#L14-L165)
- [backend/routers/sos.py:132-135](file://backend/routers/sos.py#L132-L135)
- [backend/routers/rescue.py:94-122](file://backend/routers/rescue.py#L94-L122)
- [backend/routers/volunteer.py:55-55](file://backend/routers/volunteer.py#L55-L55)

### Factory Pattern for Dynamic Service Instantiation
- Dynamic selection: Services are imported and invoked dynamically within routers, enabling runtime selection of strategies
- Example: Priority engine and routing service are called based on configuration and request context

Usage examples:
- Priority engine invocation
  - [backend/routers/sos.py:121-127](file://backend/routers/sos.py#L121-L127)
- Routing service invocation
  - [backend/routers/rescue.py:56-65](file://backend/routers/rescue.py#L56-L65)
  - [backend/routers/sos.py:262-281](file://backend/routers/sos.py#L262-L281)

Benefits:
- Runtime flexibility to switch strategies
- Clean decoupling of caller and implementation

**Section sources**
- [backend/routers/sos.py:121-127](file://backend/routers/sos.py#L121-L127)
- [backend/routers/rescue.py:56-65](file://backend/routers/rescue.py#L56-L65)
- [backend/routers/sos.py:262-281](file://backend/routers/sos.py#L262-L281)

### Strategy Pattern in Pluggable Routing and Priority Calculation
- Strategy Composition: Priority scoring combines severity, time decay, proximity, and risk zone components
- Pluggable Routing: Routing service encapsulates OSRM integration behind a unified interface

Priority scoring strategy:
- Components and aggregation
  - [backend/services/priority_engine.py:34-117](file://backend/services/priority_engine.py#L34-L117)
- Urgency labeling
  - [backend/services/priority_engine.py:120-128](file://backend/services/priority_engine.py#L120-L128)

Routing strategy:
- Unified route calculation and helpers
  - [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
  - [backend/services/routing_service.py:162-213](file://backend/services/routing_service.py#L162-L213)

Benefits:
- Easy replacement of scoring or routing providers
- Modular composition of strategies
- Testable units for each strategy component

```mermaid
flowchart TD
Start(["Calculate Priority"]) --> Severity["Severity Score"]
Severity --> Time["Time Decay Score"]
Time --> Proximity["Proximity Score"]
Proximity --> Risk["Risk Zone Score"]
Risk --> Sum["Sum Scores"]
Sum --> Cap["Cap at 100"]
Cap --> Label["Urgency Label"]
Label --> End(["Return Score + Label"])
```

**Diagram sources**
- [backend/services/priority_engine.py:34-128](file://backend/services/priority_engine.py#L34-L128)

**Section sources**
- [backend/services/priority_engine.py:34-128](file://backend/services/priority_engine.py#L34-L128)
- [backend/services/routing_service.py:27-233](file://backend/services/routing_service.py#L27-L233)

### MVC Separation in FastAPI
- Model: SQLAlchemy models represent domain entities
  - [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
  - [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
  - [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- View: Routers define endpoints and responses
  - [backend/routers/sos.py:22-407](file://backend/routers/sos.py#L22-L407)
  - [backend/routers/rescue.py:22-281](file://backend/routers/rescue.py#L22-L281)
  - [backend/routers/volunteer.py:17-103](file://backend/routers/volunteer.py#L17-L103)
- Controller: Routers orchestrate business workflows and publish updates
  - [backend/routers/sos.py:92-145](file://backend/routers/sos.py#L92-L145)
  - [backend/routers/rescue.py:31-124](file://backend/routers/rescue.py#L31-L124)
  - [backend/routers/volunteer.py:42-88](file://backend/routers/volunteer.py#L42-L88)

Benefits:
- Clear separation of concerns
- Maintainable and testable endpoints
- Consistent data shaping across views

**Section sources**
- [backend/models/sos.py:8-77](file://backend/models/sos.py#L8-L77)
- [backend/models/rescue.py:8-41](file://backend/models/rescue.py#L8-L41)
- [backend/models/volunteer.py:8-45](file://backend/models/volunteer.py#L8-L45)
- [backend/routers/sos.py:22-407](file://backend/routers/sos.py#L22-L407)
- [backend/routers/rescue.py:22-281](file://backend/routers/rescue.py#L22-L281)
- [backend/routers/volunteer.py:17-103](file://backend/routers/volunteer.py#L17-L103)

### Plugin Architecture for Extensible Engines
- Priority Engine: Strategy-based scoring allows swapping severity, decay, proximity, and risk modules
  - [backend/services/priority_engine.py:34-128](file://backend/services/priority_engine.py#L34-L128)
- Severity Classification: Rule-based classifier can be replaced with ML models
  - [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- Routing: Strategy encapsulates OSRM integration; can be extended to other providers
  - [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- Clustering: Optional sklearn-based clustering with fallback logic
  - [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

Benefits:
- Plug-and-play replacement of algorithms
- Controlled fallbacks and feature flags
- Independent evolution of components

**Section sources**
- [backend/services/priority_engine.py:34-128](file://backend/services/priority_engine.py#L34-L128)
- [backend/services/severity_ai.py:102-138](file://backend/services/severity_ai.py#L102-L138)
- [backend/services/routing_service.py:27-93](file://backend/services/routing_service.py#L27-L93)
- [backend/services/clustering.py:35-121](file://backend/services/clustering.py#L35-L121)

## Dependency Analysis
- Routers depend on models and services for data and business logic
- Services depend on configuration and external APIs
- WebSocket manager is injected into routers for broadcasting
- Database session is provided via dependency to isolate persistence

```mermaid
graph LR
SOSRouter["SOS Router"] --> SOSService["SOSService"]
SOSRouter --> Priority["Priority Engine"]
SOSRouter --> Severity["Severity AI"]
SOSRouter --> SMS["SMS Service"]
SOSRouter --> WS["WebSocket Manager"]
RescueRouter["Rescue Router"] --> RescueService["RescueService"]
RescueRouter --> Routing["Routing Service"]
RescueRouter --> WS
VolunteerRouter["Volunteer Router"] --> VolunteerService["VolunteerService"]
VolunteerRouter --> WS
SOSService --> Models["Models"]
RescueService --> Models
VolunteerService --> Models
Services["Services"] --> Config["Config"]
```

**Diagram sources**
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/rescue.py:22-22](file://backend/routers/rescue.py#L22-L22)
- [backend/routers/volunteer.py:17-17](file://backend/routers/volunteer.py#L17-L17)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

**Section sources**
- [backend/routers/sos.py:22-22](file://backend/routers/sos.py#L22-L22)
- [backend/routers/rescue.py:22-22](file://backend/routers/rescue.py#L22-L22)
- [backend/routers/volunteer.py:17-17](file://backend/routers/volunteer.py#L17-L17)
- [backend/routers/websocket_router.py:14-87](file://backend/routers/websocket_router.py#L14-L87)
- [backend/services/priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [backend/services/routing_service.py:1-233](file://backend/services/routing_service.py#L1-L233)
- [backend/services/severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [backend/services/sms_service.py:1-229](file://backend/services/sms_service.py#L1-L229)
- [backend/config.py:1-38](file://backend/config.py#L1-L38)

## Performance Considerations
- Asynchronous database sessions reduce blocking and improve throughput
  - [backend/database.py:25-31](file://backend/database.py#L25-L31)
- Caching and batching: Consider caching frequently accessed SOS lists and batching WebSocket updates
- External API timeouts: Services already apply timeouts; tune for reliability under load
  - [backend/services/routing_service.py:57-58](file://backend/services/routing_service.py#L57-L58)
  - [backend/services/sms_service.py:81-93](file://backend/services/sms_service.py#L81-L93)
- Strategy composition: Keep strategy functions pure and memoize expensive computations where appropriate

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- WebSocket connectivity issues: Verify manager lifecycle and handle disconnects gracefully
  - [backend/routers/websocket_router.py:130-135](file://backend/routers/websocket_router.py#L130-L135)
- Routing failures: Check OSRM availability and network timeouts
  - [backend/services/routing_service.py:91-93](file://backend/services/routing_service.py#L91-L93)
- SMS delivery: Confirm Twilio credentials and fallback simulation logs
  - [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- Priority scoring anomalies: Validate input parameters and component weights
  - [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

**Section sources**
- [backend/routers/websocket_router.py:130-135](file://backend/routers/websocket_router.py#L130-L135)
- [backend/services/routing_service.py:91-93](file://backend/services/routing_service.py#L91-L93)
- [backend/services/sms_service.py:55-69](file://backend/services/sms_service.py#L55-L69)
- [backend/services/priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

## Conclusion
ResQnet leverages well-established design patterns to achieve a clean, modular, and extensible backend:
- Repository pattern with SQLAlchemy ensures robust persistence abstraction
- Service Layer pattern isolates business logic and integrates cleanly with external systems
- Observer pattern powers scalable real-time dashboards
- Strategy and Factory patterns enable pluggable, configurable algorithms
- MVC separation keeps controllers thin and views consistent
- Plugin architecture supports evolving algorithms and providers

These patterns collectively improve maintainability, testability, and extensibility across the platform.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices
- Configuration keys and defaults
  - [backend/config.py:6-38](file://backend/config.py#L6-L38)

**Section sources**
- [backend/config.py:6-38](file://backend/config.py#L6-L38)