# Database Schema Overview

<cite>
**Referenced Files in This Document**
- [database.py](file://backend/database.py)
- [config.py](file://backend/config.py)
- [models/__init__.py](file://backend/models/__init__.py)
- [models/sos.py](file://backend/models/sos.py)
- [models/volunteer.py](file://backend/models/volunteer.py)
- [models/rescue.py](file://backend/models/rescue.py)
- [main.py](file://backend/main.py)
- [seed.py](file://backend/seed.py)
- [requirements.txt](file://backend/requirements.txt)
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
This document explains the ResQnet database schema and runtime configuration. It covers the SQLAlchemy declarative base system, asynchronous engine configuration, session management, database initialization, migration strategy with safe column additions, and connection pooling setup. It also details the async session factory pattern used throughout the application and how it supports concurrent emergency response operations. Finally, it documents the database URL configuration, engine kwargs for different database types (SQLite vs PostgreSQL), and connection handling best practices, along with examples of initialization sequences and safety mechanisms built into the migration system.

## Project Structure
The database layer is organized around a small set of cohesive modules:
- Configuration: centralizes environment-driven settings including the database URL.
- Engine and Session Factory: creates an async engine and async sessionmaker, and exposes a dependency provider for route handlers.
- Models: define the declarative ORM classes mapped to database tables.
- Application Lifecycle: initializes the database on startup and optionally seeds demo data.

```mermaid
graph TB
Config["Config<br/>DATABASE_URL"] --> Engine["Async Engine<br/>create_async_engine"]
Engine --> SessionFactory["Async Session Factory<br/>async_sessionmaker"]
SessionFactory --> Provider["Dependency Provider<br/>get_db()"]
Provider --> Routers["Routers"]
Provider --> Services["Services"]
Base["Declarative Base<br/>Base"] --> Models["Models<br/>SOSSignal, Volunteer, RescueMission"]
Models --> Engine
Init["init_db()<br/>create_all + safe migrations"] --> Engine
Seed["seed_demo_data()<br/>demo data seeding"] --> SessionFactory
```

**Diagram sources**
- [database.py:11-31](file://backend/database.py#L11-L31)
- [config.py:6](file://backend/config.py#L6)
- [models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)
- [main.py:46-74](file://backend/main.py#L46-L74)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

**Section sources**
- [database.py:1-57](file://backend/database.py#L1-L57)
- [config.py:1-38](file://backend/config.py#L1-L38)
- [models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)
- [main.py:46-74](file://backend/main.py#L46-L74)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

## Core Components
- Declarative Base: A lightweight subclass of SQLAlchemy’s DeclarativeBase to unify table definitions.
- Async Engine: Created from the configured DATABASE_URL with environment-aware kwargs.
- Async Session Factory: Provides scoped async sessions with expire_on_commit disabled for long-lived transactions.
- Dependency Provider: A dependency generator yields a session per request and ensures cleanup.
- Initialization Routine: Creates tables and applies safe migrations to add new columns without data loss.
- Model Registry: Exposes model classes for import and discovery.

Key implementation references:
- Base class and engine creation: [database.py:7-16](file://backend/database.py#L7-L16)
- Async session factory and dependency: [database.py:18-31](file://backend/database.py#L18-L31)
- Initialization and safe migrations: [database.py:33-57](file://backend/database.py#L33-L57)
- Model exports: [models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)

**Section sources**
- [database.py:7-31](file://backend/database.py#L7-L31)
- [database.py:33-57](file://backend/database.py#L33-L57)
- [models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)

## Architecture Overview
The database architecture follows a clean separation of concerns:
- Configuration drives the database URL and environment-specific behavior.
- The async engine and session factory encapsulate connection and transaction semantics.
- Models define the schema and relationships.
- The application lifecycle initializes the database and optionally seeds demo data.

```mermaid
sequenceDiagram
participant App as "FastAPI App"
participant Lifespan as "lifespan()"
participant DBInit as "init_db()"
participant Engine as "Async Engine"
participant Conn as "Connection"
participant Base as "Base.metadata"
participant Safe as "_safe_add_column()"
App->>Lifespan : Startup
Lifespan->>DBInit : Call init_db()
DBInit->>Engine : engine.begin()
Engine-->>Conn : Async connection
DBInit->>Conn : run_sync(create_all)
Conn->>Base : create_all()
DBInit->>Safe : Add sos_signals.voice_transcript_en
DBInit->>Safe : Add sos_signals.route_polyline
DBInit->>Safe : Add sos_signals.eta_seconds
DBInit->>Safe : Add rescue_missions.route_polyline
DBInit->>Safe : Add rescue_missions.eta_seconds
DBInit->>Safe : Add rescue_missions.distance_meters
DBInit->>Safe : Add volunteers.heading
DBInit->>Safe : Add volunteers.speed
DBInit-->>Lifespan : Ready
Lifespan-->>App : Serve requests
```

**Diagram sources**
- [main.py:46-74](file://backend/main.py#L46-L74)
- [database.py:33-57](file://backend/database.py#L33-L57)

## Detailed Component Analysis

### Declarative Base and Models
The models inherit from a shared declarative base and define the core entities:
- SOSSignal: Emergency signals with geolocation, severity, status, voice transcripts, and route tracking fields.
- Volunteer: Registered responders with navigation fields and availability.
- RescueMission: Tracks mission lifecycle linking SOS signals and volunteers.

```mermaid
erDiagram
SOS_SIGNALS {
integer id PK
float latitude
float longitude
string message
integer severity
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
integer volunteer_id FK
text route_polyline
integer eta_seconds
integer distance_meters
datetime created_at
datetime updated_at
}
VOLUNTEERS {
integer id PK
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
integer id PK
integer sos_id FK
integer volunteer_id FK
string status
string notes
datetime claimed_at
datetime completed_at
text route_polyline
integer eta_seconds
integer distance_meters
}
VOLUNTEERS ||--o{ SOS_SIGNALS : "claims"
SOS_SIGNALS ||--o{ RESCUE_MISSIONS : "generates"
VOLUNTEERS ||--o{ RESCUE_MISSIONS : "performs"
```

**Diagram sources**
- [models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)

**Section sources**
- [models/sos.py:8-42](file://backend/models/sos.py#L8-L42)
- [models/volunteer.py:8-29](file://backend/models/volunteer.py#L8-L29)
- [models/rescue.py:8-26](file://backend/models/rescue.py#L8-L26)

### Asynchronous Engine and Session Management
- Engine creation: Uses DATABASE_URL with echo disabled by default. SQLite engines configure connect_args to disable thread checks.
- Async session factory: Provides AsyncSession instances with expire_on_commit disabled to support long-running transactions.
- Dependency provider: Yields a session per request and ensures it is closed afterward.

```mermaid
flowchart TD
Start(["Startup"]) --> LoadURL["Load DATABASE_URL from config"]
LoadURL --> DetectDB{"Is URL SQLite?"}
DetectDB --> |Yes| SQLiteArgs["Set connect_args to allow multi-threaded use"]
DetectDB --> |No| OtherArgs["Use default args"]
SQLiteArgs --> CreateEngine["create_async_engine(DATABASE_URL, kwargs)"]
OtherArgs --> CreateEngine
CreateEngine --> MakeFactory["async_sessionmaker(class_=AsyncSession, expire_on_commit=False)"]
MakeFactory --> Provide["get_db() dependency"]
Provide --> Use["Route handlers/services use AsyncSession"]
```

**Diagram sources**
- [database.py:11-22](file://backend/database.py#L11-L22)
- [database.py:25-31](file://backend/database.py#L25-L31)
- [config.py:6](file://backend/config.py#L6)

**Section sources**
- [database.py:11-22](file://backend/database.py#L11-L22)
- [database.py:25-31](file://backend/database.py#L25-L31)
- [config.py:6](file://backend/config.py#L6)

### Database Initialization and Migration Strategy
- Initialization: On startup, the application opens a connection and runs metadata.create_all to ensure all tables exist.
- Safe migrations: The routine adds new columns to existing tables without dropping data. It wraps each ALTER TABLE statement in a try/catch to ignore errors when a column already exists.

```mermaid
flowchart TD
InitStart(["init_db()"]) --> Begin["engine.begin()"]
Begin --> CreateAll["conn.run_sync(create_all)"]
CreateAll --> AddSOSTranscript["Add sos_signals.voice_transcript_en"]
AddSOSTranscript --> AddSOSRoute["Add sos_signals.route_polyline"]
AddSOSRoute --> AddSOSETA["Add sos_signals.eta_seconds"]
AddSOSETA --> AddRescueRoute["Add rescue_missions.route_polyline"]
AddRescueRoute --> AddRescueETA["Add rescue_missions.eta_seconds"]
AddRescueETA --> AddRescueDist["Add rescue_missions.distance_meters"]
AddRescueDist --> AddVolHeading["Add volunteers.heading"]
AddVolHeading --> AddVolSpeed["Add volunteers.speed"]
AddVolSpeed --> Done(["Ready"])
```

**Diagram sources**
- [database.py:33-57](file://backend/database.py#L33-L57)

**Section sources**
- [database.py:33-57](file://backend/database.py#L33-L57)

### Async Session Factory Pattern and Concurrency
- Pattern: The async session factory produces AsyncSession instances that are scoped to each request via the dependency provider.
- Concurrency: Long-running transactions benefit from expire_on_commit=False, reducing overhead by avoiding immediate expirations.
- Best practices: Always use the dependency provider to ensure sessions are closed promptly, preventing resource leaks.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Router as "Router Handler"
participant Dep as "get_db()"
participant Session as "AsyncSession"
participant DB as "Database"
Client->>Router : Request
Router->>Dep : yield session
Dep->>Session : open AsyncSession
Router->>DB : CRUD operations
Router-->>Dep : return response
Dep->>Session : close AsyncSession
Dep-->>Router : done
```

**Diagram sources**
- [database.py:25-31](file://backend/database.py#L25-L31)

**Section sources**
- [database.py:25-31](file://backend/database.py#L25-L31)

### Database URL Configuration and Engine Kwargs
- Default URL: Falls back to a local SQLite database when DATABASE_URL is not set.
- SQLite kwargs: Sets connect_args to allow multi-threaded use of the SQLite engine.
- PostgreSQL: No special kwargs are set; defaults apply.

Environment variables and defaults:
- DATABASE_URL: Controls the database backend and connection string.
- OSRM, Twilio, and other service configurations are separate from the database layer.

**Section sources**
- [config.py:6](file://backend/config.py#L6)
- [database.py:11-16](file://backend/database.py#L11-L16)

### Connection Pooling Setup
- SQLAlchemy 2.x async engine does not expose explicit pool_size or max_overflow parameters in this codebase.
- The engine is created with default pooling behavior. For production deployments, consider tuning pool parameters via engine kwargs if needed.

**Section sources**
- [database.py:16](file://backend/database.py#L16)

### Database Initialization Sequences
- Application startup: The lifespan manager calls init_db(), which creates tables and applies safe migrations.
- Optional demo seeding: When DEMO_MODE is enabled, the application attempts to seed realistic demo data using the async session factory.

```mermaid
sequenceDiagram
participant App as "FastAPI App"
participant Lifespan as "lifespan()"
participant Init as "init_db()"
participant Seed as "seed_demo_data()"
App->>Lifespan : Startup
Lifespan->>Init : Initialize database
Lifespan->>Seed : Seed demo data (optional)
Seed-->>Lifespan : Seeding complete
Lifespan-->>App : Ready
```

**Diagram sources**
- [main.py:46-74](file://backend/main.py#L46-L74)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

**Section sources**
- [main.py:46-74](file://backend/main.py#L46-L74)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

### Safety Mechanisms in Migration System
- Idempotent column addition: Each new column is added only if it does not already exist, catching exceptions and ignoring them safely.
- Non-destructive: Existing data is preserved; only schema evolves incrementally.

**Section sources**
- [database.py:47-57](file://backend/database.py#L47-L57)

## Dependency Analysis
The database layer depends on configuration and model definitions. The application lifecycle orchestrates initialization and optional seeding.

```mermaid
graph TB
Config["config.py"] --> DB["database.py"]
DB --> Models["models/*"]
Main["main.py"] --> DB
Seed["seed.py"] --> DB
Seed --> Models
```

**Diagram sources**
- [config.py:6](file://backend/config.py#L6)
- [database.py:1-57](file://backend/database.py#L1-L57)
- [models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)
- [main.py:46-74](file://backend/main.py#L46-L74)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

**Section sources**
- [config.py:6](file://backend/config.py#L6)
- [database.py:1-57](file://backend/database.py#L1-L57)
- [models/__init__.py:1-6](file://backend/models/__init__.py#L1-L6)
- [main.py:46-74](file://backend/main.py#L46-L74)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

## Performance Considerations
- Use the async session factory for concurrent operations typical in emergency response scenarios.
- Keep transactions short and commit early to reduce contention.
- Avoid unnecessary eager loading; use lazy relationships where appropriate.
- For production, tune engine pool parameters if needed; monitor connection usage and timeouts.

## Troubleshooting Guide
- SQLite threading errors: Ensure connect_args disables thread checks for SQLite engines.
- Column already exists errors: The migration routine catches and ignores these errors; verify that new columns appear after restart.
- Session leaks: Always rely on the dependency provider to ensure sessions are closed.
- Demo data conflicts: The seeding script checks for existing records and skips insertion if data is present.

**Section sources**
- [database.py:11-16](file://backend/database.py#L11-L16)
- [database.py:47-57](file://backend/database.py#L47-L57)
- [seed.py:56-130](file://backend/seed.py#L56-L130)

## Conclusion
ResQnet’s database layer is designed for reliability and concurrency in emergency scenarios. The declarative base, async engine, and session factory pattern provide a robust foundation. Initialization and safe migrations ensure schema evolution without data loss. Environment-driven configuration and optional demo seeding streamline deployment and testing. For production, consider tuning pool parameters and monitoring connection behavior to maximize throughput and stability.