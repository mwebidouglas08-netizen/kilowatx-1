import logging
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.meter import Meter, MeterReading
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.dashboard import (
    CarbonImpactResponse,
    EnergyBalanceResponse,
    MeterReadingsResponse,
    MeterResponse,
    TransactionResponse,
)
from app.services.blockchain import blockchain_service
from app.services.carbon import carbon_service
from app.utils.security import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

USD_PER_KWH = 0.15  # display-only conversion; authoritative price is settings.KES_PER_KWH


@router.get("/balance/{wallet_address}", response_model=EnergyBalanceResponse)
async def get_energy_balance(wallet_address: str, _user=Depends(get_current_user)):
    """Energy token balance for a wallet (authenticated)."""
    if not wallet_address.startswith("0x") or len(wallet_address) != 42:
        raise HTTPException(status_code=422, detail="Invalid wallet address")
    balance = await blockchain_service.get_energy_balance(wallet_address)
    return EnergyBalanceResponse(
        wallet_address=wallet_address,
        balance_kwh=balance,
        balance_usd=round(balance * USD_PER_KWH, 4),
    )


@router.get("/meters/{user_id}", response_model=List[MeterResponse])
async def get_user_meters(user_id: int, db: AsyncSession = Depends(get_db), _user=Depends(get_current_user)):
    result = await db.execute(select(Meter).where(Meter.user_id == user_id))
    meters = result.scalars().all()
    return [MeterResponse.model_validate(m, from_attributes=True) for m in meters]


@router.get("/transactions/{user_id}", response_model=List[TransactionResponse])
async def get_user_transactions(
    user_id: int,
    limit: int = Query(default=50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    result = await db.execute(
        select(Transaction)
        .where(Transaction.user_id == user_id)
        .order_by(Transaction.created_at.desc())
        .limit(limit)
    )
    transactions = result.scalars().all()
    return [TransactionResponse.model_validate(t, from_attributes=True) for t in transactions]


@router.get("/carbon/{user_id}", response_model=CarbonImpactResponse)
async def get_carbon_impact(user_id: int, db: AsyncSession = Depends(get_db), _user=Depends(get_current_user)):
    """Aggregate clean energy in SQL rather than loading every reading in Python."""
    total_clean_kwh = (
        await db.execute(
            select(func.coalesce(func.sum(MeterReading.consumption_kwh), 0.0))
            .join(Meter, MeterReading.meter_id == Meter.id)
            .where(Meter.user_id == user_id, MeterReading.is_clean_energy.is_(True))
        )
    ).scalar_one()

    co2_offset_kg = carbon_service.calculate_co2_offset(float(total_clean_kwh))
    credits = carbon_service.calculate_carbon_credits(co2_offset_kg)

    return CarbonImpactResponse(
        user_id=user_id,
        total_clean_energy_kwh=float(total_clean_kwh),
        co2_offset_kg=co2_offset_kg,
        carbon_credits=credits,
        trees_equivalent=int(co2_offset_kg / 22.6),
    )


@router.get("/meter-readings/{meter_id}", response_model=MeterReadingsResponse)
async def get_meter_readings(
    meter_id: str,
    hours: int = Query(default=24, ge=1, le=24 * 31),
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    meter = (
        await db.execute(select(Meter).where(Meter.meter_id == meter_id))
    ).scalar_one_or_none()
    if not meter:
        raise HTTPException(status_code=404, detail="Meter not found")

    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    result = await db.execute(
        select(MeterReading)
        .where(MeterReading.meter_id == meter.id, MeterReading.recorded_at >= cutoff)
        .order_by(MeterReading.recorded_at.asc())
    )
    readings = result.scalars().all()
    return MeterReadingsResponse(
        meter_id=meter_id,
        hours=hours,
        readings=[
            {
                "consumption_kwh": r.consumption_kwh,
                "voltage": r.voltage,
                "current": r.current,
                "recorded_at": r.recorded_at.isoformat() if r.recorded_at else None,
            }
            for r in readings
        ],
    )
