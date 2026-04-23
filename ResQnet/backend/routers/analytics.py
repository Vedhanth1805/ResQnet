"""
Analytics Router — Heatmap clusters, risk zones, system statistics, and routing analytics.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import Optional

from database import get_db
from models.sos import SOSSignal
from models.volunteer import Volunteer
from models.rescue import RescueMission
from services import clustering, routing_service

router = APIRouter()


@router.get("/heatmap")
async def get_heatmap(db: AsyncSession = Depends(get_db)):
    """Return clustered SOS data for Leaflet heatmap overlay."""
    result = await db.execute(
        select(SOSSignal).where(SOSSignal.status.in_(["active", "claimed"]))
    )
    signals = result.scalars().all()
    sos_list = [s.to_dict() for s in signals]
    clustered = clustering.cluster_sos_signals(sos_list)
    return clustered


@router.get("/risk-zones")
async def get_risk_zones(db: AsyncSession = Depends(get_db)):
    """Return predicted risk zone polygons from historical SOS density."""
    result = await db.execute(select(SOSSignal))
    signals = result.scalars().all()
    sos_list = [s.to_dict() for s in signals]
    zones = clustering.get_risk_zones(sos_list)
    return {"zones": zones}


@router.get("/priority-list")
async def get_priority_sorted(db: AsyncSession = Depends(get_db)):
    """Return active SOS signals sorted by priority score (highest first)."""
    result = await db.execute(
        select(SOSSignal)
        .where(SOSSignal.status == "active")
        .order_by(SOSSignal.priority_score.desc())
        .limit(50)
    )
    signals = result.scalars().all()
    return [s.to_dict() for s in signals]


@router.get("/route")
async def calculate_optimal_route(
    origin_lat: float = Query(..., description="Origin latitude"),
    origin_lon: float = Query(..., description="Origin longitude"),
    dest_lat: float = Query(..., description="Destination latitude"),
    dest_lon: float = Query(..., description="Destination longitude"),
    profile: str = Query("driving", description="Routing profile (driving, walking, cycling)"),
):
    """Calculate optimal route between two points using OSRM."""
    route = await routing_service.calculate_route(
        origin_lat, origin_lon, dest_lat, dest_lon, profile
    )
    
    if not route:
        return {"error": "Unable to calculate route"}
    
    return {
        "distance_meters": route.distance_meters,
        "duration_seconds": route.duration_seconds,
        "distance_formatted": routing_service.format_distance(route.distance_meters),
        "eta_formatted": routing_service.format_eta(route.duration_seconds),
        "polyline": route.polyline,
        "geometry": route.geometry,
        "steps": route.steps,
    }


@router.get("/coverage")
async def get_volunteer_coverage(db: AsyncSession = Depends(get_db)):
    """Return volunteer coverage analysis."""
    # Get active volunteers
    result = await db.execute(
        select(Volunteer).where(Volunteer.is_active == True)
    )
    volunteers = result.scalars().all()
    
    # Get active SOS signals
    sos_result = await db.execute(
        select(SOSSignal).where(SOSSignal.status == "active")
    )
    sos_signals = sos_result.scalars().all()
    
    # Calculate coverage metrics
    total_volunteers = len(volunteers)
    available_volunteers = sum(1 for v in volunteers if not v.is_on_mission)
    on_mission = total_volunteers - available_volunteers
    
    # Calculate average response distance
    total_distance = 0
    covered_sos = 0
    
    for sos in sos_signals:
        if sos.distance_meters:
            total_distance += sos.distance_meters
            covered_sos += 1
    
    avg_response_distance = total_distance / covered_sos if covered_sos > 0 else None
    
    return {
        "total_volunteers": total_volunteers,
        "available_volunteers": available_volunteers,
        "on_mission": on_mission,
        "active_sos": len(sos_signals),
        "avg_response_distance_meters": avg_response_distance,
        "avg_response_distance_formatted": (
            routing_service.format_distance(avg_response_distance) 
            if avg_response_distance else None
        ),
    }


@router.get("/stats")
async def get_system_stats(db: AsyncSession = Depends(get_db)):
    """Return comprehensive system statistics."""
    # SOS counts by status
    total_sos = await db.execute(select(func.count(SOSSignal.id)))
    active_sos = await db.execute(
        select(func.count(SOSSignal.id)).where(SOSSignal.status == "active")
    )
    claimed_sos = await db.execute(
        select(func.count(SOSSignal.id)).where(SOSSignal.status == "claimed")
    )
    resolved_sos = await db.execute(
        select(func.count(SOSSignal.id)).where(SOSSignal.status == "resolved")
    )
    
    # Volunteer counts
    total_volunteers = await db.execute(select(func.count(Volunteer.id)))
    active_volunteers = await db.execute(
        select(func.count(Volunteer.id)).where(Volunteer.is_active == True)
    )
    
    # Mission counts
    total_missions = await db.execute(select(func.count(RescueMission.id)))
    active_missions = await db.execute(
        select(func.count(RescueMission.id)).where(
            RescueMission.status.in_(["en_route", "on_scene"])
        )
    )
    
    return {
        "sos": {
            "total": total_sos.scalar(),
            "active": active_sos.scalar(),
            "claimed": claimed_sos.scalar(),
            "resolved": resolved_sos.scalar(),
        },
        "volunteers": {
            "total": total_volunteers.scalar(),
            "active": active_volunteers.scalar(),
        },
        "missions": {
            "total": total_missions.scalar(),
            "active": active_missions.scalar(),
        },
    }
