import base64
import logging
from datetime import datetime, timedelta
from typing import Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


def normalize_phone(phone_number: str) -> str:
    """Normalize Kenyan MSISDN to 2547XXXXXXXX / 2541XXXXXXXX.

    Accepts +254..., 254..., 0..., or a bare 9-digit subscriber number.
    Raises ValueError for anything that cannot be a valid Kenyan mobile.
    """
    digits = "".join(ch for ch in (phone_number or "") if ch.isdigit())
    if digits.startswith("254"):
        candidate = digits
    elif digits.startswith("0"):
        candidate = "254" + digits[1:]
    elif len(digits) == 9:
        candidate = "254" + digits
    else:
        raise ValueError("Invalid phone number")

    if len(candidate) != 12 or not candidate.startswith("254"):
        raise ValueError("Invalid phone number")

    prefix = candidate[3:6]
    if prefix not in {"700", "701", "702", "703", "704", "705", "706", "707", "708", "709",
                      "710", "711", "712", "713", "714", "715", "716", "717", "718", "719",
                      "720", "721", "722", "723", "724", "725", "726", "727", "728", "729",
                      "740", "741", "742", "743", "745", "746", "748", "757", "758", "759",
                      "768", "769", "790", "791", "792", "795", "796", "797", "798", "799",
                      "110", "111", "112", "113", "114", "115"}:
        raise ValueError("Invalid phone number")
    return candidate


class MpesaService:
    def __init__(self) -> None:
        self.consumer_key = settings.MPESA_CONSUMER_KEY
        self.consumer_secret = settings.MPESA_CONSUMER_SECRET
        self.shortcode = settings.MPESA_SHORTCODE
        self.passkey = settings.MPESA_PASSKEY
        self.callback_url = settings.MPESA_CALLBACK_URL
        self.base_url = settings.mpesa_base_url
        self._token: Optional[str] = None
        self._token_expiry: Optional[datetime] = None

    def _require_config(self, *values: str) -> None:
        if not all(values):
            raise RuntimeError("M-Pesa is not configured")

    async def _get_access_token(self, force_refresh: bool = False) -> str:
        now = datetime.now()
        if self._token and self._token_expiry and now < self._token_expiry and not force_refresh:
            return self._token

        self._require_config(self.consumer_key, self.consumer_secret)
        credentials = f"{self.consumer_key}:{self.consumer_secret}"
        encoded = base64.b64encode(credentials.encode()).decode()

        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(
                f"{self.base_url}/oauth/v1/generate?grant_type=client_credentials",
                headers={"Authorization": f"Basic {encoded}"},
            )
            response.raise_for_status()
            payload = response.json()
            self._token = payload["access_token"]
            # Safaricom tokens last ~1 hour; refresh with a 5 minute safety margin.
            self._token_expiry = now + timedelta(seconds=int(payload.get("expires_in", 3599)) - 300)
            return self._token

    def generate_password(self, timestamp: str) -> str:
        self._require_config(self.shortcode, self.passkey)
        data = f"{self.shortcode}{self.passkey}{timestamp}"
        return base64.b64encode(data.encode()).decode()

    async def stk_push(self, phone_number: str, amount: float, account_reference: str, description: str) -> dict:
        self._require_config(self.consumer_key, self.consumer_secret, self.passkey, self.callback_url)
        phone = normalize_phone(phone_number)
        amount_kes = int(round(amount))
        if amount_kes <= 0:
            raise ValueError("Amount must be greater than zero")

        access_token = await self._get_access_token()
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        payload = {
            "BusinessShortCode": self.shortcode,
            "Password": self.generate_password(timestamp),
            "Timestamp": timestamp,
            "TransactionType": "CustomerPayBillOnline",
            "Amount": amount_kes,
            "PartyA": phone,
            "PartyB": self.shortcode,
            "PhoneNumber": phone,
            "CallBackURL": self.callback_url,
            "AccountReference": account_reference[:12],
            "TransactionDesc": description[:100],
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.base_url}/mpesa/stkpush/v1/processrequest",
                json=payload,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            response.raise_for_status()
            result = response.json()
            logger.info("STK push initiated: %s", result.get("CheckoutRequestID"))
            return result

    async def check_transaction_status(self, checkout_request_id: str) -> dict:
        access_token = await self._get_access_token()
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        payload = {
            "BusinessShortCode": self.shortcode,
            "Password": self.generate_password(timestamp),
            "Timestamp": timestamp,
            "CheckoutRequestID": checkout_request_id,
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.base_url}/mpesa/stkpushquery/v1/query",
                json=payload,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            response.raise_for_status()
            return response.json()

    async def b2c_payment(self, phone_number: str, amount: float, occasion: str, remarks: str) -> dict:
        self._require_config(self.shortcode, settings.MPESA_SECURITY_CREDENTIAL or settings.MPESA_INITIATOR_PASSWORD)
        phone = normalize_phone(phone_number)
        amount_kes = int(round(amount))
        if amount_kes <= 0:
            raise ValueError("Amount must be greater than zero")
        if not self.callback_url:
            raise RuntimeError("M-Pesa callback URL is required for B2C result delivery")

        access_token = await self._get_access_token()
        payload = {
            "InitiatorName": settings.MPESA_INITIATOR_NAME,
            "SecurityCredential": settings.MPESA_SECURITY_CREDENTIAL or settings.MPESA_INITIATOR_PASSWORD,
            "CommandID": "BusinessPayment",
            "Amount": amount_kes,
            "PartyA": self.shortcode,
            "PartyB": phone,
            "Remarks": remarks[:100],
            "QueueTimeOutURL": f"{self.callback_url}/timeout",
            "ResultURL": f"{self.callback_url}/result",
            "Occasion": occasion[:100],
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.base_url}/mpesa/b2c/v1/paymentrequest",
                json=payload,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            response.raise_for_status()
            result = response.json()
            logger.info("B2C payment initiated: %s", result.get("ConversationID"))
            return result


mpesa_service = MpesaService()
