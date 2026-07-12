import httpx
import logging
from app.config import settings

logger = logging.getLogger(__name__)

# Average CO2 emissions per kWh from grid electricity (varies by country)
# Kenya grid: ~0.3 kg CO2/kWh (mostly hydro/geothermal)
CO2_PER_KWH_GRID = 0.3  # kg
CO2_PER_KWH_SOLAR = 0.0  # kg (clean energy)


class CarbonService:
    """
    Carbon Credit Generation Service.
    Calculates CO2 offset from clean energy consumption and mints credits.
    In production, integrate with Toucan Protocol, Verra, or Gold Standard.
    """

    def __init__(self):
        self.api_url = settings.CARBON_REGISTRY_API_URL
        self.api_key = settings.CARBON_REGISTRY_API_KEY

    def calculate_co2_offset(self, clean_energy_kwh: float) -> float:
        """
        Calculate CO2 offset in kg.
        Formula: clean_kwh * (grid_emissions - solar_emissions)
        """
        return clean_energy_kwh * CO2_PER_KWH_GRID

    def calculate_carbon_credits(self, co2_kg: float) -> float:
        """
        Convert CO2 kg to carbon credits (toucan).
        1 TCO2 = 1 credit. 1 kg = 0.001 credits.
        """
        return co2_kg / 1000.0

    async def mint_carbon_credits(self, user_id: int, clean_energy_kwh: float) -> dict:
        """
        Mint carbon credits for clean energy consumption.
        MOCK implementation - integrate with real registry in production.
        """
        try:
            co2_offset_kg = self.calculate_co2_offset(clean_energy_kwh)
            credits = self.calculate_carbon_credits(co2_offset_kg)

            logger.info(f"Carbon credits minted: user={user_id}, kwh={clean_energy_kwh}, "
                       f"co2={co2_offset_kg}kg, credits={credits}")

            # MOCK: In production, call Toucan/Verra API
            return {
                "success": True,
                "user_id": user_id,
                "clean_energy_kwh": clean_energy_kwh,
                "co2_offset_kg": co2_offset_kg,
                "carbon_credits": credits,
                "registry": "Toucan Protocol (Mock)",
                "credit_id": f"TCO2-{user_id}-{int(co2_offset_kg * 1000)}",
            }
        except Exception as e:
            logger.error(f"Carbon credit minting failed: {e}")
            raise


carbon_service = CarbonService()
