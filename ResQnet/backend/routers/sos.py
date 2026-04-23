"""
SOS Router — Submit, query, and manage SOS signals.
Integrates severity AI, priority engine, SMS service, WebSocket broadcast, and routing.
"""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Form, BackgroundTasks
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import httpx
import urllib.parse

from database import get_db
from models.sos import SOSSignal
from models.volunteer import Volunteer
from models.rescue import RescueMission
from routers.websocket_router import manager
from services import severity_ai, priority_engine, sms_service, routing_service, voice_ai

router = APIRouter()

def estimate_team_size(msg: str) -> int:
    if not msg:
        return 2
    text = msg.lower()
    if any(k in text for k in ["injured", "bleeding", "collapsed"]):
        return 5
    if any(k in text for k in ["flood", "water", "trapped"]):
        return 4
    if any(k in text for k in ["family", "children", "multiple"]):
        return 3
    return 2


# ──────────────────────────────────────────────────────────────────────────────
# Schemas
# ──────────────────────────────────────────────────────────────────────────────

class SOSCreate(BaseModel):
    latitude: float
    longitude: float
    message: Optional[str] = ""
    language: str = "en"
    phone: Optional[str] = None
    is_crowd_reported: bool = False
    is_auto_triggered: bool = False
    voice_note_b64: Optional[str] = None      # base64 audio from victim app
    voice_transcript: Optional[str] = None   # speech-to-text captured on device (original language)
    voice_transcript_en: Optional[str] = None # English translation of the transcript


class SOSResolve(BaseModel):
    reason: Optional[str] = "resolved"


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

async def _get_volunteers_as_dicts(db: AsyncSession) -> list[dict]:
    result = await db.execute(select(Volunteer).where(Volunteer.is_active == True))
    vols = result.scalars().all()
    return [v.to_dict() for v in vols]

async def translate_sos_background(sos_id: int):
    # Obtain a fresh DB session for the background task
    from database import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(SOSSignal).where(SOSSignal.id == sos_id))
        sos = result.scalars().first()
        source_text = (sos.voice_transcript or sos.message or "").strip()
        if not sos or not source_text or sos.voice_transcript_en:
            return
            
        try:
            # Perform translation with Autodetect
            res = await voice_ai.translate_to_english(source_text)
            if res["translated"]:
                sos.voice_transcript_en = res["translated"]
                sos.detected_language = res["detected"]
                sos.required_volunteers = estimate_team_size(res["translated"])
                await db.commit()
                await db.refresh(sos)
                
                # Broadcast update with real data wrapper
                await manager.broadcast({
                    "type": "sos_update",
                    "data": {"sos": sos.to_dict_slim()}
                })
        except Exception as e:
            print(f"Background translation failed: {e}")

