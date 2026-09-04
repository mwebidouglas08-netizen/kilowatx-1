import httpx
import logging
from app.config import settings

logger = logging.getLogger(__name__)


class KenyaPowerService:
    """
    Integration with Kenya Power (KPLC) prepaid token API.
    Uses a payment aggregator (Pesapal, Intasend, or Africa's Talking) for token generation.
    """

    def __init__(self):
        self.api_url = settings.KPLC_API_URL
        self.api_key = settings.KPLC_API_KEY

    async def purchase_token(self, meter_number: str, amount_kes: float) -> dict:
        try:
            if not self.api_url or not self.api_key:
                logger.warning("KPLC API not configured. Token generation unavailable.")
                return {
                    "success": False,
                    "token": None,
                    "receipt": None,
                    "meter_number": meter_number,
                    "amount_kes": amount_kes,
                    "error": "KPLC API not configured. Please contact support.",
                }

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/token/purchase",
                    json={
                        "meter_number": meter_number,
                        "amount": amount_kes,
                    },
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                    },
                    timeout=30.0,
                )
                response.raise_for_status()
                data = response.json()

                return {
                    "success": True,
                    "token": data.get("token"),
                    "receipt": data.get("receipt"),
                    "meter_number": meter_number,
                    "amount_kes": amount_kes,
                    "units_kwh": data.get("units_kwh", round(amount_kes / 22.0, 2)),
                }
        except httpx.HTTPStatusError as e:
            logger.error(f"KPLC API error: {e.response.status_code}")
            return {
                "success": False,
                "token": None,
                "receipt": None,
                "meter_number": meter_number,
                "amount_kes": amount_kes,
                "error": "Payment provider returned an error. Please try again.",
            }
        except httpx.RequestError:
            logger.error("KPLC API connection failed")
            return {
                "success": False,
                "token": None,
                "receipt": None,
                "meter_number": meter_number,
                "amount_kes": amount_kes,
                "error": "Unable to connect to payment provider. Please try again later.",
            }
        except Exception as e:
            logger.error("KPLC token purchase failed")
            return {
                "success": False,
                "token": None,
                "receipt": None,
                "meter_number": meter_number,
                "amount_kes": amount_kes,
                "error": "Token purchase failed. Please try again.",
            }


kenya_power_service = KenyaPowerService()
