from datetime import datetime
from sqlalchemy import Column, Integer, Float, String, DateTime, Boolean
from sqlalchemy.orm import relationship

from database import Base


class Volunteer(Base):
    __tablename__ = "volunteers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    phone = Column(String, nullable=True)
    specialty = Column(String, default="general")  # general, medical, search, fire
    is_active = Column(Boolean, default=True)
    is_on_mission = Column(Boolean, default=False)
    
    # Navigation/tracking fields
    heading = Column(Float, nullable=True)  # Direction in degrees (0-360)
    speed = Column(Float, nullable=True)    # Speed in km/h
    
    registered_at = Column(DateTime, default=datetime.utcnow)
    last_seen = Column(DateTime, default=datetime.utcnow)

    claimed_sos = relationship("SOSSignal", back_populates="volunteer")
    rescue_missions = relationship("RescueMission", back_populates="volunteer")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "phone": self.phone,
            "specialty": self.specialty,
            "is_active": self.is_active,
            "is_on_mission": self.is_on_mission,
            "heading": self.heading,
            "speed": self.speed,
            "registered_at": self.registered_at.isoformat() if self.registered_at else None,
            "last_seen": self.last_seen.isoformat() if self.last_seen else None,
        }
