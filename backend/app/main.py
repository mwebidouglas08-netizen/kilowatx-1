import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.config import settings
from app.database import init_db, ping_db
from app.services.keeper import keeper

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


def _startup_checks() -> None:
    """Warn about missing configuration without hiding real failures."""
    if settings.is_production:
        if not settings.SECRET_KEY:
            logger.error("SECRET_KEY is not set: token issuance will be disabled.")
        if not settings.ORACLE_API_KEY:
            logger.error("ORACLE_API_KEY is not set: /oracle and /iot write paths will reject requests.")
        if settings.ENVIRONMENT == "production" and not settings.METER_AUTH_REQUIRED:
            logger.warning("METER_AUTH_REQUIRED is false: telemetry is unauthenticated.")
    if not settings.DATABASE_URL:
        logger.error("DATABASE_URL is not set: database-backed endpoints will return 503.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s (env=%s)", settings.APP_NAME, settings.ENVIRONMENT)
    _startup_checks()

    try:
        await init_db()
        logger.info("Database connection verified")
    except Exception:
        logger.exception("Database initialization failed; database endpoints will return 503")

    if settings.KEEPER_ENABLED:
        try:
            keeper.start()
        except Exception:
            logger.exception("Automated payment keeper failed to start")
    else:
        logger.info("Automated payment keeper disabled (KEEPER_ENABLED=false)")

    yield

    try:
        keeper.stop()
    except Exception:
        logger.exception("Error stopping keeper")
    logger.info("Shutdown complete")


app = FastAPI(
    title=settings.APP_NAME,
    description="KilowattX Backend - Decentralized Energy Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-API-Key", "X-Meter-Signature", "X-Meter-Timestamp"],
)

app.include_router(api_router, prefix=settings.API_PREFIX)


@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
    }


@app.get("/health")
async def health_check():
    """Liveness: the process is running."""
    return {"status": "healthy"}


@app.get("/readyz")
async def readiness_check():
    """Readiness: dependencies this instance needs are reachable."""
    db_ok = await ping_db()
    body = {
        "status": "ready" if db_ok else "degraded",
        "database": "ok" if db_ok else "unavailable",
        "environment": settings.ENVIRONMENT,
    }
    if not db_ok:
        from fastapi.responses import JSONResponse

        return JSONResponse(status_code=503, content=body)
    return body
