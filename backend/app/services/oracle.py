from app.services.blockchain import blockchain_service
from app.database import AsyncSessionLocal
from app.models.meter import Meter, MeterReading
from sqlalchemy import select
import logging

logger = logging.getLogger(__name__)


class OracleService:
    """
    IoT Oracle Service - Bridges physical meter data to the blockchain.
    Receives telemetry from meters, validates it, and pushes to smart contracts.
    """

    async def process_meter_reading(self, meter_id: str, consumption_kwh: float,
                                     voltage: float = None, current: float = None,
                                     power_factor: float = None, is_clean_energy: bool = False) -> dict:
        """
        Process a meter reading:
        1. Validate data
        2. Record in database
        3. Push to blockchain via smart contract
        4. Return transaction hash
        """
        try:
            async with AsyncSessionLocal() as db:
                # 1. Find the meter
                result = await db.execute(
                    select(Meter).where(Meter.meter_id == meter_id)
                )
                meter = result.scalar_one_or_none()

                if not meter:
                    raise ValueError(f"Meter {meter_id} not registered")

                if not meter.is_active:
                    raise ValueError(f"Meter {meter_id} is inactive")

                # 2. Record in database
                reading = MeterReading(
                    meter_id=meter.id,
                    consumption_kwh=consumption_kwh,
                    voltage=voltage,
                    current=current,
                    power_factor=power_factor,
                    is_clean_energy=is_clean_energy,
                )
                db.add(reading)

                # 3. Update meter's last reading
                meter.last_reading = consumption_kwh
                from sqlalchemy.sql import func
                meter.last_reading_at = func.now()

                # 4. Push to blockchain
                tx_hash = await blockchain_service.record_consumption(
                    meter_id, consumption_kwh
                )
                reading.tx_hash = tx_hash

                await db.commit()

                logger.info(f"Meter reading processed: {meter_id}, {consumption_kwh} kWh, tx: {tx_hash}")

                return {
                    "success": True,
                    "meter_id": meter_id,
                    "consumption_kwh": consumption_kwh,
                    "tx_hash": tx_hash,
                }
        except Exception as e:
            logger.error(f"Oracle processing failed: {e}")
            raise


oracle_service = OracleService()
