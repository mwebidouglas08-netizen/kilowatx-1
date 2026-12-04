import logging
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models.meter import Meter
from app.models.transaction import MpesaStatus, MpesaTransaction, Transaction, TransactionStatus, TransactionType
from app.models.user import User
from app.schemas.mpesa import MpesaStkPushRequest
from app.services.blockchain import blockchain_service
from app.services.mpesa import mpesa_service, normalize_phone
from app.utils.money import round_money, to_decimal

logger = logging.getLogger(__name__)
router = APIRouter()


def _callback_authorized(request: Request) -> bool:
    """Optional shared-secret check for the Safaricom callback path.

    Safaricom does not sign callbacks; the supported mitigation is a secret
    path segment (MPESA_CALLBACK_URL=.../mpesa/callback/<token>) plus an IP
    allowlist at the edge. We enforce the token when configured.
    """
    expected = settings.MPESA_CALLBACK_TOKEN
    if not expected:
        if settings.is_production:
            logger.error("MPESA_CALLBACK_TOKEN is not configured; rejecting callback")
            return False
        return True
    provided = request.path_params.get("token") or request.headers.get("X-Mpesa-Token", "")
    return secrets.compare_digest(provided, expected)


@router.post("/stk-push")
async def initiate_stk_push(
    request: MpesaStkPushRequest,
    db: AsyncSession = Depends(get_db),
):
    try:
        phone = normalize_phone(request.phone_number)
    except ValueError:
        raise HTTPException(status_code=422, detail="Invalid Kenyan phone number")

    amount = round_money(request.amount_kes)
    if amount < 1:
        raise HTTPException(status_code=422, detail="Minimum amount is KES 1")

    try:
        result = await db.execute(select(User).where(User.phone_number == phone))
        user = result.scalar_one_or_none()
        if not user:
            user = User(phone_number=phone)
            db.add(user)
            await db.commit()
            await db.refresh(user)

        response = await mpesa_service.stk_push(
            phone_number=phone,
            amount=float(amount),
            account_reference=request.account_reference,
            description=request.transaction_desc,
        )

        mpesa_tx = MpesaTransaction(
            user_id=user.id,
            phone_number=phone,
            amount_kes=float(amount),
            account_reference=request.account_reference,
            transaction_desc=request.transaction_desc,
            merchant_request_id=response.get("MerchantRequestID"),
            checkout_request_id=response.get("CheckoutRequestID"),
            status=MpesaStatus.INITIATED,
        )
        db.add(mpesa_tx)
        await db.commit()

        return {
            "success": True,
            "message": "STK Push sent. Please enter your M-Pesa PIN.",
            "merchant_request_id": response.get("MerchantRequestID"),
            "checkout_request_id": response.get("CheckoutRequestID"),
            "customer_message": response.get("CustomerMessage"),
            "response_code": response.get("ResponseCode"),
        }
    except HTTPException:
        raise
    except Exception:
        logger.exception("STK Push initiation failed")
        raise HTTPException(status_code=502, detail="Payment initiation failed. Please try again.")


@router.post("/callback", name="mpesa_callback")
@router.post("/callback/{token}", include_in_schema=False)
async def mpesa_callback(
    request: Request,
    db: AsyncSession = Depends(get_db),
    token: str = "",
):
    if not _callback_authorized(request):
        raise HTTPException(status_code=403, detail="Forbidden")

    try:
        body = await request.json()
    except Exception:
        logger.warning("M-Pesa callback with invalid JSON body")
        return {"ResultCode": 0, "ResultDesc": "Accepted"}  # do not trigger retries for junk

    callback = body.get("Body", {}).get("stkCallback", {})
    checkout_request_id = callback.get("CheckoutRequestID")
    result_code = callback.get("ResultCode")
    result_desc = callback.get("ResultDesc")

    if not checkout_request_id:
        logger.warning("M-Pesa callback missing CheckoutRequestID")
        return {"ResultCode": 0, "ResultDesc": "Accepted"}

    try:
        # Lock the row so duplicate/concurrent callbacks cannot double-credit.
        result = await db.execute(
            select(MpesaTransaction)
            .where(MpesaTransaction.checkout_request_id == checkout_request_id)
            .with_for_update()
        )
        mpesa_tx = result.scalar_one_or_none()

        if not mpesa_tx:
            logger.error("M-Pesa callback for unknown checkout_request_id=%s", checkout_request_id)
            # Acknowledge: retrying will not help, and the payment must be
            # reconciled manually from the Safaricom statement.
            return {"ResultCode": 0, "ResultDesc": "Accepted"}

        if mpesa_tx.status != MpesaStatus.INITIATED:
            logger.info(
                "Ignoring duplicate callback for %s (status=%s)",
                checkout_request_id,
                mpesa_tx.status,
            )
            return {"ResultCode": 0, "ResultDesc": "Already processed"}

        mpesa_tx.result_code = result_code
        mpesa_tx.result_desc = result_desc
        mpesa_tx.callback_metadata = callback.get("CallbackMetadata")
        mpesa_tx.completed_at = datetime.now(timezone.utc)

        if result_code == 0:
            for item in (callback.get("CallbackMetadata") or {}).get("Item", []):
                if item.get("Name") == "MpesaReceiptNumber":
                    mpesa_tx.mpesa_receipt = item.get("Value")
                    break

            kwh_amount = to_decimal(mpesa_tx.amount_kes) / to_decimal(settings.KES_PER_KWH)

            user = (
                await db.execute(select(User).where(User.id == mpesa_tx.user_id))
            ).scalar_one_or_none()

            ledger = Transaction(
                user_id=mpesa_tx.user_id,
                tx_type=TransactionType.TOPUP,
                status=TransactionStatus.CONFIRMED,
                amount_kwh=float(round_money(kwh_amount)),
                amount_kes=float(round_money(mpesa_tx.amount_kes)),
                description=f"M-Pesa top-up {mpesa_tx.mpesa_receipt or ''}".strip(),
                confirmed_at=datetime.now(timezone.utc),
            )
            db.add(ledger)

            if user and user.wallet_address:
                meter_result = await db.execute(
                    select(Meter).where(Meter.user_id == user.id, Meter.is_active.is_(True))
                )
                meter = meter_result.scalars().first()
                if meter:
                    try:
                        tx_hash = await blockchain_service.top_up_energy(
                            meter.meter_id, float(round_money(kwh_amount))
                        )
                        ledger.tx_hash = tx_hash
                    except Exception:
                        # Payment succeeded; top-up failure must be visible and
                        # retryable, not swallowed.
                        logger.exception(
                            "Blockchain top-up failed after successful M-Pesa payment (tx=%s)",
                            mpesa_tx.id,
                        )
                        ledger.status = TransactionStatus.PENDING
                        ledger.description = (ledger.description + " [on-chain top-up pending]").strip()

            mpesa_tx.status = MpesaStatus.SUCCESS
        else:
            mpesa_tx.status = MpesaStatus.FAILED

        await db.commit()
        return {"ResultCode": 0, "ResultDesc": "Accepted"}
    except Exception:
        await db.rollback()
        logger.exception("M-Pesa callback processing failed for %s", checkout_request_id)
        # Return an error so Safaricom retries delivery.
        raise HTTPException(status_code=500, detail="Callback processing failed")


@router.get("/status/{checkout_request_id}")
async def check_mpesa_status(checkout_request_id: str):
    try:
        return await mpesa_service.check_transaction_status(checkout_request_id)
    except Exception:
        logger.exception("Status check failed")
        raise HTTPException(status_code=502, detail="Status check failed. Please try again.")
