import httpx
import base64
from datetime import datetime
import logging
from app.config import settings

logger = logging.getLogger(__name__)


class MpesaService:
    BASE_URL = "https://sandbox.safaricom.co.ke"  # Change to https://api.safaricom.co.ke for production

    def __init__(self):
        self.consumer_key = settings.MPESA_CONSUMER_KEY
        self.consumer_secret = settings.MPESA_CONSUMER_SECRET
        self.shortcode = settings.MPESA_SHORTCODE
        self.passkey = settings.MPESA_PASSKEY
        self.callback_url = settings.MPESA_CALLBACK_URL

    async def _get_access_token(self) -> str:
        """Get OAuth access token from Daraja API"""
        credentials = f"{self.consumer_key}:{self.consumer_secret}"
        encoded = base64.b64encode(credentials.encode()).decode()

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.BASE_URL}/oauth/v1/generate?grant_type=client_credentials",
                headers={"Authorization": f"Basic {encoded}"}
            )
            response.raise_for_status()
            return response.json()["access_token"]

    async def generate_password(self) -> str:
        """Generate Lipa Na M-Pesa password"""
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        data = f"{self.shortcode}{self.passkey}{timestamp}"
        return base64.b64encode(data.encode()).decode()

    async def stk_push(self, phone_number: str, amount: float, account_reference: str, description: str) -> dict:
        """Initiate STK Push (Lipa Na M-Pesa Online)"""
        try:
            access_token = await self._get_access_token()
            password = await self.generate_password()
            timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

            # Normalize phone number to 2547XXXXXXXX format
            phone = phone_number.replace("+", "").replace(" ", "")
            if phone.startswith("0"):
                phone = "254" + phone[1:]
            elif phone.startswith("254"):
                pass
            else:
                phone = "254" + phone[-9:]

            payload = {
                "BusinessShortCode": self.shortcode,
                "Password": password,
                "Timestamp": timestamp,
                "TransactionType": "CustomerPayBillOnline",
                "Amount": int(amount),
                "PartyA": phone,
                "PartyB": self.shortcode,
                "PhoneNumber": phone,
                "CallBackURL": self.callback_url,
                "AccountReference": account_reference,
                "TransactionDesc": description,
            }

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.BASE_URL}/mpesa/stkpush/v1/processrequest",
                    json=payload,
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Content-Type": "application/json"
                    }
                )
                response.raise_for_status()
                result = response.json()
                logger.info(f"STK Push initiated: {result}")
                return result
        except Exception as e:
            logger.error(f"STK Push failed: {e}")
            raise

    async def check_transaction_status(self, checkout_request_id: str) -> dict:
        """Query STK Push status"""
        try:
            access_token = await self._get_access_token()
            password = await self.generate_password()
            timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

            payload = {
                "BusinessShortCode": self.shortcode,
                "Password": password,
                "Timestamp": timestamp,
                "CheckoutRequestID": checkout_request_id,
            }

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.BASE_URL}/mpesa/stkpushquery/v1/query",
                    json=payload,
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Content-Type": "application/json"
                    }
                )
                response.raise_for_status()
                return response.json()
        except Exception as e:
            logger.error(f"Status check failed: {e}")
            raise


mpesa_service = MpesaService()
