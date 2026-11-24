import logging
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.meter import Meter, MeterReading
from app.services.blockchain import blockchain_service
from app.utils.money import to_decimal

logger = logging.getLogger(__name__)

# Reject implausible telemetry so a faulty or spoofed meter cannot mint or
# burn unlimited energy on-chain.
MAX_READING_KWH = Decimal("5000")
MAX_STEP_KWH = Decimal("1000")


class OracleService:
    """Bridges physical meter telemetry to the blockchain."""

    async def process_meter_reading(
        self,
        meter_id: str,
        consumption_kwh: float,
        voltage: float = None,
        current: float = None,
        power_factor: float = None,
        is_clean_energy: bool = False,
    ) -> dict:
        if AsyncSessionLocal is None:
            raise RuntimeError("Database is not configured")

        reading_kwh = to_decimal(consumption_kwh)
        if reading_kwh < 0 or reading_kwh > MAX_READING_KWH:
            raise ValueError(f"Implausible reading: {consumption_kwh} kWh")

        async with AsyncSessionLocal() as db:
            meter = (
                await db.execute(select(Meter).where(Meter.meter_id == meter_id))
            ).scalar_one_or_none()
            if not meter:
                raise ValueError(f"Meter {meter_id} not registered")
            if not meter.is_active:
                raise ValueError(f"Meter {meter_id} is inactive")

            # `consumption_kwh` is a cumulative meter total. Record the delta
            # since the previous reading so on-chain consumption is monotonic
            # but never double counted.
            previous_total = to_decimal(meter.last_reading)
            if reading_kwh < previous_total:
                logger.warning(
                    "Meter %s reading went backwards (%s -> %s); treating as meter reset",
                    meter_id, previous_total, reading_kwh,
                )
                delta_kwh = Decimal("0")
            else:
                delta_kwh = reading_kwh - previous_total
            if delta_kwh > MAX_STEP_KWH:
                raise ValueError(f"Implausible consumption step: {delta_kwh} kWh")

            reading = MeterReading(
                meter_id=meter.id,
                consumption_kwh=float(reading_kwh),
                voltage=voltage,
                current=current,
                power_factor=power_factor,
                is_clean_energy=is_clean_energy,
            )
            db.add(reading)

            meter.last_reading = float(reading_kwh)
            meter.last_reading_at = datetime.now(timezone.utc)

            tx_hash = None
            if delta_kwh > 0:
                try:
                    tx_hash = await blockchain_service.record_consumption(
                        meter_id, float(delta_kwh)
                    )
                    reading.tx_hash = tx_hash
                except Exception:
                    # Persist the reading for later reconciliation instead of
                    # losing telemetry when the chain is unavailable.
                    logger.exception("On-chain consumption record failed for %s", meter_id)

            await db.commit()
            logger.info("Meter %s: +%s kWh (total %s) tx=%s", meter_id, delta_kwh, reading_kwh, tx_hash)
            return {
                "success": True,
                "meter_id": meter_id,
                "consumption_kwh": float(reading_kwh),
                "delta_kwh": float(delta_kwh),
                "tx_hash": tx_hash,
            }


oracle_service = OracleService()