# ──────────────────────────────────────────────────────────────────────────────
# Endpoints
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/")
async def submit_sos(data: SOSCreate, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    """Submit an SOS signal — AI classifies severity, scores priority, broadcasts via WS."""

    # 1. Classify severity from message text (we will re-evaluate later if we get a voice translation)
    sev_result = severity_ai.classify(data.message)

    # Voice Processing (MANDATORY FIX: Trigger AI Processing Immediately)
    if data.voice_note_b64:
        print("Audio received")
        res = await voice_ai.process_voice(data.voice_note_b64)
        print("Transcription done")
        print("Translation done")
        print(f"Result: {res['translated_text']}")
        
        data.voice_transcript = res["original_text"]
        data.voice_transcript_en = res["translated_text"]
        if res["detected_language"] and res["detected_language"] != "unknown":
            data.language = res["detected_language"]
        
        # If no explicit message, populate it from translated audio text so severity engine works
        if not data.message and data.voice_transcript_en:
            data.message = data.voice_transcript_en
            # Re-evaluate severity now that we have English text
            sev_result = severity_ai.classify(data.message)

    # 2. Create SOS record
    sos = SOSSignal(
        latitude=data.latitude,
        longitude=data.longitude,
        message=data.message or "",
        severity=sev_result.score,
        severity_label=sev_result.label,
        language=data.language,
        phone=data.phone,
        is_crowd_reported=data.is_crowd_reported,
        is_auto_triggered=data.is_auto_triggered,
        voice_note_b64=data.voice_note_b64,
        voice_transcript=data.voice_transcript,
        voice_transcript_en=data.voice_transcript_en,
        detected_language=data.language,
        status="active",
        required_volunteers=estimate_team_size(data.message or ""),
        assigned_volunteers=0,
    )
    db.add(sos)
    await db.commit()
    await db.refresh(sos)

    # 3. Score priority using current volunteers
    volunteers = await _get_volunteers_as_dicts(db)
    sos.priority_score = priority_engine.calculate(
        sos_lat=sos.latitude,
        sos_lon=sos.longitude,
        severity=sos.severity,
        created_at=sos.created_at,
        volunteers=volunteers,
    )
    await db.commit()
    await db.refresh(sos)

    # Build the required response envelope (MANDATORY FIX)
    response_payload = sos.to_dict()
    response_payload["original_message"] = sos.voice_transcript or sos.message
    response_payload["translated_message"] = sos.voice_transcript_en or sos.message
    # Note: "language" is already present from .to_dict() mapped to detected_language

    # 4. Broadcast to all dashboards
    await manager.broadcast({
        "type": "new_sos",
        "data": response_payload,
    })

    # 5. SMS confirmation to victim (if phone provided)
    if data.phone:
        sms_service.send_sos_confirmation(data.phone, data.latitude, data.longitude, sos.id)

    return response_payload

@router.patch("/{sos_id}/required-update")
async def update_required_volunteers(sos_id: int, count: int, db: AsyncSession = Depends(get_db)):
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")
    sos.required_volunteers = count
    await db.commit()
    await db.refresh(sos)
    await manager.broadcast({"type": "sos_update", "data": {"sos": sos.to_dict_slim()}})
    return {"status": "updated"}


@router.get("/")
async def list_sos(
    status: Optional[str] = Query(None, description="Filter by status: active, claimed, resolved"),
    limit: int = Query(100, le=500),
    db: AsyncSession = Depends(get_db),
):
    """List SOS signals, optionally filtered by status, sorted by priority."""
    query = select(SOSSignal)
    if status:
        query = query.where(SOSSignal.status == status)
    query = query.order_by(SOSSignal.priority_score.desc()).limit(limit)
    result = await db.execute(query)
    signals = result.scalars().all()
    return [s.to_dict_slim() for s in signals]


@router.get("/stats")
async def sos_stats(db: AsyncSession = Depends(get_db)):
    """Quick counts for dashboard header."""
    total_q = await db.execute(select(func.count(SOSSignal.id)))
    active_q = await db.execute(select(func.count(SOSSignal.id)).where(SOSSignal.status == "active"))
    claimed_q = await db.execute(select(func.count(SOSSignal.id)).where(SOSSignal.status == "claimed"))
    resolved_q = await db.execute(select(func.count(SOSSignal.id)).where(SOSSignal.status == "resolved"))
    vol_q = await db.execute(select(func.count(Volunteer.id)).where(Volunteer.is_active == True))
    return {
        "total": total_q.scalar(),
        "active": active_q.scalar(),
        "claimed": claimed_q.scalar(),
        "resolved": resolved_q.scalar(),
        "volunteers": vol_q.scalar(),
    }


@router.get("/{sos_id}")
async def get_sos(sos_id: int, db: AsyncSession = Depends(get_db)):
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")
    return sos.to_dict()


@router.post("/{sos_id}/translate")
async def translate_sos_to_english(sos_id: int, db: AsyncSession = Depends(get_db)):
    """
    Manual translate endpoint for volunteer dashboard.
    Translates original transcript/message to English and persists result.
    """
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")

    source_text = (sos.voice_transcript or sos.message or "").strip()
    if not source_text:
        return {"ok": True, "translated_text": "", "message": "No text available to translate"}

    # Ignore the client language flag and force Autodetect
    # This solves the issue where users type/speak native languages but leave the mobile app set to English.
    translated = None
    try:
        async with httpx.AsyncClient() as client:
            url = (
                f"https://api.mymemory.translated.net/get?"
                f"q={urllib.parse.quote(source_text[:500])}&langpair=Autodetect|en"
            )
            resp = await client.get(url, timeout=10)
            data = resp.json()
            translated = data.get("responseData", {}).get("translatedText")
            
            # MyMemory sometimes returns an unhelpful error message if it is already English or invalid
            if translated and "PLEASE SELECT TWO DISTINCT LANGUAGES" in translated.upper():
                translated = source_text
    except Exception:
        translated = None

    if not translated:
        # Fallback to the original text smoothly instead of throwing 502
        translated = source_text

    sos.voice_transcript_en = translated
    await db.commit()
    await db.refresh(sos)
    await manager.broadcast({"type": "sos_update", "sos": sos.to_dict_slim()})
    return {"ok": True, "translated_text": translated, "language": "autodetected"}


@router.get("/{sos_id}/tracking")
async def get_sos_tracking(sos_id: int, db: AsyncSession = Depends(get_db)):
    """
    Victim tracking endpoint: returns claim status, assigned volunteer live GPS,
    route polyline, and ETA (like Swiggy delivery tracking).
    """
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")

    volunteer = None
    mission = None
    route_data = None
    
    if sos.volunteer_id:
        volunteer = await db.get(Volunteer, sos.volunteer_id)
        
        # Get active mission for this SOS
        result = await db.execute(
            select(RescueMission).where(
                RescueMission.sos_id == sos_id,
                RescueMission.status.in_(["en_route", "on_scene"])
            )
        )
        mission = result.scalars().first()
        
        # Calculate real-time route and ETA if volunteer has location
        if volunteer and volunteer.latitude and volunteer.longitude:
            route = await routing_service.calculate_route(
                volunteer.latitude,
                volunteer.longitude,
                sos.latitude,
                sos.longitude
            )
            if route:
                route_data = {
                    "polyline": route.polyline,
                    "distance_meters": route.distance_meters,
                    "duration_seconds": route.duration_seconds,
                    "eta_formatted": routing_service.format_eta(route.duration_seconds),
                    "distance_formatted": routing_service.format_distance(route.distance_meters),
                }
                
                # Update SOS with latest route data
                sos.route_polyline = route.polyline
                sos.eta_seconds = route.duration_seconds
                sos.distance_meters = route.distance_meters
                await db.commit()

    return {
        "sos_id": sos.id,
        "status": sos.status,
        "victim_location": {"latitude": sos.latitude, "longitude": sos.longitude},
        "volunteer": volunteer.to_dict() if volunteer else None,
        "mission": mission.to_dict() if mission else None,
        "route": route_data,
        "eta_seconds": route_data["duration_seconds"] if route_data else sos.eta_seconds,
        "distance_meters": route_data["distance_meters"] if route_data else sos.distance_meters,
    }


@router.get("/{sos_id}/route")
async def get_sos_route(
    sos_id: int,
    volunteer_lat: float = Query(..., description="Current volunteer latitude"),
    volunteer_lon: float = Query(..., description="Current volunteer longitude"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get optimal route from volunteer to victim for navigation.
    Returns turn-by-turn directions and route polyline.
    """
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")
    
    route = await routing_service.calculate_route(
        volunteer_lat,
        volunteer_lon,
        sos.latitude,
        sos.longitude
    )
    
    if not route:
        raise HTTPException(status_code=503, detail="Routing service unavailable")
    
    return {
        "sos_id": sos_id,
        "origin": {"lat": volunteer_lat, "lon": volunteer_lon},
        "destination": {"lat": sos.latitude, "lon": sos.longitude},
        "distance_meters": route.distance_meters,
        "duration_seconds": route.duration_seconds,
        "distance_formatted": routing_service.format_distance(route.distance_meters),
        "eta_formatted": routing_service.format_eta(route.duration_seconds),
        "polyline": route.polyline,
        "geometry": route.geometry,
        "steps": route.steps,
    }


@router.patch("/{sos_id}/resolve")
async def resolve_sos(sos_id: int, db: AsyncSession = Depends(get_db)):
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")
    sos.status = "resolved"
    sos.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await manager.broadcast({"type": "sos_resolved", "data": {"sos_id": sos_id}})
    return {"status": "resolved"}

class LocationUpdate(BaseModel):
    latitude: float
    longitude: float

@router.patch("/{sos_id}/location")
async def update_sos_location(sos_id: int, loc: LocationUpdate, db: AsyncSession = Depends(get_db)):
    sos = await db.get(SOSSignal, sos_id)
    if not sos:
        raise HTTPException(status_code=404, detail="SOS not found")
    sos.latitude = loc.latitude
    sos.longitude = loc.longitude
    sos.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(sos)
    await manager.broadcast({"type": "sos_update", "data": {"sos": sos.to_dict()}})
    return {"status": "ok"}


@router.get("/sms/info")
async def sms_info():
    """Return Twilio number + SMS templates for the victim app to display."""
    return sms_service.get_sms_info()


@router.post("/sms-webhook")
async def sms_webhook(
    background_tasks: BackgroundTasks,
    Body: str = Form(default=""),
    From: str = Form(default=""),
    db: AsyncSession = Depends(get_db),
):
    """
    Twilio inbound SMS webhook.
    Parses SMS → creates SOS → broadcasts to dashboard → replies TwiML to victim.
    Twilio must POST to: https://your-server.com/api/sos/sms-webhook
    """
    logger_msg = f"Inbound SMS from {From}: {Body[:80]}"
    import logging; logging.getLogger("resqnet").info(logger_msg)

    parsed = sms_service.parse_incoming_sms(Body, From)
    if not parsed:
        # Not an SOS — politely ignore
        reply = sms_service.build_twiml_response(
            "ResQNet: Text SOS + your location to send a rescue signal. Example: SOS Chennai flood"
        )
        return Response(content=reply, media_type="application/xml")

    # Create SOS via the main submit flow
    sos_data = SOSCreate(**parsed)
    sos_dict = await submit_sos(sos_data, background_tasks, db)

    # Alert nearby active volunteers with phones via SMS too (critical/high only)
    if sos_dict.get("severity", 0) >= 4:
        result = await db.execute(
            select(Volunteer).where(
                Volunteer.is_active == True,
                Volunteer.phone != None,
                Volunteer.is_on_mission == False,
            ).limit(5)
        )
        nearby_vols = result.scalars().all()
        for vol in nearby_vols:
            sms_service.send_rescue_alert(
                volunteer_phone=vol.phone,
                sos_id=sos_dict["id"],
                sos_lat=sos_dict["latitude"],
                sos_lon=sos_dict["longitude"],
                severity=sos_dict["severity_label"],
                message=sos_dict.get("message", ""),
            )

    # Reply TwiML to the victim's phone via Twilio
    reply_msg = (
        f"SOS #{sos_dict['id']} RECEIVED - ResQNet\n"
        f"Rescuers alerted. Stay safe.\n"
        f"Priority: {sos_dict.get('priority_score', 0)}"
    )
    reply = sms_service.build_twiml_response(reply_msg)
    return Response(content=reply, media_type="application/xml")
