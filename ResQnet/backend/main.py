import logging
import os
import socket
from contextlib import asynccontextmanager
from pathlib import Path

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from config import API_HOST, API_PORT, DEMO_MODE
from database import init_db
from routers import analytics as analytics_router
from routers import rescue as rescue_router
from routers import sos as sos_router
from routers import volunteer as volunteer_router
from routers import websocket_router

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(name)s - %(message)s")
logger = logging.getLogger("resqnet")

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"
VICTIM_APP_DIR = FRONTEND_DIR / "victim-app"
VICTIM_LITE_DIR = FRONTEND_DIR / "victim-lite"
VICTIM_TRACKER_DIR = FRONTEND_DIR / "victim-tracker"
VOLUNTEER_DASHBOARD_DIR = FRONTEND_DIR / "volunteer-dashboard"
MOBILE_DIR = FRONTEND_DIR / "mobile"
DASHBOARD_DIR = FRONTEND_DIR / "dashboard"
VICTIM_DASHBOARD_DIR = FRONTEND_DIR / "victim-dashboard"
LANDING_PAGE = FRONTEND_DIR / "landing" / "index.html"


def get_lan_ip() -> str:
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(("8.8.8.8", 80))
        lan_ip = sock.getsockname()[0]
        sock.close()
        return lan_ip
    except OSError:
        return "127.0.0.1"


@asynccontextmanager
async def lifespan(_: FastAPI):
    logger.info("ResQNet backend starting...")
    await init_db()
    logger.info("Database ready")

    if DEMO_MODE:
        try:
            from seed import seed_demo_data

            await seed_demo_data()
            logger.info("Demo data seeded")
        except Exception as exc:
            logger.warning(f"Demo seed skipped: {exc}")

    lan_ip = get_lan_ip()
    scheme = "http"  # Always HTTP for local development
    print(
        f"""
ResQNet server is running.
Victim mobile app:        {scheme}://{lan_ip}:{API_PORT}/mobile
Victim dashboard:         {scheme}://{lan_ip}:{API_PORT}/victim-dashboard
Volunteer dashboard:      {scheme}://{lan_ip}:{API_PORT}/dashboard
API docs:                 {scheme}://{lan_ip}:{API_PORT}/api/docs
"""
    )
    yield
    logger.info("ResQNet backend shutting down")


app = FastAPI(
    title="ResQNet API",
    description="Unified SOS backend for victim app and volunteer dashboard",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Core API routers
app.include_router(sos_router.router, prefix="/api/sos", tags=["SOS"])
app.include_router(volunteer_router.router, prefix="/api/volunteer", tags=["Volunteer"])
app.include_router(rescue_router.router, prefix="/api/rescue", tags=["Rescue"])
app.include_router(analytics_router.router, prefix="/api/analytics", tags=["Analytics"])
app.include_router(websocket_router.router)

# Frontend mount points
if MOBILE_DIR.exists():
    app.mount("/mobile", StaticFiles(directory=str(MOBILE_DIR), html=True), name="mobile")
if DASHBOARD_DIR.exists():
    app.mount("/dashboard", StaticFiles(directory=str(DASHBOARD_DIR), html=True), name="dashboard")
if VICTIM_TRACKER_DIR.exists():
    app.mount("/victim-tracker", StaticFiles(directory=str(VICTIM_TRACKER_DIR), html=True), name="victim-tracker")
if VOLUNTEER_DASHBOARD_DIR.exists():
    app.mount("/mission", StaticFiles(directory=str(VOLUNTEER_DASHBOARD_DIR), html=True), name="mission")
if VICTIM_APP_DIR.exists():
    app.mount("/victim", StaticFiles(directory=str(VICTIM_APP_DIR), html=True), name="victim")
if VICTIM_DASHBOARD_DIR.exists():
    app.mount("/victim-dashboard", StaticFiles(directory=str(VICTIM_DASHBOARD_DIR), html=True), name="victim-dashboard")

@app.get("/")
async def root():
    if DASHBOARD_DIR.exists():
        return RedirectResponse(url="/dashboard/")
    if VOLUNTEER_DASHBOARD_DIR.exists():
        return RedirectResponse(url="/mission/")
    if VICTIM_APP_DIR.exists():
        return RedirectResponse(url="/victim/")
    if MOBILE_DIR.exists():
        return RedirectResponse(url="/mobile/")
    return {"status": "ok", "message": "ResQNet backend online"}


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    ssl_kwargs = {}
    use_ssl = os.environ.get("USE_SSL", "false").lower() == "true"
    if use_ssl and Path("cert.pem").exists() and Path("key.pem").exists():
        ssl_kwargs = {"ssl_keyfile": "key.pem", "ssl_certfile": "cert.pem"}
    uvicorn.run("main:app", host=API_HOST, port=API_PORT, reload=False, log_level="info", **ssl_kwargs)
