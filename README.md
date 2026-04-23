# 🛰️ ResQNet — Offline-First Disaster Response System

ResQNet is a comprehensive, offline-first disaster response platform designed to bridge the gap between victims and rescue volunteers during emergencies. It features real-time SOS signaling, multilingual voice processing, and live geospatial tracking.

## 🌟 Key Features

- **Multilingual SOS Submission**: Victims can send SOS signals with voice recordings, which are automatically transcribed and translated.
- **Real-Time Volunteer Dashboard**: A central "Mission Control" for volunteers to monitor incoming incidents and coordinate rescues.
- **Live Geospatial Tracking**: Track victim locations in real-time to optimize rescue routes.
- **Offline-First PWA**: The victim application is designed as a Progressive Web App (PWA) to ensure functionality even with spotty connectivity.
- **Micro-Animations & Premium UI**: A modern, responsive design with a focus on usability during high-stress situations.

## 🛠️ Technical Stack

- **Backend**: Python (FastAPI), Uvicorn, SQLite
- **Frontend**: JavaScript, Vite, Vanilla CSS
- **Communication**: WebSockets for real-time updates
- **AI/ML**: OpenAI Whisper for voice-to-text processing (configurable)

## 🚀 Quick Start

### 📋 Prerequisites

- Python 3.11 or higher
- `git`

### 🔧 Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Vedhanth1805/ResQnet.git
   cd ResQnet
   ```

2. **Run the start script**:
   The provided `start.sh` script automates the environment setup, including virtual environment creation and dependency installation.
   ```bash
   chmod +x start.sh
   ./start.sh
   ```

### 📱 Accessing the Platform

- **Victim App**: `https://localhost:8000/victim`
- **Volunteer Dashboard**: `https://localhost:8000/dashboard`
- **API Documentation**: `https://localhost:8000/api/docs`

> [!IMPORTANT]
> When accessing the platform from a mobile device on a local network (e.g., `https://192.168.1.x:8000`), you will see a certificate warning. You **must** proceed (under Advanced) to allow microphone access for the voice SOS features.

## 📁 Project Structure

- `ResQnet/backend`: Python API and database logic.
- `ResQnet/frontend`: Source code for various dashboard and app components.
- `victim/` & `volunteer/`: Static frontend entry points.
- `start.sh`: Unified launcher and manager for the platform.

## 📄 License

This project is licensed under the MIT License.
