import logging
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.care import RequestStatus, ServiceRequest
from app.models.transaction import Payout, PayoutStatus
from app.models.user import User
from app.services.email import email_service
from app.services.mpesa import mpesa_service
from app.utils.money import round_money, split_with_fee

logger = logging.getLogger(__name__)
router = APIRouter()

PLATFORM_FEE_PERCENT = Decimal("15")


class CareRequestCreate(BaseModel):
    user_id: int
    issue_type: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    estimated_min: float = Field(..., ge=0)
    estimated_max: float = Field(..., ge=0)


class QuoteSubmit(BaseModel):
    technician_id: int
    quoted_price: float = Field(..., gt=0)


class EmailNotification(BaseModel):
    to_email: str = Field(..., max_length=200)
    name: str = Field(..., max_length=100)
    type: str
    reason: Optional[str] = None
    job_type: Optional[str] = None
    customer_name: Optional[str] = None
    tech_name: Optional[str] = None
    amount: Optional[float] = None
    subject: Optional[str] = None
    message: Optional[str] = None


async def _get_request_for_update(db: AsyncSession, request_id: int) -> ServiceRequest:
    result = await db.execute(
        select(ServiceRequest).where(ServiceRequest.id == request_id).with_for_update()
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


def _require_status(req: ServiceRequest, allowed: set[RequestStatus], action: str) -> None:
    if req.status not in allowed:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot {action}: request is '{req.status.value}'.",
        )


@router.post("/request")
async def create_care_request(request: CareRequestCreate, db: AsyncSession = Depends(get_db)):
    if request.estimated_max < request.estimated_min:
        raise HTTPException(status_code=422, detail="estimated_max must be >= estimated_min")

    user = (await db.execute(select(User).where(User.id == request.user_id))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    new_request = ServiceRequest(
        user_id=request.user_id,
        issue_type=request.issue_type,
        description=request.description,
        estimated_min=request.estimated_min,
        estimated_max=request.estimated_max,
        status=RequestStatus.PENDING,
    )
    db.add(new_request)
    await db.commit()
    await db.refresh(new_request)
    return {
        "success": True,
        "request_id": new_request.id,
        "message": "Request broadcasted to nearby technicians.",
    }


@router.get("/requests/available")
async def get_available_requests(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ServiceRequest)
        .where(ServiceRequest.status == RequestStatus.PENDING)
        .order_by(ServiceRequest.created_at.asc())
        .limit(100)
    )
    return {"requests": result.scalars().all()}


@router.post("/request/{request_id}/quote")
async def submit_quote(request_id: int, quote: QuoteSubmit, db: AsyncSession = Depends(get_db)):
    req = await _get_request_for_update(db, request_id)
    _require_status(req, {RequestStatus.PENDING, RequestStatus.QUOTED}, "submit a quote")

    technician = (await db.execute(select(User).where(User.id == quote.technician_id))).scalar_one_or_none()
    if not technician:
        raise HTTPException(status_code=404, detail="Technician not found")

    req.technician_id = quote.technician_id
    req.quoted_price = round_money(quote.quoted_price)
    req.status = RequestStatus.QUOTED
    await db.commit()
    return {"success": True, "message": "Quote submitted to user."}


@router.post("/request/{request_id}/complete")
async def mark_completed(request_id: int, db: AsyncSession = Depends(get_db)):
    req = await _get_request_for_update(db, request_id)
    _require_status(req, {RequestStatus.ACCEPTED, RequestStatus.IN_PROGRESS}, "mark as complete")
    req.status = RequestStatus.COMPLETED
    await db.commit()
    return {"success": True, "message": "Job marked complete. Awaiting user approval for escrow release."}


