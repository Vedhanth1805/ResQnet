"""
SMS Service — Twilio integration for SOS confirmations and alerts.
Falls back to simulation mode when credentials are not set.

Inbound SMS formats supported:
  SOS 13.08 80.27 Trapped in flood     ← with GPS
  SOS Chennai flood trapped building    ← city name (geocoded)
  HELP                                  ← bare keyword (uses Chennai default)
  मदद Chennai                            ← Hindi keyword
  உதவி Chennai                           ← Tamil keyword
"""

import logging
import re
from typing import Optional

from config import TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER

logger = logging.getLogger(__name__)

_twilio_client = None
SIMULATION_MODE = True

# ── City → lat/lon table (Tamil Nadu + major Indian cities) ──────────────────
CITY_COORDS: dict = {
    "chennai": (13.0827, 80.2707),
    "madurai": (9.9252, 78.1198),
    "coimbatore": (11.0168, 76.9558),
    "trichy": (10.7905, 78.7047),
    "tiruchirappalli": (10.7905, 78.7047),
    "salem": (11.6643, 78.1460),
    "vellore": (12.9165, 79.1325),
    "tirunelveli": (8.7139, 77.7567),
    "thanjavur": (10.7870, 79.1378),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "bangalore": (12.9716, 77.5946),
    "bengaluru": (12.9716, 77.5946),
    "hyderabad": (17.3850, 78.4867),
    "kolkata": (22.5726, 88.3639),
    "ahmedabad": (23.0225, 72.5714),
    "pune": (18.5204, 73.8567),
}

SOS_KEYWORDS = {
    "en": ["sos", "help", "mayday", "rescue", "emergency", "trapped", "dying", "flood", "fire", "earthquake"],
    "hi": ["मदद", "बचाओ", "खतरा", "आपातकाल", "सहायता", "बाढ़", "आग"],
    "ta": ["உதவி", "காப்பாற்று", "அவசரம்", "ஆபத்து", "வெள்ளம்", "தீ"],
    "te": ["సహాయం", "రక్షించండి", "అత్యవసర", "ప్రమాదం", "వరద", "మంట"],
    "kn": ["ಸಹಾಯ", "ರಕ್ಷಿಸಿ", "ತುರ್ತು", "ಅಪಾಯ", "ಪ್ರವಾಹ", "ಬೆಂಕಿ"],
    "ml": ["സഹായം", "രക്ഷിക്കുക", "അടിയന്തര", "അപകടം", "വെള്ളപ്പൊക്കം", "തീ"],
}


def _get_client():
    global _twilio_client, SIMULATION_MODE
    if _twilio_client:
        return _twilio_client
    if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN:
        try:
            from twilio.rest import Client
            _twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
            SIMULATION_MODE = False
            logger.info("✅ Twilio SMS client initialized")
        except Exception as e:
            logger.warning(f"Twilio init failed: {e} — simulation mode active")
    else:
        logger.info("📵 Twilio credentials not set — SMS simulation mode")
    return _twilio_client


def build_twiml_response(reply_text: str) -> str:
    """Build a TwiML XML response Twilio sends back as SMS reply to victim."""
    safe = reply_text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Message>{safe}</Message>
