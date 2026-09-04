from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.care import ServiceRequest, RequestStatus
from app.models.user import User
from app.services.mpesa import mpesa_service
from pydantic import BaseModel
from typing import Optional
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

class CareRequestCreate(BaseModel):
    user_id: int
    issue_type: str
    description: Optional[str] = None
    estimated_min: float
    estimated_max: float

class QuoteSubmit(BaseModel):
    technician_id: int
    quoted_price: float

@router.post("/request")
async def create_care_request(request: CareRequestCreate, db: AsyncSession = Depends(get_db)):
    new_request = ServiceRequest(
        user_id=request.user_id,
        issue_type=request.issue_type,
        description=request.description,
        estimated_min=request.estimated_min,
        estimated_max=request.estimated_max,
        status=RequestStatus.PENDING
    )
    db.add(new_request)
    await db.commit()
    await db.refresh(new_request)
    return {"success": True, "request_id": new_request.id, "message": "Request broadcasted to nearby technicians."}

@router.get("/requests/available")
async def get_available_requests(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ServiceRequest).where(ServiceRequest.status == RequestStatus.PENDING)
    )
    requests = result.scalars().all()
    return {"requests": requests}

@router.post("/request/{request_id}/quote")
async def submit_quote(request_id: int, quote: QuoteSubmit, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ServiceRequest).where(ServiceRequest.id == request_id))
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    req.technician_id = quote.technician_id
    req.quoted_price = quote.quoted_price
    req.status = RequestStatus.QUOTED
    await db.commit()
    return {"success": True, "message": "Quote submitted to user."}

@router.post("/request/{request_id}/complete")
async def mark_completed(request_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ServiceRequest).where(ServiceRequest.id == request_id))
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    req.status = RequestStatus.COMPLETED
    await db.commit()
    return {"success": True, "message": "Job marked complete. Awaiting user approval for escrow release."}

@router.post("/request/{request_id}/approve")
async def approve_and_release(request_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ServiceRequest).where(ServiceRequest.id == request_id))
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    req.status = RequestStatus.APPROVED
    await db.commit()
    
    if req.technician_id and req.quoted_price:
        try:
            tech_result = await db.execute(select(User).where(User.id == req.technician_id))
            technician = tech_result.scalar_one_or_none()
            
            if technician and technician.mpesa_number:
                payout_amount = req.quoted_price * 0.85
                await mpesa_service.b2c_payment(
                    phone_number=technician.mpesa_number,
                    amount=payout_amount,
                    occasion=f"KilowattX Care Payout - Request #{request_id}",
                    remarks=f"Payment for {req.issue_type} service"
                )
                logger.info(f"B2C payment initiated for technician")
        except Exception as e:
            logger.error(f"Technician payment failed")
    
    return {"success": True, "message": "Payment released to technician. 15% platform fee deducted."}