@router.post("/request/{request_id}/approve")
async def approve_and_release(request_id: int, db: AsyncSession = Depends(get_db)):
    """Approve a completed job and release escrow to the technician.

    Idempotent: the Payout row is unique per request, so a retry resumes the
    same payout instead of paying twice.
    """
    req = await _get_request_for_update(db, request_id)
    if req.status == RequestStatus.APPROVED:
        return {"success": True, "message": "Job already approved; payout recorded."}
    _require_status(req, {RequestStatus.COMPLETED}, "approve")
    if not req.technician_id or not req.quoted_price:
        raise HTTPException(status_code=422, detail="Request has no accepted quote")

    net, fee = split_with_fee(req.quoted_price, PLATFORM_FEE_PERCENT)

    payout = (await db.execute(select(Payout).where(Payout.service_request_id == request_id))).scalar_one_or_none()
    if payout is None:
        payout = Payout(
            service_request_id=request_id,
            technician_id=req.technician_id,
            gross_amount=round_money(req.quoted_price),
            platform_fee=fee,
            net_amount=net,
            status=PayoutStatus.PENDING,
        )
        db.add(payout)

    if payout.status == PayoutStatus.SUCCESS:
        req.status = RequestStatus.APPROVED
        await db.commit()
        return {"success": True, "message": "Escrow already released.", "payout_id": payout.id}

    technician = (await db.execute(select(User).where(User.id == req.technician_id))).scalar_one_or_none()
    if not technician or not technician.mpesa_number:
        raise HTTPException(status_code=422, detail="Technician has no M-Pesa number on file")

    try:
        result = await mpesa_service.b2c_payment(
            phone_number=technician.mpesa_number,
            amount=float(net),
            occasion=f"KilowattX Care Payout - Request #{request_id}",
            remarks=f"Payment for {req.issue_type} service"[:100],
        )
        payout.status = PayoutStatus.SUCCESS
        payout.mpesa_conversation_id = result.get("ConversationID")
        payout.error = None
    except Exception as exc:
        logger.exception("Technician payout failed for request %s", request_id)
        payout.status = PayoutStatus.FAILED
        payout.error = str(exc)[:500]
        await db.commit()
        raise HTTPException(
            status_code=502,
            detail="Payout failed. The job stays completed and can be retried.",
        )

    req.status = RequestStatus.APPROVED
    await db.commit()
    return {
        "success": True,
        "message": f"Payment of KES {net} released to technician ({fee} platform fee).",
        "payout_id": payout.id,
    }


@router.get("/email/status")
async def email_status():
    """Diagnostic: report which email transport is configured (no secrets)."""
    from app.config import settings as cfg

    return {
        "smtp_configured": bool(cfg.SMTP_HOST and cfg.SMTP_USER),
        "resend_configured": bool(cfg.RESEND_API_KEY),
        "email_from": cfg.EMAIL_FROM,
        "transport_priority": "SMTP (primary) -> Resend API (fallback)",
    }


@router.post("/email/notify")
async def send_email_notification(notification: EmailNotification):
    """Send a templated email. Note: restrict this route before exposing it publicly."""
    try:
        if notification.type == "application_received":
            success = email_service.send_application_received(notification.to_email, notification.name)
        elif notification.type == "application_approved":
            success = email_service.send_application_approved(notification.to_email, notification.name)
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
                notification.to_email,
                notification.name,
                notification.job_type,
                notification.tech_name,
                notification.amount,
            )
        elif notification.type == "admin_contact":
            import html as html_lib

            subject = html_lib.escape(notification.subject or "Message from KilowattX Admin")
            body = html_lib.escape(notification.message or notification.reason or "Hello from KilowattX")
            name = html_lib.escape(notification.name)
            html = (
                "<div style='font-family:Arial,sans-serif;padding:20px'>"
                f"<h2>{subject}</h2><p>Hi {name},</p><p>{body}</p>"
                "<p style='color:#64748b;font-size:12px'>- KilowattX Admin</p></div>"
            )
            success = email_service._send_email(
                notification.to_email, notification.subject or "Message from KilowattX Admin", html
            )
        elif notification.type == "household_welcome":
            success = email_service.send_household_welcome(notification.to_email, notification.name)
        elif notification.type == "household_update":
            success = email_service.send_household_update(notification.to_email, notification.name)
        else:
            raise HTTPException(status_code=400, detail=f"Unknown notification type: {notification.type}")

        if not success:
            detail = getattr(email_service, "last_error", "") or "Unknown error"
            return {"success": True, "email_sent": False, "reason": f"Email send failed: {detail}"}
        return {"success": True, "email_sent": True}
    except HTTPException:
        raise
    except Exception:
        logger.exception("Email notification failed")
        return {"success": False, "email_sent": False, "error": "Email notification failed"}