</Response>"""


def send_sms(to: str, body: str) -> bool:
    """Low-level SMS send with simulation fallback."""
    client = _get_client()
    if SIMULATION_MODE or not client:
        logger.info(f"[SIM-SMS] → {to}: {body}")
        return True
    try:
        client.messages.create(body=body, from_=TWILIO_PHONE_NUMBER, to=to)
        logger.info(f"SMS sent to {to}")
        return True
    except Exception as e:
        logger.error(f"SMS failed to {to}: {e}")
        return False


def send_sos_confirmation(phone: str, lat: float, lon: float, sos_id: int) -> bool:
    """Send SMS confirmation back to the victim after their SOS is received."""
    msg = (
        f"SOS #{sos_id} RECEIVED - ResQNet\n"
        f"Rescuers have been alerted. Stay safe & stay put.\n"
        f"Location: {lat:.4f},{lon:.4f}\n"
        f"Reply STOP to cancel."
    )
    return send_sms(phone, msg)


def send_rescue_alert(volunteer_phone: str, sos_id: int, sos_lat: float,
                      sos_lon: float, severity: str, message: str = "") -> bool:
    """Alert a volunteer by SMS about a critical nearby SOS."""
    maps_link = f"maps.google.com/?q={sos_lat},{sos_lon}"
    msg = (
        f"[ResQNet] {severity.upper()} SOS #{sos_id}\n"
        f"{(message[:60] + '...') if message else 'GPS SOS'}\n"
        f"Navigate: {maps_link}\n"
        f"Open dashboard to claim rescue."
    )
    return send_sms(volunteer_phone, msg)


def _detect_language(body: str) -> str:
    for lang, keywords in SOS_KEYWORDS.items():
        if lang == "en":
            continue
        for kw in keywords:
            if kw in body:
                return lang
    return "en"


def _extract_coords_from_text(body: str) -> Optional[tuple]:
    """Try to extract lat/lon pair from body text."""
    pattern = r"(-?\d{1,3}\.\d{2,6})[,\s]+(-?\d{1,3}\.\d{2,6})"
    match = re.search(pattern, body)
    if match:
        try:
            lat, lon = float(match.group(1)), float(match.group(2))
            if -90 <= lat <= 90 and -180 <= lon <= 180:
                return lat, lon
        except ValueError:
            pass
    return None


def _extract_city_coords(body: str) -> Optional[tuple]:
    """Look for a known city name in the message and return its coordinates."""
    body_lower = body.lower()
    for city, coords in CITY_COORDS.items():
        if city in body_lower:
            return coords
    return None


def _is_sos_message(body: str) -> bool:
    """Check if SMS body contains any SOS keyword in any language."""
    body_lower = body.lower().strip()
    all_kw = [k for lang_kws in SOS_KEYWORDS.values() for k in lang_kws]
    return any(kw in body_lower for kw in all_kw)


def parse_incoming_sms(body: str, from_phone: str) -> Optional[dict]:
    """
    Parse inbound Twilio SMS into an SOS data dict.

    Supported formats:
      SOS 13.08 80.27 Trapped in flood       -> GPS + message
      SOS Chennai flood, 3rd floor trapped   -> city geocoded + message
      मदद Chennai                             -> multilingual
      SOS                                    -> bare SOS (Chennai default)
    Returns None if message is not SOS-related.
    """
    body = body.strip()
    if not body or not _is_sos_message(body):
        return None

    lang = _detect_language(body)

    # Try explicit GPS first
    coords = _extract_coords_from_text(body)
    if not coords:
        coords = _extract_city_coords(body)
    if not coords:
        # Default to Chennai if completely unknown
        coords = CITY_COORDS["chennai"]
        logger.info("parse_incoming_sms: no location found, defaulting to Chennai")

    lat, lon = coords

    # Extract human message (strip SOS keyword + coords)
    clean = re.sub(r"(?i)\b(sos|help|mayday|rescue)\b", "", body)
    clean = re.sub(r"-?\d{1,3}\.\d{2,6}", "", clean)
    clean = re.sub(r"\s+", " ", clean).strip(" ,.")
    message = clean if len(clean) > 2 else "SMS SOS — no details"

    return {
        "latitude": lat,
        "longitude": lon,
        "message": message,
        "phone": from_phone,
        "language": lang,
        "is_crowd_reported": False,
        "is_auto_triggered": False,
    }


def get_sms_info() -> dict:
    """Return SMS contact info and templates for display in the victim app."""
    number = TWILIO_PHONE_NUMBER if TWILIO_PHONE_NUMBER else "DEMO-NUMBER (set in .env)"
    return {
        "number": number,
        "simulation_mode": SIMULATION_MODE,
        "templates": [
            {"label": "English + GPS", "text": "SOS 13.0827 80.2707 Trapped, need help"},
            {"label": "English + city", "text": "SOS Chennai flood trapped 3rd floor"},
            {"label": "Hindi", "text": "मदद Chennai बाढ़ में फंसा हूँ"},
            {"label": "Tamil", "text": "உதவி Chennai வெள்ளம் சிக்கியுள்ளேன்"},
            {"label": "Telugu", "text": "సహాయం Chennai వరదలో చిక్కుకున్నాను"},
            {"label": "Kannada", "text": "ಸಹಾಯ Bangalore ಪ್ರವಾಹದಲ್ಲಿ ಸಿಲುಕಿದ್ದೇನೆ"},
            {"label": "Malayalam", "text": "സഹായം Kochi വെള്ളപ്പൊക്കത്തിൽ കുടുങ്ങി"},
            {"label": "Bare SOS", "text": "SOS"},
        ],
        "instructions": [
            "Text the number below from ANY mobile — no internet needed",
            "Include your city name so rescuers know where to find you",
            "Add GPS coordinates for precision location",
            "You will get an SMS reply confirming your SOS was received",
            "Works in English, Hindi, Tamil, Telugu, Kannada, Malayalam",
        ],
    }
