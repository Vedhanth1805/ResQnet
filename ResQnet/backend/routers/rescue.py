"""
Rescue Router — Volunteer claims rescue tasks and updates mission status.
Includes duplicate prevention: each SOS can only be claimed once.
Supports live tracking with route calculation and ETA updates.
"""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from database import get_db
from models.rescue import RescueMission
from models.sos import SOSSignal
from models.volunteer import Volunteer
from routers.websocket_router import manager
from services import routing_service

router = APIRouter()


class RescueStatusUpdate(BaseModel):
    status: str   # en_route, on_scene, completed, aborted
    notes: Optional[str] = ""


@router.post("/claim/{sos_id}")
async def claim_rescue(
    sos_id: int,
    volunteer_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Volunteer claims an SOS rescue — prevents duplicate claims and calculates route."""
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")
    if sos.status in ("claimed", "resolved"):
        raise HTTPException(
            status_code=409,
            detail=f"SOS already {sos.status} by another rescuer. Duplicate prevention active."
        )

    volunteer = await db.get(Volunteer, volunteer_id)
    if not volunteer:
        raise HTTPException(status_code=404, detail="Volunteer not found")

    # Calculate route if volunteer has location
    route_polyline = None
    eta_seconds = None
    distance_meters = None
    
    if volunteer.latitude and volunteer.longitude:
        route = await routing_service.calculate_route(
            volunteer.latitude,
            volunteer.longitude,
            sos.latitude,
            sos.longitude
        )
        if route:
            route_polyline = route.polyline
            eta_seconds = route.duration_seconds
            distance_meters = route.distance_meters
            
            # Update SOS with route data
            sos.route_polyline = route_polyline
            sos.eta_seconds = eta_seconds
            sos.distance_meters = distance_meters

    # Mark SOS as claimed
    sos.status = "claimed"
    sos.volunteer_id = volunteer_id
    sos.updated_at = datetime.now(timezone.utc)

    # Mark volunteer as on mission
    volunteer.is_on_mission = True

    # Create rescue mission record with route data
    mission = RescueMission(
        sos_id=sos_id,
        volunteer_id=volunteer_id,
        status="en_route",
        route_polyline=route_polyline,
        eta_seconds=eta_seconds,
        distance_meters=distance_meters,
    )
    db.add(mission)
    await db.commit()
    await db.refresh(mission)

    # Broadcast with route data for victim tracking
    await manager.broadcast({
        "type": "sos_claimed",
        "data": {
            "sos_id": sos_id,
            "volunteer_id": volunteer_id,
            "volunteer_name": volunteer.name,
            "mission_id": mission.id,
            "route_polyline": route_polyline,
            "eta_seconds": eta_seconds,
            "distance_meters": distance_meters,
            "eta_formatted": routing_service.format_eta(eta_seconds) if eta_seconds else None,
        }
    })
    
    # Also send victim-specific update
    await manager.broadcast({
        "type": "victim_update",
        "sos_id": sos_id,
        "data": {
            "status": "claimed",
            "volunteer": volunteer.to_dict(),
            "route": {
                "polyline": route_polyline,
                "eta_seconds": eta_seconds,
                "distance_meters": distance_meters,
                "eta_formatted": routing_service.format_eta(eta_seconds) if eta_seconds else None,
            } if route_polyline else None,
        }
    })
    
    return mission.to_dict()


@router.patch("/{mission_id}/status")
async def update_mission_status(
    mission_id: int,
    update: RescueStatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    mission = await db.get(RescueMission, mission_id)
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")

    mission.status = update.status
    mission.notes = update.notes or ""

    if update.status in ("completed", "aborted"):
        mission.completed_at = datetime.now(timezone.utc)
        # Free up volunteer
        volunteer = await db.get(Volunteer, mission.volunteer_id)
        if volunteer:
            volunteer.is_on_mission = False
        # Resolve/reactivate SOS
        sos = await db.get(SOSSignal, mission.sos_id)
        if sos:
            sos.status = "resolved" if update.status == "completed" else "active"
            sos.updated_at = datetime.now(timezone.utc)

    await db.commit()

    await manager.broadcast({
        "type": "mission_update",
        "data": mission.to_dict()
    })
    return mission.to_dict()


@router.get("/active")
async def list_active_missions(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(RescueMission).where(
            RescueMission.status.in_(["en_route", "on_scene"])
        )
    )
    missions = result.scalars().all()
    return [m.to_dict() for m in missions]


@router.post("/{mission_id}/update-location")
async def update_mission_location(
    mission_id: int,
    latitude: float,
    longitude: float,
    heading: Optional[float] = None,
    speed: Optional[float] = None,
    db: AsyncSession = Depends(get_db),
):
    """
    Update volunteer location during active mission and recalculate ETA.
    Called by volunteer app periodically to provide live tracking.
    """
    mission = await db.get(RescueMission, mission_id)
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    
    if mission.status not in ("en_route", "on_scene"):
        raise HTTPException(status_code=400, detail="Mission not active")
    
    # Update volunteer location
    volunteer = await db.get(Volunteer, mission.volunteer_id)
    if volunteer:
        volunteer.latitude = latitude
        volunteer.longitude = longitude
        volunteer.heading = heading
        volunteer.speed = speed
        volunteer.last_seen = datetime.now(timezone.utc)
    
    # Recalculate route and ETA
    sos = await db.get(SOSSignal, mission.sos_id)
    if sos:
        route = await routing_service.calculate_route(
            latitude, longitude, sos.latitude, sos.longitude
        )
        if route:
            mission.route_polyline = route.polyline
            mission.eta_seconds = route.duration_seconds
            mission.distance_meters = route.distance_meters
            
            # Update SOS with latest data
            sos.route_polyline = route.polyline
            sos.eta_seconds = route.duration_seconds
            sos.distance_meters = route.distance_meters
            
            # Broadcast update to victim
            await manager.broadcast({
                "type": "victim_update",
                "sos_id": sos.id,
                "data": {
                    "status": mission.status,
                    "volunteer": volunteer.to_dict() if volunteer else None,
                    "route": {
                        "polyline": route.polyline,
                        "eta_seconds": route.duration_seconds,
                        "distance_meters": route.distance_meters,
                        "eta_formatted": routing_service.format_eta(route.duration_seconds),
                        "distance_formatted": routing_service.format_distance(route.distance_meters),
                    },
                }
            })
    
    await db.commit()
    return {
        "status": "updated",
        "mission": mission.to_dict(),
        "volunteer": volunteer.to_dict() if volunteer else None,
    }


@router.get("/mission/{mission_id}/route")
async def get_mission_route(
    mission_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get current route data for a mission (for victim tracking)."""
    mission = await db.get(RescueMission, mission_id)
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    
    volunteer = await db.get(Volunteer, mission.volunteer_id)
    sos = await db.get(SOSSignal, mission.sos_id)
    
    # Recalculate fresh route
    route_data = None
    if volunteer and volunteer.latitude and volunteer.longitude and sos:
        route = await routing_service.calculate_route(
            volunteer.latitude,
            volunteer.longitude,
            sos.latitude,
            sos.longitude
        )
        if route:
            route_data = {
                "polyline": route.polyline,
                "geometry": route.geometry,
                "eta_seconds": route.duration_seconds,
                "distance_meters": route.distance_meters,
                "eta_formatted": routing_service.format_eta(route.duration_seconds),
                "distance_formatted": routing_service.format_distance(route.distance_meters),
                "steps": route.steps,
            }
    
    return {
        "mission_id": mission_id,
        "sos_id": mission.sos_id,
        "volunteer": volunteer.to_dict() if volunteer else None,
        "route": route_data,
    }
