from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from database import Base


class RescueMission(Base):
    __tablename__ = "rescue_missions"

    id = Column(Integer, primary_key=True, index=True)
    sos_id = Column(Integer, ForeignKey("sos_signals.id"), nullable=False)
    volunteer_id = Column(Integer, ForeignKey("volunteers.id"), nullable=False)
    status = Column(String, default="en_route")   # en_route, on_scene, completed, aborted
    notes = Column(String, default="")
    claimed_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    # Route tracking fields
    route_polyline = Column(Text, nullable=True)       # Encoded polyline of route
    eta_seconds = Column(Integer, nullable=True)       # Estimated time of arrival in seconds
    distance_meters = Column(Integer, nullable=True)   # Distance to victim in meters

    sos_signal = relationship("SOSSignal", back_populates="rescue_missions")
    volunteer = relationship("Volunteer", back_populates="rescue_missions")

    def to_dict(self):
        return {
            "id": self.id,
            "sos_id": self.sos_id,
            "volunteer_id": self.volunteer_id,
            "status": self.status,
            "notes": self.notes,
            "claimed_at": self.claimed_at.isoformat() if self.claimed_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            # Route tracking fields
            "route_polyline": self.route_polyline,
            "eta_seconds": self.eta_seconds,
            "distance_meters": self.distance_meters,
        }
