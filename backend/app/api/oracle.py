from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.blockchain import blockchain_service
from app.config import settings
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


class TopUpRequest(BaseModel):
    meter_id: str
    kwh_amount: float


class OracleStatus(BaseModel):
    oracle_address: str | None = None
    rpc_url: str
    chain_id: int | None = None
    energy_token_address: str | None = None
    meter_manager_address: str | None = None


@router.get("/status", response_model=OracleStatus)
async def get_oracle_status():
    """Get oracle service status"""
    try:
        # Safely get chain ID (requires await for AsyncWeb3)
        chain_id = None
        try:
            chain_id = await blockchain_service.w3.eth.chain_id
        except Exception as e:
            logger.warning(f"Could not fetch chain ID: {e}")

        # Safely format addresses (prevents crash if env vars are empty)
        energy_token = None
        if settings.ENERGY_TOKEN_ADDRESS:
            try:
                energy_token = blockchain_service.w3.to_checksum_address(settings.ENERGY_TOKEN_ADDRESS)
            except Exception:
                energy_token = settings.ENERGY_TOKEN_ADDRESS

        meter_manager = None
        if settings.METER_MANAGER_ADDRESS:
            try:
                meter_manager = blockchain_service.w3.to_checksum_address(settings.METER_MANAGER_ADDRESS)
            except Exception:
                meter_manager = settings.METER_MANAGER_ADDRESS

        return OracleStatus(
            oracle_address=blockchain_service.oracle_address,
            rpc_url=settings.RPC_URL,
            chain_id=chain_id,
            energy_token_address=energy_token,
            meter_manager_address=meter_manager,
        )
    except Exception as e:
        logger.error(f"Oracle status failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/topup")
async def oracle_top_up(request: TopUpRequest):
    """
    Oracle-initiated top-up.
    Called by backend services (e.g., after M-Pesa payment confirmation).
    """
    if not blockchain_service.account:
        raise HTTPException(status_code=503, detail="Oracle account not initialized. Check ORACLE_PRIVATE_KEY.")
    
    try:
        tx_hash = await blockchain_service.top_up_energy(
            request.meter_id,
            request.kwh_amount
        )
        return {
            "success": True,
            "meter_id": request.meter_id,
            "kwh_amount": request.kwh_amount,
            "tx_hash": tx_hash,
        }
    except Exception as e:
        logger.error(f"Oracle top-up failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/balance/{meter_id}")
async def get_meter_balance(meter_id: str):
    """Get energy balance for a specific meter"""
    owner = await blockchain_service.get_meter_owner(meter_id)
    if owner == "0x0000000000000000000000000000000000000000":
        raise HTTPException(status_code=404, detail="Meter not found on-chain")

    balance = await blockchain_service.get_energy_balance(owner)
    return {
        "meter_id": meter_id,
        "owner": owner,
        "balance_kwh": balance,
    }
