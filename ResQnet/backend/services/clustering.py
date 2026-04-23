"""
Clustering Service — DBSCAN-based spatial clustering for heatmap generation.
Groups nearby SOS signals into clusters to avoid map clutter and highlight
hotspots of activity.
"""

import math
from typing import Optional

try:
    import numpy as np
    from sklearn.cluster import DBSCAN
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


def haversine_matrix(coords: list[tuple[float, float]]) -> list[list[float]]:
    """Compute pairwise haversine distances (in km)."""
    n = len(coords)
    R = 6371.0
    matrix = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            lat1, lon1 = math.radians(coords[i][0]), math.radians(coords[i][1])
            lat2, lon2 = math.radians(coords[j][0]), math.radians(coords[j][1])
            dlat, dlon = lat2 - lat1, lon2 - lon1
            a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
            d = R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
            matrix[i][j] = d
            matrix[j][i] = d
    return matrix


def cluster_sos_signals(
    sos_list: list[dict],
    eps_km: float = 1.0,
    min_samples: int = 2,
) -> dict:
    """
    Cluster SOS signals using DBSCAN.

    Args:
        sos_list: List of SOS dicts with 'latitude', 'longitude', 'severity'
        eps_km:   Neighborhood radius in km
        min_samples: Minimum points to form a cluster

    Returns:
        dict with:
          - clusters: list of {center_lat, center_lon, count, avg_severity, ids}
          - noise:    list of individual SOS not in any cluster
          - heatmap:  list of {lat, lon, intensity} for leaflet.heat
    """
    if not sos_list:
        return {"clusters": [], "noise": [], "heatmap": []}

    coords = [(s["latitude"], s["longitude"]) for s in sos_list]

    if not SKLEARN_AVAILABLE or len(sos_list) < 2:
        # Fallback: treat each signal as its own "cluster"
        heatmap = [
            {
                "lat": s["latitude"],
                "lon": s["longitude"],
                "intensity": s.get("severity", 3) / 5.0,
            }
            for s in sos_list
        ]
        return {"clusters": [], "noise": sos_list, "heatmap": heatmap}

    import numpy as np

    coords_rad = np.radians(np.array(coords))
    eps_rad = eps_km / 6371.0  # convert km to radians

    db = DBSCAN(
        eps=eps_rad,
        min_samples=min_samples,
        algorithm="ball_tree",
        metric="haversine",
    ).fit(coords_rad)

    labels = db.labels_
    unique_labels = set(labels)

    clusters = []
    noise = []

    for label in unique_labels:
        members_idx = [i for i, l in enumerate(labels) if l == label]
        members = [sos_list[i] for i in members_idx]

        if label == -1:
            noise.extend(members)
            continue

        lats = [m["latitude"] for m in members]
        lons = [m["longitude"] for m in members]
        severities = [m.get("severity", 3) for m in members]

        clusters.append({
            "cluster_id": int(label),
            "center_lat": sum(lats) / len(lats),
            "center_lon": sum(lons) / len(lons),
            "count": len(members),
            "avg_severity": round(sum(severities) / len(severities), 2),
            "max_severity": max(severities),
            "ids": [m["id"] for m in members],
        })

    # Build heatmap data (each SOS point weighted by severity)
    heatmap = [
        {
            "lat": s["latitude"],
            "lon": s["longitude"],
            "intensity": s.get("severity", 3) / 5.0,
        }
        for s in sos_list
    ]

    return {"clusters": clusters, "noise": noise, "heatmap": heatmap}


def get_risk_zones(sos_list: list[dict], grid_size: float = 0.05) -> list[dict]:
    """
    Predict risk zones by aggregating SOS density on a geographic grid.
    Returns bounding boxes with risk level for overlay rendering.
    """
    if not sos_list:
        return []

    grid: dict[tuple, list] = {}
    for s in sos_list:
        cell = (
            round(s["latitude"] / grid_size) * grid_size,
            round(s["longitude"] / grid_size) * grid_size,
        )
        if cell not in grid:
            grid[cell] = []
        grid[cell].append(s.get("severity", 3))

    zones = []
    for (clat, clon), severities in grid.items():
        density = len(severities)
        avg_sev = sum(severities) / density
        risk_score = density * avg_sev
        if density >= 2:
            risk_level = "critical" if risk_score >= 15 else "high" if risk_score >= 8 else "medium"
            zones.append({
                "lat": clat,
                "lon": clon,
                "lat_min": clat - grid_size / 2,
                "lat_max": clat + grid_size / 2,
                "lon_min": clon - grid_size / 2,
                "lon_max": clon + grid_size / 2,
                "risk_level": risk_level,
                "density": density,
                "avg_severity": round(avg_sev, 2),
                "risk_score": round(risk_score, 2),
            })

    zones.sort(key=lambda z: z["risk_score"], reverse=True)
    return zones
