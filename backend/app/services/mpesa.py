import httpx
import base64
from datetime import datetime
import logging
from app.config import settings

logger = logging.getLogger(__name__)


class MpesaService:
    BASE_URL = "https://api.safaricom.co.ke"

    def __init__(self):
        self.consumer_key = settings.MPESA_CONSUMER_KEY
        self.consumer_secret = settings.MPESA_CONSUMER_SECRET
        self.shortcode = settings.MPESA_SHORTCODE
        self.passkey = settings.MPESA_PASSKEY
        self.callback_url = settings.MPESA_CALLBACK_URL

    async def _get_access_token(self) -> str:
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
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        data = f"{self.shortcode}{self.passkey}{timestamp}"
        return base64.b64encode(data.encode()).decode()

    async def stk_push(self, phone_number: str, amount: float, account_reference: str, description: str) -> dict:
        try:
            access_token = await self._get_access_token()
            password = await self.generate_password()
            timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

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
                logger.info("STK Push initiated successfully")
                return result
        except Exception as e:
            logger.error("STK Push failed")
            raise

    async def check_transaction_status(self, checkout_request_id: str) -> dict:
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
            logger.error("Status check failed")
            raise

    async def b2c_payment(self, phone_number: str, amount: float, occasion: str, remarks: str) -> dict:
        try:
            access_token = await self._get_access_token()

            phone = phone_number.replace("+", "").replace(" ", "")
            if phone.startswith("0"):
                phone = "254" + phone[1:]
            elif not phone.startswith("254"):
                phone = "254" + phone[-9:]

            payload = {
                "InitiatorName": settings.MPESA_INITIATOR_NAME,
                "SecurityCredential": settings.MPESA_INITIATOR_PASSWORD,
                "CommandID": "BusinessPayment",
                "Amount": int(amount),
                "PartyA": self.shortcode,
                "PartyB": phone,
                "Remarks": remarks,
                "QueueTimeOutURL": self.callback_url,
                "ResultURL": self.callback_url,
                "Occasion": occasion,
            }

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.BASE_URL}/mpesa/b2c/payment/v1/request",
                    json=payload,
                    headers={
                        "Authorization": f"Bearer {access_token}",
                        "Content-Type": "application/json"
                    }
                )
                response.raise_for_status()
                result = response.json()
                logger.info("B2C payment initiated successfully")
                return result
        except Exception as e:
            logger.error("B2C payment failed")
            raise


mpesa_service = MpesaService()
