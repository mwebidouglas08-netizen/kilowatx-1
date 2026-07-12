from fastapi import APIRouter, HTTPException
from app.schemas.meter import MeterReadingCreate
from app.services.oracle import oracle_service
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/reading")
async def receive_meter_reading(reading: MeterReadingCreate):
    """
    Receive telemetry from IoT smart meters.
    This endpoint is called by the physical meters or IoT gateway.
    """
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
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Meter reading failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to process meter reading")


@router.post("/readings/batch")
async def receive_batch_readings(readings: list[MeterReadingCreate]):
    """Process multiple meter readings at once (for IoT gateways)"""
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
        except Exception as e:
            results.append({"meter_id": reading.meter_id, "success": False, "error": str(e)})
    return {"results": results}
