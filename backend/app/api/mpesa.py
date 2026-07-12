from fastapi import APIRouter, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.schemas.mpesa import MpesaStkPushRequest
from app.models.transaction import MpesaTransaction, MpesaStatus
from app.models.user import User
from app.services.mpesa import mpesa_service
from app.services.blockchain import blockchain_service
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/stk-push")
async def initiate_stk_push(
    request: MpesaStkPushRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Initiate M-Pesa STK Push for energy top-up.
    User receives a prompt on their phone to enter PIN.
    """
    try:
        # Find or create user by phone number
        result = await db.execute(
            select(User).where(User.phone_number == request.phone_number)
        )
        user = result.scalar_one_or_none()

        if not user:
            # Create new user
            user = User(phone_number=request.phone_number)
            db.add(user)
            await db.commit()
            await db.refresh(user)

        # Initiate STK Push
        response = await mpesa_service.stk_push(
            phone_number=request.phone_number,
            amount=request.amount_kes,
            account_reference=request.account_reference,
            description=request.transaction_desc,
        )

        # Save transaction record
        mpesa_tx = MpesaTransaction(
            user_id=user.id,
            phone_number=request.phone_number,
            amount_kes=request.amount_kes,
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
    except Exception as e:
        logger.error(f"STK Push initiation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/callback")
async def mpesa_callback(request: Request, db: AsyncSession = Depends(get_db)):
    """
    M-Pesa callback endpoint.
    Called by Safaricom after user completes or cancels payment.
    """
    try:
        body = await request.json()
        callback = body.get("Body", {}).get("stkCallback", {})

        checkout_request_id = callback.get("CheckoutRequestID")
        result_code = callback.get("ResultCode")
        result_desc = callback.get("ResultDesc")

        # Find the transaction
        result = await db.execute(
            select(MpesaTransaction).where(
                MpesaTransaction.checkout_request_id == checkout_request_id
            )
        )
        mpesa_tx = result.scalar_one_or_none()

        if not mpesa_tx:
            logger.warning(f"Transaction not found: {checkout_request_id}")
            return {"ResultCode": 0, "ResultDesc": "Success"}

        # Update transaction status
        mpesa_tx.result_code = result_code
        mpesa_tx.result_desc = result_desc
        mpesa_tx.callback_metadata = str(callback.get("CallbackMetadata", {}))

        if result_code == 0:
            # Payment successful
            mpesa_tx.status = MpesaStatus.SUCCESS

            # Extract M-Pesa receipt number from callback metadata
            metadata = callback.get("CallbackMetadata", {}).get("Item", [])
            for item in metadata:
                if item.get("Name") == "MpesaReceiptNumber":
                    mpesa_tx.mpesa_receipt = item.get("Value")
                    break

            from sqlalchemy.sql import func
            mpesa_tx.completed_at = func.now()

            # Convert KES to kWh (approximate: 1 kWh = 15 KES)
            kwh_amount = mpesa_tx.amount_kes / 15.0

            # Get user's meter
            user_result = await db.execute(
                select(User).where(User.id == mpesa_tx.user_id)
            )
            user = user_result.scalar_one()

            # Trigger blockchain top-up via oracle
            if user.wallet_address:
                try:
                    # Find user's meter
                    from app.models.meter import Meter
                    meter_result = await db.execute(
                        select(Meter).where(Meter.user_id == user.id, Meter.is_active == True)
                    )
                    meter = meter_result.scalar_one_or_none()

                    if meter:
                        tx_hash = await blockchain_service.top_up_energy(
                            meter.meter_id, kwh_amount
                        )
                        logger.info(f"M-Pesa payment topped up meter: {tx_hash}")
                except Exception as e:
                    logger.error(f"Blockchain top-up failed after M-Pesa payment: {e}")

        else:
            mpesa_tx.status = MpesaStatus.FAILED

        await db.commit()

        return {"ResultCode": 0, "ResultDesc": "Success"}
    except Exception as e:
        logger.error(f"M-Pesa callback failed: {e}")
        return {"ResultCode": 1, "ResultDesc": str(e)}


@router.get("/status/{checkout_request_id}")
async def check_mpesa_status(checkout_request_id: str):
    """Query M-Pesa transaction status"""
    try:
        result = await mpesa_service.check_transaction_status(checkout_request_id)
        return result
    except Exception as e:
        logger.error(f"Status check failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Import Depends here to avoid circular import
from fastapi import Depends
