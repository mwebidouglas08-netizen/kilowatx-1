import logging
from datetime import datetime, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select, text

from app.config import settings
from app.database import AsyncSessionLocal
from app.models.meter import Meter
from app.models.transaction import Transaction, TransactionStatus, TransactionType
from app.models.user import User
from app.services.blockchain import blockchain_service
from app.utils.money import round_money, to_decimal

logger = logging.getLogger(__name__)

LOCK_KEY = 918273645  # advisory lock id: only one worker may run the keeper


class AutomatedPaymentKeeper:
    """Meters auto top-up service.

    Guardrails:
      - disabled by default (AUTO_TOPUP_ENABLED / per-meter opt-in)
      - a Postgres advisory lock makes it safe under multiple uvicorn workers
      - every top-up is written to the transaction ledger
      - per-run cap prevents a misconfigured meter from draining the treasury
    """

    MAX_TOPUPS_PER_RUN = 25

    def __init__(self) -> None:
        self.scheduler = AsyncIOScheduler()

    async def check_and_topup(self) -> None:
        if not settings.AUTO_TOPUP_ENABLED:
            return
        if AsyncSessionLocal is None:
            return

        async with AsyncSessionLocal() as db:
            try:
                got_lock = (
                    await db.execute(text("SELECT pg_try_advisory_lock(:k)"), {"k": LOCK_KEY})
                ).scalar()
            except Exception:
                logger.exception("Keeper lock acquisition failed; skipping run")
                return
            if not got_lock:
                logger.info("Keeper already running in another worker; skipping")
                return

            try:
                result = await db.execute(
                    select(Meter, User)
                    .join(User, Meter.user_id == User.id)
                    .where(Meter.is_active.is_(True), Meter.auto_topup_enabled.is_(True))
                    .limit(self.MAX_TOPUPS_PER_RUN)
                )
                processed = 0
                for meter, user in result.all():
                    if not user.wallet_address:
                        continue
                    try:
                        balance = to_decimal(
                            await blockchain_service.get_energy_balance(user.wallet_address)
                        )
                        if balance >= to_decimal(meter.auto_topup_threshold):
                            continue
                        amount = float(round_money(meter.auto_topup_amount))
                        logger.info(
                            "Auto top-up: meter=%s balance=%s threshold=%s amount=%s",
                            meter.meter_id, balance, meter.auto_topup_threshold, amount,
                        )
                        tx_hash = await blockchain_service.top_up_energy(meter.meter_id, amount)
                        db.add(
                            Transaction(
                                user_id=user.id,
                                meter_id=meter.meter_id,
                                tx_type=TransactionType.TOPUP,
                                status=TransactionStatus.CONFIRMED,
                                amount_kwh=amount,
                                tx_hash=tx_hash,
                                description="Automated low-balance top-up",
                                confirmed_at=datetime.now(timezone.utc),
                            )
                        )
                        processed += 1
                    except Exception:
                        logger.exception("Auto top-up failed for meter %s", meter.meter_id)
                await db.commit()
                if processed:
                    logger.info("Keeper completed %s top-up(s)", processed)
            finally:
                try:
                    await db.execute(text("SELECT pg_advisory_unlock(:k)"), {"k": LOCK_KEY})
                    await db.commit()
                except Exception:
                    logger.exception("Keeper lock release failed")

    def start(self) -> None:
        self.scheduler.add_job(
            self.check_and_topup,
            "interval",
            minutes=5,
            id="auto_topup_keeper",
            replace_existing=True,
            max_instances=1,
        )
        self.scheduler.start()
        logger.info("Payment keeper started (5 minute interval)")

    def stop(self) -> None:
        if self.scheduler.running:
            self.scheduler.shutdown(wait=False)
        logger.info("Payment keeper stopped")


keeper = AutomatedPaymentKeeper()
