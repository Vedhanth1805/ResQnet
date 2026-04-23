"""
Seed Script — Populates ResQNet database with realistic demo data.
Simulates a disaster scenario in Chennai, India (geospatial hotspot).
"""

import random
import asyncio
from datetime import datetime, timezone, timedelta

from database import AsyncSessionLocal, init_db
from models.sos import SOSSignal
from models.volunteer import Volunteer
from models.rescue import RescueMission
from services import severity_ai, priority_engine


# Chennai, India disaster scenario center
BASE_LAT = 13.0827
BASE_LON = 80.2707

DEMO_MESSAGES = [
    ("HELP! Building collapsed, 4 people trapped under rubble!", "en"),
    ("I am bleeding badly, cannot move, ground floor apartment", "en"),
    ("मदद! बाढ़ में फंसा हूं, ऊपरी मंजिल पर हूं", "hi"),
    ("Elderly woman unconscious, no pulse, send ambulance", "en"),
    ("உதவி! வீடு தீ பிடித்துள்ளது, குழந்தைகள் உள்ளே இருக்கிறார்கள்", "ta"),
    ("Trapped in car, flood water rising rapidly", "en"),
    ("Multiple injuries, 10 people stranded on rooftop", "en"),
    ("Child missing in flood, last seen near main road", "en"),
    ("Diabetic patient needs insulin, no access to medical", "en"),
    ("SOS — road completely blocked, 50 families isolated", "en"),
    ("Need food and water, 3 days without supplies", "en"),
    ("फंसे हैं, बाहर निकल नहीं सकते", "hi"),
    ("Gas leak in building, strong smell, people evacuating", "en"),
    ("Heart attack victim, CPR in progress, need paramedic NOW", "en"),
    ("Bridge damaged, 200+ people stranded, no food", "en"),
    ("Please help, baby born prematurely, no doctor nearby", "en"),
    ("Snake bite, person unconscious, remote village", "en"),
    ("School building collapsed, children inside!", "en"),
    ("Elderly couple, 72 and 68, cannot walk, first floor flooded", "en"),
    ("Landslide blocked road, 3 vehicles stuck with passengers", "en"),
]

VOLUNTEER_NAMES = [
    ("Arjun Kumar", "medical", 13.0850, 80.2720),
    ("Priya Sharma", "search", 13.0780, 80.2680),
    ("Raj Patel", "general", 13.0900, 80.2750),
    ("Meena Nair", "medical", 13.0760, 80.2730),
    ("Karthik Subramanian", "fire", 13.0830, 80.2690),
    ("Deepa Reddy", "search", 13.0810, 80.2740),
    ("Mohammed Ali", "general", 13.0870, 80.2710),
    ("Sunita Singh", "medical", 13.0790, 80.2760),
]


async def seed_demo_data():
    from sqlalchemy import select, func
    async with AsyncSessionLocal() as db:
        # Check if already seeded
        count = await db.execute(select(func.count(SOSSignal.id)))
        if count.scalar() > 0:
            return  # Already seeded

        # ── Add volunteers ──────────────────────────────────────────────────
        volunteers = []
        for name, specialty, lat, lon in VOLUNTEER_NAMES:
            vol = Volunteer(
                name=name,
                latitude=lat,
                longitude=lon,
                specialty=specialty,
                is_active=True,
                is_on_mission=False,
                phone=f"+91{random.randint(7000000000, 9999999999)}",
            )
            db.add(vol)
        await db.commit()

        result = await db.execute(select(Volunteer))
        volunteers = [v.to_dict() for v in result.scalars().all()]

        # ── Add SOS signals ────────────────────────────────────────────────
        sos_objects = []
        for i, (msg, lang) in enumerate(DEMO_MESSAGES):
            # Scatter around Chennai with random offset (±0.03° ≈ ±3.3 km)
            lat = BASE_LAT + random.uniform(-0.04, 0.04)
            lon = BASE_LON + random.uniform(-0.04, 0.04)
            hours_ago = random.uniform(0.1, 8.0)
            created = datetime.now(timezone.utc) - timedelta(hours=hours_ago)

            sev = severity_ai.classify(msg)

            # Assign varied statuses
            if i < 3:
                status = "resolved"
            elif i < 7:
                status = "claimed"
            else:
                status = "active"

            sos = SOSSignal(
                latitude=lat,
                longitude=lon,
                message=msg,
                severity=sev.score,
                severity_label=sev.label,
                language=lang,
                status=status,
                created_at=created,
                updated_at=created,
                is_crowd_reported=(i % 4 == 0),
                priority_score=priority_engine.calculate(
                    sos_lat=lat,
                    sos_lon=lon,
                    severity=sev.score,
                    created_at=created,
                    volunteers=volunteers,
                ),
            )

            # Link claimed SOS to a volunteer
            if status == "claimed" and volunteers:
                sos.volunteer_id = volunteers[i % len(volunteers)]["id"]

            db.add(sos)
            sos_objects.append(sos)

        await db.commit()
        print(f"✅ Seeded {len(DEMO_MESSAGES)} SOS signals and {len(VOLUNTEER_NAMES)} volunteers")


if __name__ == "__main__":
    asyncio.run(seed_demo_data())
