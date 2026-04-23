# 🛰️ ResQNet — Offline-First Disaster Response System

> An AI-powered, geospatial rescue coordination platform that works even when the internet fails.

---

## 🚀 Quick Start (Local)

```bash
# 1. Clone & enter project
cd ResQnet

# 2. Copy environment config
cp .env.example .env

# 3. One-command start
chmod +x start.sh && ./start.sh
```

Then open:
| Interface | URL |
|-----------|-----|
| 📱 Victim SOS App | http://localhost:8000/victim |
| 🗺️ Volunteer Dashboard | http://localhost:8000/dashboard |
| 📚 API Docs (Swagger) | http://localhost:8000/api/docs |
| 🔌 WebSocket | ws://localhost:8000/ws |

---

## 🏗️ Architecture

```
ResQnet/
├── backend/                  # FastAPI + SQLAlchemy + AI services
│   ├── main.py               # App entrypoint
│   ├── models/               # ORM models (SOS, Volunteer, Rescue)
│   ├── routers/              # API endpoints + WebSocket hub
│   └── services/             # AI: severity, priority, clustering, SMS
│
├── frontend/
│   ├── victim-app/           # Mobile PWA (offline-first)
│   └── volunteer-dashboard/  # Leaflet.js command center
│
└── docker-compose.yml        # PostgreSQL+PostGIS production stack
```

---

## 🧠 AI/ML Features

### Severity Classifier
- Multilingual keyword NLP (English, Hindi, Tamil, French, Arabic)
- Scores messages 1–5 with confidence
- Keywords: "dying/मर रहा/இறந்து" → critical(5)

### Priority Scoring Engine
```
Priority (0–100) = Severity(40pts) + TimDecay(25pts) + Proximity(25pts) + RiskZone(10pts)
```

### Heatmap Clustering
- DBSCAN spatial clustering on SOS coordinates
- Identifies hotspots for resource allocation

### Risk Zone Prediction
- Grid-density analysis of historical SOS signals
- Outputs bounding polygons with risk level

---

## 📡 API Reference

### SOS Endpoints
```
POST   /api/sos/              Submit SOS signal
GET    /api/sos/              List SOS (filter by status)
GET    /api/sos/{id}          Get SOS detail
PATCH  /api/sos/{id}/resolve  Resolve SOS
POST   /api/sos/sms-webhook   Twilio inbound SMS webhook
```

### Volunteer Endpoints
```
POST   /api/volunteer/register       Register volunteer
GET    /api/volunteer/               List active volunteers
PATCH  /api/volunteer/{id}/location  Update GPS
```

### Rescue Endpoints
```
POST   /api/rescue/claim/{sos_id}    Claim rescue (duplicate-safe)
PATCH  /api/rescue/{id}/status       Update mission status
GET    /api/rescue/active            Active missions
```

### Analytics Endpoints
```
GET    /api/analytics/heatmap        DBSCAN clusters + heatmap points
GET    /api/analytics/risk-zones     Predicted risk zone polygons
GET    /api/analytics/priority-list  Priority-sorted active SOS
```

### WebSocket
```
ws://localhost:8000/ws

Events emitted:
  new_sos       → New SOS signal received
  sos_claimed   → Volunteer claimed rescue
  sos_resolved  → Rescue completed
  volunteer_moved → Volunteer GPS updated
  dashboard_count → Connected dashboard count
```

---

## 📱 Victim App Features

| Feature | Status |
|---------|--------|
| One-tap SOS button | ✅ |
| Auto GPS capture | ✅ |
| Offline SOS queue (localStorage + SW) | ✅ |
| Background sync | ✅ |
| Voice trigger ("SOS" × 3) | ✅ |
| Multilingual UI (EN/HI/TA/FR/AR) | ✅ |
| SMS confirmation (Twilio) | ✅ (simulated) |
| Crowd Responder Mode | ✅ |
| PWA installable | ✅ |

---

## 🗺️ Dashboard Features

| Feature | Status |
|---------|--------|
| Live Leaflet map (dark tiles) | ✅ |
| Color-coded SOS pins (critical/high/medium/low) | ✅ |
| Heatmap overlay | ✅ |
| Risk zone polygons | ✅ |
| Real-time WebSocket updates | ✅ |
| One-click rescue claim | ✅ |
| Duplicate rescue prevention | ✅ |
| Volunteer registration + GPS tracking | ✅ |
| Google Maps navigation | ✅ |
| Priority-sorted SOS list | ✅ |

---

## 🌐 Offline Communication Strategy

```
Tier 1: Internet API (primary)
  └── FastAPI backend over HTTP/WebSocket

Tier 2: SMS Fallback
  └── Twilio webhook: "SOS <lat> <lon> <message>"
  └── Backend converts SMS to SOS signal

Tier 3: Service Worker Queue
  └── POSTs queued in localStorage + Cache API
  └── Background Sync flushes when online

Tier 4: Mesh Network (architecture)
  └── React Native + bluetooth-le (production extension)
  └── WiFi Direct peer relay
```

---

## 🐳 Production (Docker)

```bash
docker-compose up -d
```

Starts:
- **PostGIS** on port 5432
- **FastAPI backend** on port 8000

To use PostgreSQL instead of SQLite, update `.env`:
```
DATABASE_URL=postgresql+asyncpg://resqnet:resqnet_secret@localhost:5432/resqnet
```

Also add `asyncpg` to `requirements.txt`.

---

## 📲 SMS Integration (Twilio)

1. Get credentials at [twilio.com](https://twilio.com)
2. Add to `.env`:
```
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxx
TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
```
3. Set webhook URL in Twilio console:
   `https://your-server.com/api/sos/sms-webhook`
4. Victims can text: `SOS 13.0827 80.2707 Trapped in flood`

---

## 🔬 Demo Scenario

On first startup with `DEMO_MODE=true`, the system seeds:
- **20 realistic SOS signals** scattered across Chennai, India
- Messages in English, Hindi, and Tamil
- Mixed statuses: active, claimed, resolved
- **8 volunteers** with specialties: medical, search, fire, general
- Signals range from 0.1 to 8 hours old for realistic time decay

---

## 🛡️ Duplicate Rescue Prevention

```python
if sos.status in ("claimed", "resolved"):
    raise HTTPException(409, "Already claimed — duplicate prevention active")
```

Race condition safe: Database-level atomic update prevents two volunteers from claiming the same SOS simultaneously.

---

## 🌍 Multilingual Support

| Language | Code | Keywords Supported |
|----------|------|--------------------|
| English | en | Full severity vocabulary |
| Hindi | hi | मदद, बचाओ, फंसा, मर रहा |
| Tamil | ta | உதவி, காப்பாற்று, சிக்கி |
| French | fr | UI translated |
| Arabic | ar | UI translated + RTL layout |

---

## 📄 License

MIT License — Built for emergency response education and humanitarian use.
