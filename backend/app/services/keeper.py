from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.meter import Meter
from app.models.user import User
from app.services.blockchain import blockchain_service
import logging

logger = logging.getLogger(__name__)


class AutomatedPaymentKeeper:
    """
    Background service that monitors meter balances and triggers auto top-ups.
    Runs every 5 minutes to check all meters with auto_topup_enabled=True.
    """

    def __init__(self):
        self.scheduler = AsyncIOScheduler()

    async def check_and_topup(self):
        """Check all meters and top up if balance is below threshold"""
        try:
            async with AsyncSessionLocal() as db:
                result = await db.execute(
                    select(Meter, User).join(User).where(
                        Meter.is_active == True,
                        Meter.auto_topup_enabled == True
                    )
                )
                meters = result.all()

                for meter, user in meters:
                    if not user.wallet_address:
                        continue

                    # Get current balance from blockchain
                    balance = await blockchain_service.get_energy_balance(user.wallet_address)

                    if balance < meter.auto_topup_threshold:
                        logger.info(
                            f"Auto top-up triggered: meter={meter.meter_id}, "
                            f"balance={balance}, threshold={meter.auto_topup_threshold}"
                        )

                        try:
                            tx_hash = await blockchain_service.top_up_energy(
                                meter.meter_id,
                                meter.auto_topup_amount
                            )
                            logger.info(f"Auto top-up successful: {tx_hash}")
                        except Exception as e:
                            logger.error(f"Auto top-up failed for {meter.meter_id}: {e}")
        except Exception as e:
            logger.error(f"Keeper check failed: {e}")

    def start(self):
        """Start the background scheduler"""
        self.scheduler.add_job(
            self.check_and_topup,
            'interval',
            minutes=5,
            id='auto_topup_keeper',
            replace_existing=True
        )
        self.scheduler.start()
        logger.info("Automated Payment Keeper started (checks every 5 minutes)")

    def stop(self):
        """Stop the scheduler"""
        self.scheduler.shutdown()
        logger.info("Automated Payment Keeper stopped")


keeper = AutomatedPaymentKeeper()
