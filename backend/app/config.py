from functools import lru_cache
from typing import List, Optional
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment / .env file.

    All fields are read once via pydantic-settings (do not mix os.getenv,
    which bypasses validation and defaults).
    """

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    # App
    APP_NAME: str = "KilowattX Backend"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    API_PREFIX: str = "/api/v1"
    LOG_LEVEL: str = "INFO"

    # Database / cache
    DATABASE_URL: str = ""
    REDIS_URL: str = ""

    # Blockchain
    RPC_URL: str = "https://sepolia.base.org"
    CHAIN_ID: int = 84532
    ORACLE_PRIVATE_KEY: str = ""
    ENERGY_TOKEN_ADDRESS: str = ""
    METER_MANAGER_ADDRESS: str = ""

    # M-Pesa (Safaricom Daraka)
    MPESA_ENVIRONMENT: str = "sandbox"  # sandbox | production
    MPESA_CONSUMER_KEY: str = ""
    MPESA_CONSUMER_SECRET: str = ""
    MPESA_SHORTCODE: str = "174379"
    MPESA_PASSKEY: str = ""
    MPESA_CALLBACK_URL: str = ""
    MPESA_CALLBACK_TOKEN: str = ""
    MPESA_INITIATOR_NAME: str = "testapi"
    MPESA_INITIATOR_PASSWORD: str = ""
    MPESA_SECURITY_CREDENTIAL: str = ""

    # Kenya Power (KPLC)
    KPLC_API_URL: str = ""
    KPLC_API_KEY: str = ""

    # Carbon registry
    CARBON_REGISTRY_API_URL: str = ""
    CARBON_REGISTRY_API_KEY: str = ""

    # Email
    RESEND_API_KEY: str = ""
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASS: str = ""
    EMAIL_FROM: str = "noreply@kilowattx.com"
    EMAIL_FROM_NAME: str = "KilowattX"

    # Frontend / CORS (comma-separated list of allowed origins)
    FRONTEND_URL: str = "http://localhost:3000"
    CORS_ORIGINS: str = ""

    # IoT meter authentication
    METER_AUTH_REQUIRED: bool = False
    METER_HMAC_SECRET: str = ""

    # Ops
    ORACLE_API_KEY: str = ""
    KEEPER_ENABLED: bool = True
    AUTO_TOPUP_ENABLED: bool = False

    # Security
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Energy economics (single source of truth; KES per kWh, integer-based)
    KES_PER_KWH: float = Field(default=25.0, gt=0)

    @field_validator("ENVIRONMENT")
    @classmethod
    def _validate_environment(cls, v: str) -> str:
        allowed = {"development", "staging", "production", "test"}
        if v.lower() not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of {sorted(allowed)}")
        return v.lower()

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def allowed_origins(self) -> List[str]:
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        if not origins:
            origins = [self.FRONTEND_URL.rstrip("/")]
        return origins

    @property
    def mpesa_base_url(self) -> str:
        return (
            "https://api.safaricom.co.ke"
            if self.MPESA_ENVIRONMENT == "production"
            else "https://sandbox.safaricom.co.ke"
        )

    def require(self, *names: str) -> None:
        """Fail fast when a feature is used without its required settings."""
        missing = [n for n in names if not getattr(self, n, "")]
        if missing:
            raise RuntimeError(f"Missing required configuration: {', '.join(missing)}")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
