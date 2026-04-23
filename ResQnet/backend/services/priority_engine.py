"""
Priority Engine — Composite ML-style priority scoring for SOS signals.

Priority Score (0–100) = weighted combination of:
  - Severity  (0–40 pts)  : From NLP severity classifier
  - Time Decay(0–25 pts)  : Older SOS signals get higher urgency
  - Proximity (0–25 pts)  : SOS farther from ALL volunteers scores higher
  - Risk Zone (0–10 pts)  : Bonus if SOS is in a known high-risk area
"""

import math
from datetime import datetime, timezone
from typing import Optional


# ──────────────────────────────────────────────────────────────────────────────
# Haversine distance (km)
# ──────────────────────────────────────────────────────────────────────────────

def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return distance in kilometers between two GPS coordinates."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


# ──────────────────────────────────────────────────────────────────────────────
# Component scorers
# ──────────────────────────────────────────────────────────────────────────────

def _severity_score(severity: int) -> float:
    """Convert severity 1–5 to 0–40 points."""
    return ((severity - 1) / 4) * 40.0


def _time_decay_score(created_at: Optional[datetime]) -> float:
    """
    Older SOS = higher urgency. Caps at 25 pts after 2 hours.
    Score grows logarithmically.
    """
    if created_at is None:
        return 0.0
    now = datetime.now(timezone.utc)
    # Make created_at timezone-aware if naive
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    elapsed_minutes = max((now - created_at).total_seconds() / 60, 0)
    # log scale: 10 min → ~8 pts, 30 min → ~15 pts, 2 hr → 25 pts
    score = min(25.0 * math.log1p(elapsed_minutes / 10) / math.log1p(12), 25.0)
    return round(score, 2)


def _proximity_score(sos_lat: float, sos_lon: float, volunteers: list) -> float:
    """
    Distance to nearest AVAILABLE volunteer.
    If no volunteers → full 25 pts (worst case).
    If volunteer is <0.5 km → 0 pts.
    """
    if not volunteers:
        return 25.0

    available = [
        v for v in volunteers
        if v.get("is_active") and not v.get("is_on_mission")
        and v.get("latitude") and v.get("longitude")
    ]

    if not available:
        return 25.0

    min_dist = min(
        haversine(sos_lat, sos_lon, v["latitude"], v["longitude"])
        for v in available
    )

    # Scale: 0 km → 0 pts, 10 km+ → 25 pts
    score = min(25.0 * (min_dist / 10.0), 25.0)
    return round(score, 2)


def _risk_zone_score(lat: float, lon: float, risk_zones: Optional[list] = None) -> float:
    """Bonus points if SOS is inside a known risk polygon (simplified point-in-box check)."""
    if not risk_zones:
        return 0.0
    for zone in risk_zones:
        if (zone["lat_min"] <= lat <= zone["lat_max"] and
                zone["lon_min"] <= lon <= zone["lon_max"]):
            return zone.get("bonus", 10.0)
    return 0.0


# ──────────────────────────────────────────────────────────────────────────────
# Main entry point
# ──────────────────────────────────────────────────────────────────────────────

def calculate(
    sos_lat: float,
    sos_lon: float,
    severity: int,
    created_at: Optional[datetime],
    volunteers: list,
    risk_zones: Optional[list] = None,
) -> float:
    """
    Compute composite priority score (0–100).
    Higher = more urgent.
    """
    s = _severity_score(severity)
    t = _time_decay_score(created_at)
    p = _proximity_score(sos_lat, sos_lon, volunteers)
    r = _risk_zone_score(sos_lat, sos_lon, risk_zones)

    total = s + t + p + r
    return round(min(total, 100.0), 2)


def get_urgency_label(score: float) -> str:
    if score >= 70:
        return "critical"
    elif score >= 45:
        return "high"
    elif score >= 25:
        return "medium"
    return "low"
