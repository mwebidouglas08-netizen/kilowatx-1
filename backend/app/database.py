from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.config import settings


def _normalize_db_url(url: str) -> str:
    """Render/Heroku hand out postgres:// URLs; async SQLAlchemy needs +asyncpg."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+asyncpg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+asyncpg://", 1)
    return url


class Base(DeclarativeBase):
    pass


db_url = _normalize_db_url(settings.DATABASE_URL)

if not db_url:
    # Do not crash on import: endpoints that need the DB surface a clear 503
    # instead of the whole process failing to boot.
    engine = None
    AsyncSessionLocal = None
    database_error = "DATABASE_URL is not configured."
else:
    engine_kwargs = {"echo": settings.DEBUG, "pool_pre_ping": True}
    if db_url.startswith("sqlite"):
        # SQLite has no connection pool sizing; keep it usable for tests.
        pass
    else:
        engine_kwargs.update({"pool_size": 10, "max_overflow": 20})
    engine = create_async_engine(db_url, **engine_kwargs)
    AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    database_error = ""


def require_db() -> None:
    if AsyncSessionLocal is None:
        raise RuntimeError(database_error)


async def get_db():
    require_db()
    async with AsyncSessionLocal() as session:  # type: ignore[misc]
        try:
            yield session
        finally:
            await session.close()


async def init_db() -> None:
    """Verify connectivity only.

    Schema is owned by migrations (supabase/migrations for the app tables,
    alembic for backend-owned tables). Auto create_all() in production caused
    a forked schema between SQLAlchemy models and Supabase tables.
    """
    require_db()
    async with engine.connect() as conn:  # type: ignore[union-attr]
        await conn.execute(text("SELECT 1"))


async def ping_db() -> bool:
    if engine is None:
        return False
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
