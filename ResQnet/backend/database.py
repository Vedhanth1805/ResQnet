from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from config import DATABASE_URL


class Base(DeclarativeBase):
    pass


# Configure engine based on database type
engine_kwargs = {"echo": False}
if "sqlite" in DATABASE_URL:
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_async_engine(DATABASE_URL, **engine_kwargs)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Safe migration — add new columns to existing DB without data loss
        await _safe_add_column(conn, "sos_signals", "is_auto_triggered", "BOOLEAN DEFAULT FALSE")
        await _safe_add_column(conn, "sos_signals", "voice_note_b64", "TEXT")
        await _safe_add_column(conn, "sos_signals", "voice_transcript", "TEXT")
        await _safe_add_column(conn, "sos_signals", "voice_transcript_en", "TEXT")
        await _safe_add_column(conn, "sos_signals", "detected_language", "TEXT")
        await _safe_add_column(conn, "sos_signals", "route_polyline", "TEXT")
        await _safe_add_column(conn, "sos_signals", "eta_seconds", "INTEGER")
        await _safe_add_column(conn, "sos_signals", "distance_meters", "INTEGER")
        await _safe_add_column(conn, "sos_signals", "required_volunteers", "INTEGER DEFAULT 2")
        await _safe_add_column(conn, "sos_signals", "assigned_volunteers", "INTEGER DEFAULT 0")
        
        await _safe_add_column(conn, "rescue_missions", "route_polyline", "TEXT")
        await _safe_add_column(conn, "rescue_missions", "eta_seconds", "INTEGER")
        await _safe_add_column(conn, "rescue_missions", "distance_meters", "INTEGER")
        
        await _safe_add_column(conn, "volunteers", "heading", "FLOAT")
        await _safe_add_column(conn, "volunteers", "speed", "FLOAT")


async def _safe_add_column(conn, table, column, col_type):
    """Safely add a column if it doesn't exist."""
    try:
        await conn.execute(
            __import__("sqlalchemy").text(
                f"ALTER TABLE {table} ADD COLUMN {column} {col_type}"
            )
        )
    except Exception:
        pass  # Column already exists — safe to ignore
