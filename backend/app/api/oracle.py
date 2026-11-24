import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.config import settings
from app.services.blockchain import blockchain_service
from app.utils.security import require_service_token

logger = logging.getLogger(__name__)
router = APIRouter()


class TopUpRequest(BaseModel):
    meter_id: str = Field(..., min_length=3, max_length=50)
    kwh_amount: float = Field(..., gt=0, le=5000)


class OracleStatus(BaseModel):
    oracle_address: str | None = None
    rpc_url: str
    chain_id: int | None = None
    energy_token_address: str | None = None
    meter_manager_address: str | None = None


@router.get("/status", response_model=OracleStatus)
async def get_oracle_status():
    chain_id = None
    try:
        chain_id = await blockchain_service.w3.eth.chain_id
    except Exception:
        logger.warning("Could not fetch chain ID", exc_info=True)

    def _checksum(value: str) -> str | None:
        if not value:
            return None
        try:
            return blockchain_service.w3.to_checksum_address(value)
        except Exception:
            return value

    return OracleStatus(
        oracle_address=blockchain_service.oracle_address,
        rpc_url=settings.RPC_URL,
        chain_id=chain_id,
        energy_token_address=_checksum(settings.ENERGY_TOKEN_ADDRESS),
        meter_manager_address=_checksum(settings.METER_MANAGER_ADDRESS),
    )


@router.post("/topup", dependencies=[Depends(require_service_token)])
async def oracle_top_up(request: TopUpRequest):
    """Service-only: mint energy to a meter after a confirmed payment."""
    if not blockchain_service.account:
        raise HTTPException(status_code=503, detail="Oracle account not initialized (ORACLE_PRIVATE_KEY).")
    try:
        tx_hash = await blockchain_service.top_up_energy(request.meter_id, request.kwh_amount)
        return {
            "success": True,
            "meter_id": request.meter_id,
            "kwh_amount": request.kwh_amount,
            "tx_hash": tx_hash,
        }
    except Exception:
        logger.exception("Oracle top-up failed")
        raise HTTPException(status_code=502, detail="Top-up failed")


@router.get("/balance/{meter_id}")
async def get_meter_balance(meter_id: str):
    owner = await blockchain_service.get_meter_owner(meter_id)
    if owner == "0x0000000000000000000000000000000000000000":
        raise HTTPException(status_code=404, detail="Meter not found on-chain")
    balance = await blockchain_service.get_energy_balance(owner)
    return {"meter_id": meter_id, "owner": owner, "balance_kwh": balance}
