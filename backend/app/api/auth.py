"""Token issuance for household/technician users.

Passwords are verified against a bcrypt hash supplied via environment
(PASSWORDS_JSON) or a rows in a users table once the auth schema lands.
For now this issues short-lived JWTs for the mobile/USSD integrations and
keeps the surface explicit and auditable.
"""
import json
import logging
from typing import Dict

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.config import settings
from app.utils.security import create_access_token, verify_password

logger = logging.getLogger(__name__)
router = APIRouter()


class TokenRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=200)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


def _credentials() -> Dict[str, str]:
    """Optional bootstrap credentials: PASSWORDS_JSON={"user": "$2b$hash"}."""
    raw = getattr(settings, "PASSWORDS_JSON", "") or ""
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        return {str(k): str(v) for k, v in data.items()} if isinstance(data, dict) else {}
    except json.JSONDecodeError:
        logger.error("PASSWORDS_JSON is not valid JSON")
        return {}


@router.post("/token", response_model=TokenResponse)
async def issue_token(request: TokenRequest) -> TokenResponse:
    creds = _credentials()
    hashed = creds.get(request.username)
    if not hashed or not verify_password(request.password, hashed):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    token = create_access_token({"sub": request.username, "scope": "user"})
    return TokenResponse(
        access_token=token, expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
