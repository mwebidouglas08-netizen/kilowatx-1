from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class EnergyBalanceResponse(BaseModel):
    wallet_address: str
    balance_kwh: float
    balance_usd: float


class MeterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meter_id: str
    user_id: int
    meter_type: str
    is_active: bool
    auto_topup_enabled: bool
    last_reading: Optional[float] = None
    last_reading_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    tx_type: str
    status: str
    amount_kwh: Optional[float] = None
    amount_kes: Optional[float] = None
    tx_hash: Optional[str] = None
    description: Optional[str] = None
    created_at: Optional[datetime] = None


class ReadingPoint(BaseModel):
    consumption_kwh: float
    voltage: Optional[float] = None
    current: Optional[float] = None
    recorded_at: Optional[str] = None


class MeterReadingsResponse(BaseModel):
    meter_id: str
    hours: int
    readings: List[ReadingPoint]


class CarbonImpactResponse(BaseModel):
    user_id: int
    total_clean_energy_kwh: float
    co2_offset_kg: float
    carbon_credits: float
    trees_equivalent: int
