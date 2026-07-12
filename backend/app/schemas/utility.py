from pydantic import BaseModel, Field
from typing import Optional


class UtilityPurchaseRequest(BaseModel):
    provider: str = Field(default="Kenya Power")
    meter_number: str = Field(..., min_length=10, max_length=20)
    amount_kes: float = Field(..., gt=0)
    phone_number: Optional[str] = None


class UtilityPurchaseResponse(BaseModel):
    success: bool
    token: Optional[str] = None
    mpesa_ref: Optional[str] = None
    amount_kes: float
    provider: str
    message: str
