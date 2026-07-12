from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class MeterCreate(BaseModel):
    meter_id: str = Field(..., min_length=3, max_length=50)
    user_id: int
    meter_type: str = "smart"
    auto_topup_enabled: bool = True
    auto_topup_threshold: float = 5.0
    auto_topup_amount: float = 20.0


class MeterResponse(BaseModel):
    id: int
    meter_id: str
    user_id: int
    meter_type: str
    is_active: bool
    auto_topup_enabled: bool
    last_reading: float
    last_reading_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class MeterReadingCreate(BaseModel):
    meter_id: str
    consumption_kwh: float
    voltage: Optional[float] = None
    current: Optional[float] = None
    power_factor: Optional[float] = None
    is_clean_energy: bool = False
