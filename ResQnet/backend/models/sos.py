from datetime import datetime
from sqlalchemy import Column, Integer, Float, String, DateTime, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship

from database import Base


class SOSSignal(Base):
    __tablename__ = "sos_signals"

    id = Column(Integer, primary_key=True, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    message = Column(String, default="")
    severity = Column(Integer, default=3)          # 1=low, 3=medium, 5=critical
    severity_label = Column(String, default="medium")
    status = Column(String, default="active")      # active, claimed, resolved
    language = Column(String, default="en")
    phone = Column(String, nullable=True)
    priority_score = Column(Float, default=0.0)
    is_crowd_reported = Column(Boolean, default=False)
    is_auto_triggered = Column(Boolean, default=False)

    # Voice SOS — base64 audio + live caption transcript
    voice_note_b64 = Column(Text, nullable=True)       # base64 encoded audio (WebM/OGG)
    voice_transcript = Column(Text, nullable=True)     # text transcribed on victim's device (original language)
    voice_transcript_en = Column(Text, nullable=True)  # English translation of the transcript
    detected_language = Column(String, nullable=True)  # E.g. "telugu", "tamil", "hi"

    # Volunteer who claimed this SOS (legacy field maintained for simplicity)
    volunteer_id = Column(Integer, ForeignKey("volunteers.id"), nullable=True)

    # For Module 11: Rescue Team Size
    required_volunteers = Column(Integer, default=2)
    assigned_volunteers = Column(Integer, default=0)

    # Route tracking fields (for victim to see volunteer approaching)
    route_polyline = Column(Text, nullable=True)       # Encoded polyline of route
    eta_seconds = Column(Integer, nullable=True)       # Estimated time of arrival in seconds
    distance_meters = Column(Integer, nullable=True)   # Distance to victim in meters

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    volunteer = relationship("Volunteer", back_populates="claimed_sos")
    rescue_missions = relationship("RescueMission", back_populates="sos_signal")

    def to_dict(self):
        return {
            "id": self.id,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "message": self.message,
            "severity": self.severity,
            "severity_label": self.severity_label,
            "status": self.status,
            "language": self.language,
            "phone": self.phone,
            "priority_score": round(self.priority_score, 2),
            "is_crowd_reported": self.is_crowd_reported,
            "is_auto_triggered": self.is_auto_triggered,
            "volunteer_id": self.volunteer_id,
            "required_volunteers": self.required_volunteers,
            "assigned_volunteers": self.assigned_volunteers,
            # Voice SOS fields
            "voice_note_b64": self.voice_note_b64,
            "voice_transcript": self.voice_transcript,
            "voice_transcript_en": self.voice_transcript_en,
            "detected_language": self.detected_language,
            # Boolean flags for quick UI checks (avoid sending full b64 in list)
            "has_voice": bool(self.voice_note_b64),
            # Route tracking fields
            "route_polyline": self.route_polyline,
            "eta_seconds": self.eta_seconds,
            "distance_meters": self.distance_meters,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }

    def to_dict_slim(self):
        """List view — omit large voice blob, keep transcript + flags."""
        d = self.to_dict()
        d["voice_note_b64"] = None  # don't send in list, only on detail
        return d
