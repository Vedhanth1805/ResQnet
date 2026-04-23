# Getting Started

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [start.sh](file://start.sh)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/Dockerfile](file://backend/Dockerfile)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/seed.py](file://backend/seed.py)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)
- [frontend/volunteer-dashboard/index.html](file://frontend/volunteer-dashboard/index.html)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Quick Start Commands](#quick-start-commands)
5. [Environment Configuration](#environment-configuration)
6. [Local Development Server](#local-development-server)
7. [Access URLs](#access-urls)
8. [Initial System Setup](#initial-system-setup)
9. [Running the Demo Mode](#running-the-demo-mode)
10. [Understanding Offline-First Capabilities](#understanding-offline-first-capabilities)
11. [Verification Steps](#verification-steps)
12. [Troubleshooting Guide](#troubleshooting-guide)
13. [Conclusion](#conclusion)

## Introduction
This guide helps you quickly set up and run the ResQnet platform locally. It covers prerequisites, installation using provided scripts, environment configuration, initial setup, and how to access the victim app, volunteer dashboard, and API documentation. It also includes troubleshooting tips, verification steps, and practical examples of running the demo mode and understanding the system’s offline-first capabilities.

## Project Structure
ResQnet consists of:
- A FastAPI backend with asynchronous SQLAlchemy, AI services, and static frontend mounts
- A frontend directory containing multiple web apps and dashboards
- A Docker Compose stack for PostgreSQL/PostGIS and the backend
- A convenience script to bootstrap a local Python environment and run the backend

```mermaid
graph TB
subgraph "Root"
R_README["README.md"]
R_START["start.sh"]
R_DC["docker-compose.yml"]
end
subgraph "Backend"
B_MAIN["backend/main.py"]
B_CONF["backend/config.py"]
B_DB["backend/database.py"]
B_REQ["backend/requirements.txt"]
B_DOCK["backend/Dockerfile"]
B_SEED["backend/seed.py"]
end
subgraph "Frontend"
F_VICTIM["frontend/victim-app/index.html"]
F_VOLUNTEER["frontend/volunteer-dashboard/index.html"]
end
R_START --> B_MAIN
R_DC --> B_DOCK
B_MAIN --> B_CONF
B_MAIN --> B_DB
B_MAIN --> F_VICTIM
B_MAIN --> F_VOLUNTEER
R_README -. references .-> R_START
R_README -. references .-> R_DC
```

**Diagram sources**
- [README.md](file://README.md)
- [start.sh](file://start.sh)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)
- [backend/config.py](file://backend/config.py)
- [backend/database.py](file://backend/database.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [backend/Dockerfile](file://backend/Dockerfile)
- [backend/seed.py](file://backend/seed.py)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)
- [frontend/volunteer-dashboard/index.html](file://frontend/volunteer-dashboard/index.html)

**Section sources**
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)

## Prerequisites
- Docker Desktop (for containerized setup) or
- Python 3.11+ (for local development)
- Bash-compatible shell (Linux/macOS) or Git Bash (Windows)

Notes:
- The project supports both Docker-based and pure Python setups.
- The convenience script checks for Python and sets up a virtual environment automatically.

**Section sources**
- [README.md](file://README.md)
- [start.sh](file://start.sh)
- [backend/requirements.txt](file://backend/requirements.txt)

## Quick Start Commands
Follow the local quick start procedure described in the repository:

- Clone and enter the project directory
- Copy the environment configuration template to .env
- Make the start script executable and run it

These steps are documented in the repository’s quick start section.

**Section sources**
- [README.md](file://README.md)
- [start.sh](file://start.sh)

## Environment Configuration
- The start script copies .env.example to .env if it does not exist.
- The backend reads configuration from environment variables via a loader.
- Key variables include database URL, routing engine base URL and profile, Twilio credentials, demo mode flag, and API host/port.
- The Docker Compose file defines environment variables for the backend service, including enabling demo mode and passing optional Twilio credentials.

Practical guidance:
- To use PostgreSQL instead of SQLite, set DATABASE_URL accordingly and ensure asyncpg is present in requirements.txt.
- To enable SMS fallback, configure Twilio credentials and set the webhook URL in the Twilio console.

**Section sources**
- [start.sh](file://start.sh)
- [backend/config.py](file://backend/config.py)
- [README.md](file://README.md)
- [docker-compose.yml](file://docker-compose.yml)

## Local Development Server
There are two primary ways to run the backend locally:

Option A: Pure Python (recommended for development)
- The start script creates a virtual environment, installs dependencies, and runs the backend application.
- The backend prints local URLs for the victim app, volunteer dashboard, and API docs.

Option B: Docker Compose (recommended for production-like environments)
- docker-compose builds and starts the backend and a PostGIS-enabled database.
- The backend listens on port 8000; the database on port 5432.

Important note:
- The backend defaults to HTTP for local development and prints LAN-accessible URLs. HTTPS certificates are optional and only used if present.

**Section sources**
- [start.sh](file://start.sh)
- [backend/main.py](file://backend/main.py)
- [docker-compose.yml](file://docker-compose.yml)
- [backend/Dockerfile](file://backend/Dockerfile)

## Access URLs
Once the backend is running, open these URLs in your browser:

- Victim SOS App
- Volunteer Dashboard
- API Documentation (Swagger)
- WebSocket endpoint

These URLs are documented in the repository and printed by the backend on startup.

**Section sources**
- [README.md](file://README.md)
- [backend/main.py](file://backend/main.py)

## Initial System Setup
On first startup:
- The backend initializes the database and creates tables.
- If demo mode is enabled, the system seeds realistic SOS signals and volunteers around a Chennai hotspot.
- The seed script generates varied statuses (active, claimed, resolved) and assigns priorities using severity classification and time decay.

What to expect:
- After seeding, the volunteer dashboard will show live SOS signals and analytics.
- The victim app will reflect recent activity and can operate offline with queued submissions.

**Section sources**
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/seed.py](file://backend/seed.py)
- [README.md](file://README.md)

## Running the Demo Mode
- Demo mode is enabled by default in the Docker Compose configuration and can be toggled via the environment variable.
- On startup, the backend attempts to seed the database with realistic SOS signals and volunteers.
- The demo includes multilingual messages and varied statuses to simulate a real disaster scenario.

How to verify:
- Check the backend logs for “Demo data seeded”.
- Observe the volunteer dashboard for seeded SOS entries and volunteer assignments.

**Section sources**
- [docker-compose.yml](file://docker-compose.yml)
- [backend/main.py](file://backend/main.py)
- [backend/seed.py](file://backend/seed.py)
- [README.md](file://README.md)

## Understanding Offline-First Capabilities
ResQnet implements a layered offline communication strategy:

- Tier 1: Internet API (primary) over HTTP/WebSocket
- Tier 2: SMS fallback using Twilio webhooks
- Tier 3: Service Worker queue storing requests in local storage and cache, flushing when online
- Tier 4: Mesh networking (architecture for future extensions)

The victim app demonstrates offline-first behavior:
- Queues SOS submissions when offline
- Flushes queued submissions upon reconnection
- Supports voice-triggered SOS and SMS templates for environments without internet

**Section sources**
- [README.md](file://README.md)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)

## Verification Steps
After starting the backend:

- Confirm the backend is reachable at the printed URLs.
- Verify the database initialization and demo seeding logs.
- Test the victim app:
  - Ensure SOS submission queues when offline.
  - Confirm background sync occurs when connectivity returns.
- Test the volunteer dashboard:
  - Confirm live feed updates and heatmap overlays.
  - Validate priority sorting and volunteer registration.

**Section sources**
- [backend/main.py](file://backend/main.py)
- [backend/database.py](file://backend/database.py)
- [backend/seed.py](file://backend/seed.py)
- [frontend/victim-app/index.html](file://frontend/victim-app/index.html)
- [frontend/volunteer-dashboard/index.html](file://frontend/volunteer-dashboard/index.html)

## Troubleshooting Guide
Common issues and resolutions:

- Python not found
  - Cause: Missing Python 3.11+
  - Resolution: Install Python 3.11+ and rerun the start script.

- Virtual environment creation failures
  - Cause: Missing venv module or permissions
  - Resolution: Ensure Python’s venv module is available and rerun the script.

- Port conflicts
  - Cause: Port 8000 or 5432 already in use
  - Resolution: Stop conflicting services or adjust ports in configuration.

- Database connectivity
  - Cause: Incorrect DATABASE_URL or missing asyncpg
  - Resolution: Set DATABASE_URL to a valid PostgreSQL URL, add asyncpg to requirements.txt, and rebuild.

- Twilio integration
  - Cause: Missing or invalid credentials
  - Resolution: Add Twilio credentials to .env and configure the webhook URL in the Twilio console.

- HTTPS warnings on local networks
  - Cause: Self-signed or missing certificates
  - Resolution: Accept the browser warning when accessing via IP on local networks.

**Section sources**
- [start.sh](file://start.sh)
- [backend/config.py](file://backend/config.py)
- [backend/requirements.txt](file://backend/requirements.txt)
- [README.md](file://README.md)

## Conclusion
You now have the essentials to set up ResQnet locally, configure the environment, run the backend in either Python or Docker mode, and explore the victim app and volunteer dashboard. Use the demo mode to understand SOS workflows and offline-first capabilities, and consult the troubleshooting guide for common setup issues.