from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings
from app.utils.hmac_auth import verify_hmac_signature

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer_scheme = HTTPBearer(auto_error=False)


def _secret_key() -> str:
    if not settings.SECRET_KEY or len(settings.SECRET_KEY) < 16:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Server authentication is not configured (SECRET_KEY).",
        )
    return settings.SECRET_KEY


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    return jwt.encode(to_encode, _secret_key(), algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        return jwt.decode(token, _secret_key(), algorithms=[settings.ALGORITHM])
    except JWTError:
        return None


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """JWT dependency for authenticated user endpoints.

    Subject is the user id; see app/api/auth.py for issuance.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload


def _constant_time_equals(a: str, b: str) -> bool:
    import hmac as _hmac

    return _hmac.compare_digest(a.encode(), b.encode())


async def require_service_token(request: Request) -> None:
    """Internal service-to-service auth (e.g. oracle/keeper routes).

    Uses a constant-time comparison of the X-API-Key header against
    ORACLE_API_KEY. Routes fail closed when the key is unset in production.
    """
    if not settings.ORACLE_API_KEY:
        if settings.is_production:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Service authentication is not configured.",
            )
        return  # development convenience only
    provided = request.headers.get("X-API-Key", "")
    if not _constant_time_equals(provided, settings.ORACLE_API_KEY):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")


async def require_meter_signature(request: Request) -> None:
    """Device authentication for IoT telemetry.

    When METER_AUTH_REQUIRED=true every request must carry X-Meter-Timestamp
    and X-Meter-Signature = HMAC_SHA256(secret, timestamp + body).
    """
    if not settings.METER_AUTH_REQUIRED:
        return
    if not settings.METER_HMAC_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Meter authentication is not configured.",
        )
    timestamp = request.headers.get("X-Meter-Timestamp", "")
    signature = request.headers.get("X-Meter-Signature", "")
    body = await request.body()
    if not verify_hmac_signature(timestamp, body, signature, settings.METER_HMAC_SECRET):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid meter signature")
