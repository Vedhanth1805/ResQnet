"""
Severity AI — Keyword & rule-based NLP severity classifier.
Returns a severity score (1-5) and confidence for a given SOS message.

In production, swap classify() with a fine-tuned BERT/distilBERT model.
"""

import re
from dataclasses import dataclass
from typing import Optional


@dataclass
class SeverityResult:
    score: int          # 1 (low) → 5 (critical)
    label: str          # "low", "medium", "high", "critical"
    confidence: float   # 0.0 → 1.0
    keywords_found: list[str]


# ──────────────────────────────────────────────────────────────────────────────
# Keyword banks per severity tier
# ──────────────────────────────────────────────────────────────────────────────

CRITICAL_KEYWORDS = [
    "dying", "dead", "unconscious", "not breathing", "cardiac",
    "heart attack", "stroke", "bleeding heavily", "severe bleeding",
    "crushed", "buried", "cannot move", "paralyzed", "fire",
    "explosion", "drowning", "hypothermia", "critical",
    # Hindi
    "मर", "मर रहा", "बेहोश", "जल रहा", "दिल का दौरा",
    # Tamil
    "இறந்து", "மயக்கம்", "மூச்சு", "தீ",
    # Telugu
    "చనిపోతున్న", "ప్రమాదకరం", "మంట", "గుండెపోటు",
    # Kannada
    "ಸಾಯುತ್ತಿದೆ", "ಪ್ರಜ್ಞೆ", "ಬೆಂಕಿ", "ಹೃದಯಾಘಾತ",
    # Malayalam
    "മരിക്കുന്നു", "ബോധരഹിതം", "തീ", "ഹൃദയാഘാതം",
]

HIGH_KEYWORDS = [
    "trapped", "injured", "broken", "fracture", "cannot breathe",
    "chest pain", "serious", "urgent", "alone", "no water",
    "no food", "collapsed building", "flood", "landslide",
    # Hindi
    "फंसा", "चोटिल", "टूटा", "बाढ़", "इमारत",
    # Tamil
    "சிக்கி", "காயம்", "வெள்ளம்", "கட்டிடம்",
    # Telugu
    "చిక్కుకున్న", "గాయం", "వరద", "భవనం",
    # Kannada
    "ಸಿಲುಕಿದೆ", "ಗಾಯ", "ಪ್ರವಾಹ", "ಕಟ್ಟಡ",
    # Malayalam
    "കുടുങ്ങി", "പരിക്ക്", "വെള്ളപ്പൊക്കം", "കെട്ടിടം",
]

MEDIUM_KEYWORDS = [
    "help", "stuck", "need assistance", "stranded", "lost",
    "minor injury", "exhausted", "scared", "cold", "wet",
    "please help", "rescue", "SOS",
    # Hindi
    "मदद", "बचाओ", "खोया", "थका",
    # Tamil
    "உதவி", "காப்பாற்று", "இழந்தது", "சோர்வு",
    # Telugu
    "సహాయం", "రక్షించండి", "కోల్పోయింది", "అలసిపోయింది",
    # Kannada
    "ಸಹಾಯ", "ರಕ್ಷಿಸಿ", "ಕಳೆದುಹೋಗಿದೆ", "ದಣಿವು",
    # Malayalam
    "സഹായം", "രക്ഷിക്കുക", "നഷ്ടപ്പെട്ടു", "അലസത",
]

LOW_KEYWORDS = [
    "okay", "fine", "small cut", "mild", "not urgent",
    "precaution", "check on me", "just in case",
    # Hindi
    "ठीक", "छोटी", "सावधानी",
    # Tamil
    "சரி", "சிறிய", "கவனம்",
    # Telugu
    "బాగుంది", "చిన్న", "జాగ్రత్త",
    # Kannada
    "ಸರಿ", "ಚಿಕ್ಕ", "ಎಚ್ಚರಿಕೆ",
    # Malayalam
    "ശരി", "ചെറിയ", "ജാഗ്രത",
]


def _normalize(text: str) -> str:
    return text.lower().strip()


def _count_matches(text: str, keywords: list[str]) -> tuple[int, list[str]]:
    found = []
    for kw in keywords:
        if kw.lower() in text:
            found.append(kw)
    return len(found), found


def classify(message: Optional[str]) -> SeverityResult:
    """Classify SOS message severity."""
    if not message or message.strip() == "":
        return SeverityResult(
            score=3,
            label="medium",
            confidence=0.4,
            keywords_found=[],
        )

    text = _normalize(message)

    critical_count, critical_found = _count_matches(text, CRITICAL_KEYWORDS)
    high_count, high_found = _count_matches(text, HIGH_KEYWORDS)
    medium_count, medium_found = _count_matches(text, MEDIUM_KEYWORDS)
    low_count, low_found = _count_matches(text, LOW_KEYWORDS)

    # Exclamation marks boost severity
    exclamation_boost = min(text.count("!") * 0.1, 0.3)

    # ALL CAPS signals urgency
    caps_boost = 0.2 if message.isupper() and len(message) > 3 else 0.0

    if critical_count > 0:
        confidence = min(0.6 + critical_count * 0.1 + exclamation_boost + caps_boost, 1.0)
        return SeverityResult(5, "critical", confidence, critical_found)
    elif high_count > 0:
        confidence = min(0.55 + high_count * 0.08 + exclamation_boost + caps_boost, 0.95)
        return SeverityResult(4, "high", confidence, high_found)
    elif medium_count > 0:
        confidence = min(0.5 + medium_count * 0.06 + exclamation_boost, 0.85)
        return SeverityResult(3, "medium", confidence, medium_found)
    elif low_count > 0:
        return SeverityResult(2, "low", 0.6, low_found)
    else:
        # Unknown message — default to medium for safety
        return SeverityResult(3, "medium", 0.3, [])


SEVERITY_COLORS = {
    "critical": "#ff1744",
    "high": "#ff6d00",
    "medium": "#ffd600",
    "low": "#69f0ae",
}

SEVERITY_LABELS = {1: "low", 2: "low", 3: "medium", 4: "high", 5: "critical"}
