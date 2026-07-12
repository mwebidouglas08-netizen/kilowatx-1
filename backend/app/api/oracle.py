from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.blockchain import blockchain_service
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


class TopUpRequest(BaseModel):
    meter_id: str
    kwh_amount: float


class OracleStatus(BaseModel):
    oracle_address: str
    rpc_url: str
    chain_id: int
    energy_token_address: str
    meter_manager_address: str


@router.get("/status")
async def get_oracle_status():
    """Get oracle service status"""
    return OracleStatus(
        oracle_address=blockchain_service.oracle_address,
        rpc_url=blockchain_service.w3.provider.endpoint_uri,
        chain_id=blockchain_service.w3.eth.chain_id,
        energy_token_address=blockchain_service.w3.to_checksum_address(
            __import__('app.config', fromlist=['settings']).settings.ENERGY_TOKEN_ADDRESS
        ),
        meter_manager_address=blockchain_service.w3.to_checksum_address(
            __import__('app.config', fromlist=['settings']).settings.METER_MANAGER_ADDRESS
        ),
    )


@router.post("/topup")
async def oracle_top_up(request: TopUpRequest):
    """
    Oracle-initiated top-up.
    Called by backend services (e.g., after M-Pesa payment confirmation).
    """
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
        raise HTTPException(status_code=404, detail="Meter not found")

    balance = await blockchain_service.get_energy_balance(owner)
    return {
        "meter_id": meter_id,
        "owner": owner,
        "balance_kwh": balance,
    }
