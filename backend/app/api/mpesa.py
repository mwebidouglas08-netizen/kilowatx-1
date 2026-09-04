from fastapi import APIRouter, HTTPException, Request, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.schemas.mpesa import MpesaStkPushRequest
from app.models.transaction import MpesaTransaction, MpesaStatus
from app.models.user import User
from app.models.meter import Meter
from app.services.mpesa import mpesa_service
from app.services.blockchain import blockchain_service
import logging
from sqlalchemy.sql import func

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/stk-push")
async def initiate_stk_push(
    request: MpesaStkPushRequest,
    db: AsyncSession = Depends(get_db)
):
    try:
        result = await db.execute(
            select(User).where(User.phone_number == request.phone_number)
        )
        user = result.scalar_one_or_none()

        if not user:
            user = User(phone_number=request.phone_number)
            db.add(user)
            await db.commit()
            await db.refresh(user)

        response = await mpesa_service.stk_push(
            phone_number=request.phone_number,
            amount=request.amount_kes,
            account_reference=request.account_reference,
            description=request.transaction_desc,
        )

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
        logger.error("STK Push initiation failed")
        raise HTTPException(status_code=500, detail="Payment initiation failed. Please try again.")


@router.post("/callback")
async def mpesa_callback(request: Request, db: AsyncSession = Depends(get_db)):
    try:
        body = await request.json()
        callback = body.get("Body", {}).get("stkCallback", {})

        checkout_request_id = callback.get("CheckoutRequestID")
        result_code = callback.get("ResultCode")
        result_desc = callback.get("ResultDesc")

        result = await db.execute(
            select(MpesaTransaction).where(
                MpesaTransaction.checkout_request_id == checkout_request_id
            )
        )
        mpesa_tx = result.scalar_one_or_none()

        if not mpesa_tx:
            logger.warning("Transaction not found for callback")
            return {"ResultCode": 0, "ResultDesc": "Success"}

        mpesa_tx.result_code = result_code
        mpesa_tx.result_desc = result_desc
        mpesa_tx.callback_metadata = str(callback.get("CallbackMetadata", {}))

        if result_code == 0:
            mpesa_tx.status = MpesaStatus.SUCCESS

            metadata = callback.get("CallbackMetadata", {}).get("Item", [])
            for item in metadata:
                if item.get("Name") == "MpesaReceiptNumber":
                    mpesa_tx.mpesa_receipt = item.get("Value")
                    break

            mpesa_tx.completed_at = func.now()

            kwh_amount = mpesa_tx.amount_kes / 15.0

            user_result = await db.execute(
                select(User).where(User.id == mpesa_tx.user_id)
            )
            user = user_result.scalar_one()

            if user.wallet_address:
                try:
                    meter_result = await db.execute(
                        select(Meter).where(Meter.user_id == user.id, Meter.is_active == True)
                    )
                    meter = meter_result.scalar_one_or_none()

                    if meter:
                        tx_hash = await blockchain_service.top_up_energy(
                            meter.meter_id, kwh_amount
                        )
                        logger.info("M-Pesa payment topped up meter successfully")
                except Exception as e:
                    logger.error("Blockchain top-up failed after M-Pesa payment")
        else:
            mpesa_tx.status = MpesaStatus.FAILED

        await db.commit()

        return {"ResultCode": 0, "ResultDesc": "Success"}
    except Exception as e:
        logger.error("M-Pesa callback failed")
        return {"ResultCode": 1, "ResultDesc": "Callback processing failed"}


@router.get("/status/{checkout_request_id}")
async def check_mpesa_status(checkout_request_id: str):
    try:
        result = await mpesa_service.check_transaction_status(checkout_request_id)
        return result
    except Exception as e:
        logger.error("Status check failed")
        raise HTTPException(status_code=500, detail="Status check failed. Please try again.")
