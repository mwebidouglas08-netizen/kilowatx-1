from pydantic import BaseModel, Field
from typing import Optional


class MpesaStkPushRequest(BaseModel):
    phone_number: str = Field(..., pattern=r"^\+?254\d{9}$")
    amount_kes: float = Field(..., gt=0)
    account_reference: str = Field(default="KilowattX")
    transaction_desc: str = Field(default="Energy Top-Up")


class MpesaCallbackResult(BaseModel):
    MerchantRequestID: str
    CheckoutRequestID: str
    ResultCode: int
    ResultDesc: str
    CallbackMetadata: Optional[dict] = None


class MpesaCallback(BaseModel):
    Body: dict
    # Structure: {"Body": {"stkCallback": {...}}}
