import logging

from fastapi import APIRouter, Depends, HTTPException

from app.schemas.meter import MeterReadingCreate
from app.services.oracle import oracle_service
from app.utils.security import require_meter_signature

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/reading", dependencies=[Depends(require_meter_signature)])
async def receive_meter_reading(reading: MeterReadingCreate):
    """Receive telemetry from IoT smart meters (HMAC-authenticated when enabled)."""
    try:
        result = await oracle_service.process_meter_reading(
            meter_id=reading.meter_id,
            consumption_kwh=reading.consumption_kwh,
            voltage=reading.voltage,
            current=reading.current,
            power_factor=reading.power_factor,
            is_clean_energy=reading.is_clean_energy,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except RuntimeError:
        raise HTTPException(status_code=503, detail="Telemetry storage unavailable")
    except Exception:
        logger.exception("Meter reading failed")
        raise HTTPException(status_code=500, detail="Failed to process meter reading")


@router.post("/readings/batch", dependencies=[Depends(require_meter_signature)])
async def receive_batch_readings(readings: list[MeterReadingCreate]):
    if len(readings) > 500:
        raise HTTPException(status_code=413, detail="Batch too large (max 500)")
    results = []
    for reading in readings:
        try:
            result = await oracle_service.process_meter_reading(
                meter_id=reading.meter_id,
                consumption_kwh=reading.consumption_kwh,
                voltage=reading.voltage,
                current=reading.current,
                power_factor=reading.power_factor,
                is_clean_energy=reading.is_clean_energy,
            )
            results.append({"meter_id": reading.meter_id, "success": True, "tx_hash": result["tx_hash"]})
        except Exception as exc:
            results.append({"meter_id": reading.meter_id, "success": False, "error": str(exc)})
    return {"results": results}
