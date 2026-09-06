from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.care import ServiceRequest, RequestStatus
from app.models.user import User
from app.services.mpesa import mpesa_service
from app.services.email import email_service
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

class EmailNotification(BaseModel):
    to_email: str
    name: str
    type: str
    reason: Optional[str] = None
    job_type: Optional[str] = None
    customer_name: Optional[str] = None
    tech_name: Optional[str] = None
    amount: Optional[float] = None
    subject: Optional[str] = None
    message: Optional[str] = None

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

@router.get("/email/status")
async def email_status():
    """Diagnostic: check if SMTP is configured (no secrets exposed)."""
    import os
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").replace(" ", "").strip()
    return {
        "smtp_host": os.getenv("SMTP_HOST", "")[:30],
        "smtp_host_set": bool(os.getenv("SMTP_HOST", "")),
        "smtp_port": os.getenv("SMTP_PORT", "587"),
        "smtp_user_set": bool(smtp_user),
        "smtp_user": (smtp_user[:3] + "***") if smtp_user else "",
        "smtp_pass_set": bool(smtp_pass),
        "email_from": os.getenv("EMAIL_FROM", "noreply@kilowattx.com"),
        "frontend_url": os.getenv("FRONTEND_URL", ""),
    }

@router.post("/email/notify")
async def send_email_notification(notification: EmailNotification):
    """Send email notification for various events via SMTP."""
    try:
        import os
        smtp_host = os.getenv("SMTP_HOST", "").strip()
        smtp_user = os.getenv("SMTP_USER", "").strip()
        smtp_pass = os.getenv("SMTP_PASS", "").strip()

        if not smtp_host or not smtp_user or not smtp_pass:
            return {
                "success": True,
                "email_sent": False,
                "reason": (
                    f"SMTP not configured (host={'set' if smtp_host else 'empty'}, "
                    f"user={'set' if smtp_user else 'empty'}, "
                    f"pass={'set' if smtp_pass else 'empty'}). "
                    f"Set SMTP_HOST, SMTP_USER, SMTP_PASS, EMAIL_FROM on Render."
                ),
            }

        if notification.type == "application_received":
            success = email_service.send_application_received(
                notification.to_email, notification.name
            )
        elif notification.type == "application_approved":
            success = email_service.send_application_approved(
                notification.to_email, notification.name
            )
        elif notification.type == "application_rejected":
            if not notification.reason:
                raise HTTPException(status_code=400, detail="Reason required for rejection email")
            success = email_service.send_application_rejected(
                notification.to_email, notification.name, notification.reason
            )
        elif notification.type == "job_assigned":
            if not notification.job_type or not notification.customer_name:
                raise HTTPException(status_code=400, detail="Job type and customer name required")
            success = email_service.send_job_assigned(
                notification.to_email, notification.name, notification.job_type, notification.customer_name
            )
        elif notification.type == "job_completed":
            if not notification.job_type or not notification.tech_name or not notification.amount:
                raise HTTPException(status_code=400, detail="Job type, tech name, and amount required")
            success = email_service.send_job_completed(
                notification.to_email, notification.name, notification.job_type, notification.tech_name, notification.amount
            )
        elif notification.type == "admin_contact":
            subj = notification.subject or "Message from KilowattX Admin"
            body = notification.message or notification.reason or "Hello from KilowattX"
            html = f"<div style='font-family:Arial,sans-serif;padding:20px'><h2>{subj}</h2><p>Hi {notification.name},</p><p>{body}</p><p style='color:#64748b;font-size:12px'>— KilowattX Admin</p></div>"
            success = email_service._send_email(notification.to_email, subj, html)
        elif notification.type == "household_welcome":
            success = email_service.send_household_welcome(notification.to_email, notification.name)
        elif notification.type == "household_update":
            success = email_service.send_household_update(notification.to_email, notification.name)
        else:
            raise HTTPException(status_code=400, detail=f"Unknown notification type: {notification.type}")

        if not success:
            detail = getattr(email_service, 'last_error', '') or 'Unknown SMTP error'
            return {
                "success": True,
                "email_sent": False,
                "reason": f"SMTP send failed: {detail}. Check Render logs for [EMAIL FAILED].",
            }
        return {"success": True, "email_sent": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Email notification failed: {e}", exc_info=True)
        return {"success": False, "email_sent": False, "error": str(e)}
