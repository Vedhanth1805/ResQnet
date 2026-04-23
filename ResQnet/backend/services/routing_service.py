"""
Routing Service — OSRM (Open Source Routing Machine) integration for optimal path calculation.
Provides turn-by-turn directions, ETA calculations, and route polylines for volunteer navigation.
"""

import logging
from typing import Optional
from dataclasses import dataclass
import httpx
import polyline

from config import OSRM_BASE_URL, OSRM_PROFILE

logger = logging.getLogger(__name__)


@dataclass
class RouteResult:
    """Result of a route calculation."""
    distance_meters: int
    duration_seconds: int
    polyline: str  # Encoded polyline for map display
    geometry: list[dict]  # Decoded geometry as list of {lat, lon}
    steps: list[dict]  # Turn-by-turn directions


async def calculate_route(
    origin_lat: float,
    origin_lon: float,
    dest_lat: float,
    dest_lon: float,
    profile: str = None
) -> Optional[RouteResult]:
    """
    Calculate optimal route between two points using OSRM.
    
    Args:
        origin_lat: Starting latitude
        origin_lon: Starting longitude
        dest_lat: Destination latitude
        dest_lon: Destination longitude
        profile: Routing profile (driving, walking, cycling)
    
    Returns:
        RouteResult with distance, duration, polyline, and steps
    """
    profile = profile or OSRM_PROFILE
    
    # OSRM API endpoint
    url = (
        f"{OSRM_BASE_URL}/route/v1/{profile}/"
        f"{origin_lon},{origin_lat};{dest_lon},{dest_lat}"
        f"?overview=full&geometries=polyline&steps=true"
    )
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, timeout=10)
            data = resp.json()
            
            if data.get("code") != "Ok" or not data.get("routes"):
                logger.warning(f"OSRM routing failed: {data.get('message', 'Unknown error')}")
                return None
            
            route = data["routes"][0]
            legs = route["legs"][0]
            
            # Extract turn-by-turn steps
            steps = []
            for step in legs.get("steps", []):
                steps.append({
                    "instruction": step.get("name", "Continue"),
                    "distance": step.get("distance", 0),
                    "duration": step.get("duration", 0),
                    "maneuver": step.get("maneuver", {}).get("type", "straight"),
                })
            
            # Decode polyline to geometry
            encoded_polyline = route.get("geometry", "")
            decoded_points = polyline.decode(encoded_polyline) if encoded_polyline else []
            geometry = [{"lat": lat, "lon": lon} for lat, lon in decoded_points]
            
            return RouteResult(
                distance_meters=int(route.get("distance", 0)),
                duration_seconds=int(route.get("duration", 0)),
                polyline=encoded_polyline,
                geometry=geometry,
                steps=steps
            )
            
    except Exception as e:
        logger.error(f"Route calculation error: {e}")
        return None


async def calculate_eta(
    origin_lat: float,
    origin_lon: float,
    dest_lat: float,
    dest_lon: float,
    profile: str = None
) -> Optional[int]:
    """
    Calculate estimated time of arrival in seconds.
    
    Returns:
        ETA in seconds, or None if calculation fails
    """
    route = await calculate_route(origin_lat, origin_lon, dest_lat, dest_lon, profile)
    return route.duration_seconds if route else None


def format_eta(seconds: int) -> str:
    """Format ETA seconds into human-readable string."""
    if seconds < 60:
        return "< 1 min"
    elif seconds < 3600:
        minutes = seconds // 60
        return f"{minutes} min"
    else:
        hours = seconds // 3600
        minutes = (seconds % 3600) // 60
        if minutes == 0:
            return f"{hours} hr"
        return f"{hours} hr {minutes} min"


def format_distance(meters: int) -> str:
    """Format distance meters into human-readable string."""
    if meters < 1000:
        return f"{meters} m"
    else:
        km = meters / 1000
        return f"{km:.1f} km"


async def get_nearest_road_point(lat: float, lon: float) -> Optional[tuple[float, float]]:
    """
    Snap a GPS coordinate to the nearest road using OSRM nearest service.
    
    Returns:
        (lat, lon) snapped to nearest road, or None if fails
    """
    url = f"{OSRM_BASE_URL}/nearest/v1/driving/{lon},{lat}?number=1"
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, timeout=5)
            data = resp.json()
            
            if data.get("code") == "Ok" and data.get("waypoints"):
                waypoint = data["waypoints"][0]
                location = waypoint.get("location", [lon, lat])
                return (location[1], location[0])  # Return as (lat, lon)
            
    except Exception as e:
        logger.error(f"Nearest road error: {e}")
    
    return None


async def calculate_route_with_waypoints(
    waypoints: list[tuple[float, float]],
    profile: str = None
) -> Optional[RouteResult]:
    """
    Calculate route through multiple waypoints.
    
    Args:
        waypoints: List of (lat, lon) tuples
        profile: Routing profile
    
    Returns:
        RouteResult or None
    """
    if len(waypoints) < 2:
        return None
    
    profile = profile or OSRM_PROFILE
    
    # Format coordinates for OSRM: lon,lat;lon,lat;...
    coords = ";".join([f"{lon},{lat}" for lat, lon in waypoints])
    
    url = (
        f"{OSRM_BASE_URL}/route/v1/{profile}/{coords}"
        f"?overview=full&geometries=polyline&steps=true"
    )
    
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(url, timeout=10)
            data = resp.json()
            
            if data.get("code") != "Ok" or not data.get("routes"):
                return None
            
            route = data["routes"][0]
            
            encoded_polyline = route.get("geometry", "")
            decoded_points = polyline.decode(encoded_polyline) if encoded_polyline else []
            geometry = [{"lat": lat, "lon": lon} for lat, lon in decoded_points]
            
            return RouteResult(
                distance_meters=int(route.get("distance", 0)),
                duration_seconds=int(route.get("duration", 0)),
                polyline=encoded_polyline,
                geometry=geometry,
                steps=[]  # Multi-waypoint routes don't have simple steps
            )
            
    except Exception as e:
        logger.error(f"Multi-waypoint route error: {e}")
        return None


def decode_polyline(encoded: str) -> list[dict]:
    """Decode an encoded polyline to list of {lat, lon} dicts."""
    if not encoded:
        return []
    try:
        points = polyline.decode(encoded)
        return [{"lat": lat, "lon": lon} for lat, lon in points]
    except Exception:
        return []


def encode_polyline(points: list[tuple[float, float]]) -> str:
    """Encode list of (lat, lon) tuples to polyline string."""
    try:
        return polyline.encode(points)
    except Exception:
        return ""
