#!/bin/bash
# ============================================================
# ResQNet Quick Start Script
# ============================================================
set -e

echo ""
echo "🛰️  ResQNet — Offline-First Disaster Response System"
echo "======================================================"
echo ""

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/backend" && pwd)"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Copy .env if not exists
if [ ! -f "$ROOT_DIR/.env" ]; then
  echo "📋 Creating .env from .env.example..."
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
fi

# Check Python
if ! command -v python3 &>/dev/null; then
  echo "❌ python3 not found. Please install Python 3.11+"
  exit 1
fi

# Set up venv if needed
if [ ! -d "$BACKEND_DIR/.venv" ]; then
  echo "🔧 Creating Python virtual environment..."
  python3 -m venv "$BACKEND_DIR/.venv"
fi

source "$BACKEND_DIR/.venv/bin/activate"

# Install dependencies
echo "📦 Installing Python dependencies..."
pip install --quiet --upgrade pip
pip install --quiet -r "$BACKEND_DIR/requirements.txt"

echo ""
echo "✅ Dependencies installed"
echo ""
echo "🚀 Starting ResQNet backend securely on HTTPS"
echo "   📱 Victim App:          https://localhost:8000/victim"
echo "   🗺️  Volunteer Dashboard: https://localhost:8000/dashboard"
echo "   📚 API Documentation:   https://localhost:8000/api/docs"
echo "   🔌 WebSocket:           wss://localhost:8000/ws"
echo ""
echo "⚠️  NOTE: When accessing on your mobile phone via IP (e.g. https://10.9...), your browser will say 'Not Secure'."
echo "   You MUST click 'Advanced' > 'Proceed to 10.9...' to access the site. This is normal for local networks and is required for the microphone to work."
echo ""
echo "Press Ctrl+C to stop"
echo ""

cd "$BACKEND_DIR"
python main.py
