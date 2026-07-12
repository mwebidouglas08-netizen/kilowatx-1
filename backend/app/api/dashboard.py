from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.user import User
from app.models.meter import Meter, MeterReading
from app.models.transaction import Transaction
from app.services.blockchain import blockchain_service
from app.services.carbon import carbon_service
from typing import List
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/balance/{wallet_address}")
async def get_energy_balance(wallet_address: str):
    """Get energy token balance for a wallet"""
    balance = await blockchain_service.get_energy_balance(wallet_address)
    return {
        "wallet_address": wallet_address,
        "balance_kwh": balance,
        "balance_usd": balance * 0.15,  # Approximate conversion
    }


@router.get("/meters/{user_id}")
async def get_user_meters(user_id: int, db: AsyncSession = Depends(get_db)):
    """Get all meters for a user"""
    result = await db.execute(
        select(Meter).where(Meter.user_id == user_id)
    )
    meters = result.scalars().all()
    return {"meters": meters}


@router.get("/transactions/{user_id}")
async def get_user_transactions(user_id: int, limit: int = 50, db: AsyncSession = Depends(get_db)):
    """Get transaction history for a user"""
    result = await db.execute(
        select(Transaction)
        .where(Transaction.user_id == user_id)
        .order_by(Transaction.created_at.desc())
        .limit(limit)
    )
    transactions = result.scalars().all()
    return {"transactions": transactions}


@router.get("/carbon/{user_id}")
async def get_carbon_impact(user_id: int, db: AsyncSession = Depends(get_db)):
    """Get carbon impact for a user based on clean energy consumption"""
    # Sum all clean energy readings
    result = await db.execute(
        select(MeterReading).join(Meter).where(
            Meter.user_id == user_id,
            MeterReading.is_clean_energy == True
        )
    )
    readings = result.scalars().all()
    total_clean_kwh = sum(r.consumption_kwh for r in readings)

    co2_offset_kg = carbon_service.calculate_co2_offset(total_clean_kwh)
    credits = carbon_service.calculate_carbon_credits(co2_offset_kg)

    return {
        "user_id": user_id,
        "total_clean_energy_kwh": total_clean_kwh,
        "co2_offset_kg": co2_offset_kg,
        "carbon_credits": credits,
        "trees_equivalent": int(co2_offset_kg / 22.6),  # 1 tree absorbs ~22.6 kg CO2/year
    }


@router.get("/meter-readings/{meter_id}")
async def get_meter_readings(meter_id: str, hours: int = 24, db: AsyncSession = Depends(get_db)):
    """Get meter readings for the last N hours"""
    from datetime import datetime, timedelta
    from sqlalchemy.sql import func

    result = await db.execute(
        select(Meter).where(Meter.meter_id == meter_id)
    )
    meter = result.scalar_one_or_none()
    if not meter:
        raise HTTPException(status_code=404, detail="Meter not found")

    cutoff = datetime.utcnow() - timedelta(hours=hours)
    result = await db.execute(
        select(MeterReading)
        .where(
            MeterReading.meter_id == meter.id,
            MeterReading.recorded_at >= cutoff
        )
        .order_by(MeterReading.recorded_at.asc())
    )
    readings = result.scalars().all()

    return {
        "meter_id": meter_id,
        "hours": hours,
        "readings": [
            {
                "consumption_kwh": r.consumption_kwh,
                "voltage": r.voltage,
                "current": r.current,
                "recorded_at": r.recorded_at.isoformat(),
            }
            for r in readings
        ]
    }
