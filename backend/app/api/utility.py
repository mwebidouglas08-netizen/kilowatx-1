from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.utility import UtilityPurchaseRequest, UtilityPurchaseResponse
from app.services.kenya_power import kenya_power_service
from app.services.mpesa import mpesa_service
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/purchase", response_model=UtilityPurchaseResponse)
async def purchase_utility_token(
    request: UtilityPurchaseRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    Purchase a prepaid token from a utility company (e.g., Kenya Power).
    Flow:
    1. Trigger M-Pesa STK Push for payment
    2. After payment confirmation, generate utility token
    3. Return token to user
    """
    try:
        # Step 1: Initiate M-Pesa payment
        if request.phone_number:
            mpesa_response = await mpesa_service.stk_push(
                phone_number=request.phone_number,
                amount=request.amount_kes,
                account_reference=f"KPLC-{request.meter_number}",
                description=f"Kenya Power Token for {request.meter_number}",
            )

            return UtilityPurchaseResponse(
                success=True,
                token=None,  # Token will be generated after payment
                mpesa_ref=mpesa_response.get("CheckoutRequestID"),
                amount_kes=request.amount_kes,
                provider=request.provider,
                message="M-Pesa STK Push sent. Please enter PIN. Token will be delivered after payment.",
            )
        else:
            # Direct purchase (assumes payment already made via stablecoins)
            token_result = await kenya_power_service.purchase_token(
                meter_number=request.meter_number,
                amount_kes=request.amount_kes,
            )

            if token_result["success"]:
                return UtilityPurchaseResponse(
                    success=True,
                    token=token_result["token"],
                    mpesa_ref=token_result["receipt"],
                    amount_kes=request.amount_kes,
                    provider=request.provider,
                    message=f"Token generated successfully. Units: {token_result['units_kwh']} kWh",
                )
            else:
                return UtilityPurchaseResponse(
                    success=False,
                    token=None,
                    mpesa_ref=None,
                    amount_kes=request.amount_kes,
                    provider=request.provider,
                    message=f"Failed to generate token: {token_result.get('error')}",
                )

    except Exception as e:
        logger.error(f"Utility purchase failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/providers")
async def get_utility_providers():
    """Get list of supported utility providers"""
    return {
        "providers": [
            {
                "name": "Kenya Power (KPLC)",
                "country": "Kenya",
                "currency": "KES",
                "supported": True,
            },
            {
                "name": "Tanzania Electric (TANESCO)",
                "country": "Tanzania",
                "currency": "TZS",
                "supported": False,
            },
            {
                "name": "Uganda Electricity (UEGCL)",
                "country": "Uganda",
                "currency": "UGX",
                "supported": False,
            },
        ]
    }
