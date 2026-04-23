"""
Volunteer Router — Register volunteers, update GPS, find nearby ones,
proxy OSRM routes, and broadcast ETA to victim screens.
"""

import math
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from database import get_db
from models.volunteer import Volunteer
from models.sos import SOSSignal
from routers.websocket_router import manager

router = APIRouter()


# ──────────────────────────────────────────────────────────────────────────────
# Schemas
# ──────────────────────────────────────────────────────────────────────────────

class VolunteerCreate(BaseModel):
    name: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    phone: Optional[str] = None
    specialty: str = "general"


class LocationUpdate(BaseModel):
    latitude: float
    longitude: float
    sos_id: Optional[int] = None      # if on a mission, used to broadcast ETA to victim
    heading: Optional[float] = None
    speed: Optional[float] = None


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance in kilometres."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (math.sin(dlat / 2) ** 2
         + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2)
    return R * 2 * math.asin(math.sqrt(a))


# ──────────────────────────────────────────────────────────────────────────────
# Endpoints
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/register")
async def register_volunteer(data: VolunteerCreate, db: AsyncSession = Depends(get_db)):
    vol = Volunteer(
        name=data.name,
        latitude=data.latitude,
        longitude=data.longitude,
        phone=data.phone,
        specialty=data.specialty,
        is_active=True,
        is_on_mission=False,
    )
    db.add(vol)
    await db.commit()
    await db.refresh(vol)
    await manager.broadcast({"type": "volunteer_joined", "data": vol.to_dict()})
    return vol.to_dict()


@router.get("/all-locations")
async def all_volunteer_locations(db: AsyncSession = Depends(get_db)):
    """Return all active volunteers that have a known GPS position."""
    result = await db.execute(
        select(Volunteer).where(
            Volunteer.is_active == True,
            Volunteer.latitude.isnot(None),
            Volunteer.longitude.isnot(None),
        )
    )
    vols = result.scalars().all()
    return [
        {
            "id": v.id,
            "name": v.name,
            "latitude": v.latitude,
            "longitude": v.longitude,
            "is_on_mission": v.is_on_mission,
            "specialty": v.specialty,
            "last_seen": v.last_seen.isoformat() if v.last_seen else None,
        }
        for v in vols
    ]


@router.get("/route/osrm")
async def get_osrm_route(
    vol_lat: float = Query(...),
    vol_lng: float = Query(...),
    vic_lat: float = Query(...),
    vic_lng: float = Query(...),
):
    """
    Proxy to OSRM public API.
    Returns: geojson geometry, turn-by-turn steps, total distance (m), duration (s).
    """
    url = (
        f"http://router.project-osrm.org/route/v1/driving/"
        f"{vol_lng},{vol_lat};{vic_lng},{vic_lat}"
        f"?overview=full&geometries=geojson&steps=true"
    )
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            data = resp.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"OSRM error: {exc}")

    if data.get("code") != "Ok" or not data.get("routes"):
        raise HTTPException(status_code=404, detail="No route found")

    route = data["routes"][0]
    leg = route["legs"][0]

    steps = []
    for step in leg.get("steps", []):
        maneuver = step.get("maneuver", {})
        steps.append({
            "instruction": step.get("name", ""),
            "maneuver_type": maneuver.get("type", ""),
            "maneuver_modifier": maneuver.get("modifier", ""),
            "distance": round(step.get("distance", 0)),   # metres
            "duration": round(step.get("duration", 0)),   # seconds
        })

    return {
        "geometry": route["geometry"],          # GeoJSON LineString
        "distance_m": round(route["distance"]),
        "duration_s": round(route["duration"]),
        "steps": steps,
    }


@router.get("/")
async def list_volunteers(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Volunteer).where(Volunteer.is_active == True))
    vols = result.scalars().all()
    return [v.to_dict() for v in vols]


@router.get("/{volunteer_id}")
async def get_volunteer(volunteer_id: int, db: AsyncSession = Depends(get_db)):
    vol = await db.get(Volunteer, volunteer_id)
    if not vol:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    return vol.to_dict()


@router.post("/{volunteer_id}/location")
async def update_location_post(
    volunteer_id: int,
    data: LocationUpdate,
    db: AsyncSession = Depends(get_db),
):
    """
    Update volunteer GPS position. If sos_id is provided,
    calculates distance + ETA and broadcasts to victim WebSocket channel.
    """
    vol = await db.get(Volunteer, volunteer_id)
    if not vol:
        raise HTTPException(status_code=404, detail="Volunteer not found")

    vol.latitude = data.latitude
    vol.longitude = data.longitude
    if data.heading is not None:
        vol.heading = data.heading
    if data.speed is not None:
        vol.speed = data.speed
    vol.last_seen = datetime.now(timezone.utc)
    await db.commit()

    broadcast_payload: dict = {
        "type": "volunteer_moved",
        "volunteer_id": volunteer_id,
        "lat": data.latitude,
        "lng": data.longitude,
        "sos_id": data.sos_id,
    }

    # ETA push to victim if on a mission
    if data.sos_id:
        sos = await db.get(SOSSignal, data.sos_id)
        if sos and sos.latitude and sos.longitude:
            dist_km = haversine_km(data.latitude, data.longitude, sos.latitude, sos.longitude)
            eta_minutes = round((dist_km / 35) * 60, 1)
            broadcast_payload["distance_km"] = round(dist_km, 2)
            broadcast_payload["eta_minutes"] = eta_minutes

            await manager.broadcast_to_sos_subscribers(data.sos_id, {
                "type": "volunteer_eta",
                "sos_id": data.sos_id,
                "volunteer_id": volunteer_id,
                "volunteer_name": vol.name,
                "distance_km": round(dist_km, 2),
                "eta_minutes": eta_minutes,
            })

    await manager.broadcast(broadcast_payload)
    return {"status": "updated", **broadcast_payload}


@router.patch("/{volunteer_id}/location")
async def update_location_patch(
    volunteer_id: int,
    data: LocationUpdate,
    db: AsyncSession = Depends(get_db),
):
    """PATCH alias — delegates to POST handler."""
    return await update_location_post(volunteer_id, data, db)


@router.patch("/{volunteer_id}/status")
async def update_status(
    volunteer_id: int,
    is_active: bool,
    db: AsyncSession = Depends(get_db),
):
    vol = await db.get(Volunteer, volunteer_id)
    if not vol:
        raise HTTPException(status_code=404, detail="Volunteer not found")
    vol.is_active = is_active
    await db.commit()
    return {"status": "updated"}
