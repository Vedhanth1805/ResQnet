<p align="center">
  <img src="assets/banner.png" alt="ResQNet Banner" width="100%">
</p>

# 🛰️ ResQNet — Global Offline-First Disaster Response Platform

ResQNet is a high-performance, offline-first disaster response systems designed to bridge the critical communication gap between victims and rescue teams during emergencies. Built with resilience and speed in mind, it provides real-time situational awareness even in the most challenging environments.

## 🌟 Key Features

- **Multilingual SOS Submission**: One-tap SOS with voice recording including automatic transcription and multi-language translation.
- **Mission Control Dashboard**: A premium, real-time command center for volunteers with live incident feeds and priority triaging.
- **Live Geospatial Tracking**: High-precision tracking of victims and rescue assets on an interactive map.
- **Offline-First PWA**: Progressive Web App architecture ensures the victim application remains functional without a stable internet connection.
- **Glassmorphism UI**: A cutting-edge, high-contrast design optimized for visibility and ease of use in high-stress situations.

## 🏗️ Architecture Overview

```mermaid
graph TD
    A[Victim Mobile App / PWA] -->|WebSocket/REST| B[ResQNet Backend]
    C[Volunteer Dashboard] -->|WebSocket/REST| B
    B --> D[(SQLite Database)]
    B --> E[OpenAI Whisper Service]
    E -->|Transcriptions| B
    B -->|Real-time Alerts| C
```

## 🛠️ Technical Stack

- **Core**: Python 3.11+, FastAPI, WebSockets
- **Frontend**: Vite, JavaScript (ES6+), Vanilla CSS (Custom Design System)
- **Data**: SQLite, SQLAlchemy
- **Deployment**: Local networking via `start.sh` with automated venv management

## 🚀 Quick Start

Ensure you have Python 3.11+ installed.

```bash
# Clone the project
git clone https://github.com/Vedhanth1805/ResQnet.git
cd ResQnet

# Launch the platform
chmod +x start.sh
./start.sh
```

### 📱 Mobile Access

ResQNet is designed for cross-device synchronization. Access the victim app on your mobile phone by navigating to:
`https://<YOUR_LOCAL_IP>:8000/victim`

> [!TIP]
> Use the IP address shown in the terminal after running `./start.sh`.

## 🗺️ Roadmap

- [ ] **AI-Powered Triaging**: Automated incident prioritization based on SOS content analysis.
- [ ] **Mesh Networking**: Peer-to-peer communication between victim devices when cellular towers are down.
- [ ] **Drone Integration**: Automated drone dispatching to SOS coordinates for initial reconnaissance.
- [ ] **Satellite Sync**: Low-bandwidth synchronization with global emergency satellite networks.

## 🤝 Contributing

We welcome contributions! Please see our [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on how to get started.

## ⚖️ License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
