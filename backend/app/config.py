from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    APP_NAME: str = "KilowattX Backend"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production")
    DEBUG: bool = False
    API_PREFIX: str = "/api/v1"

    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    REDIS_URL: str = os.getenv("REDIS_URL", "")

    RPC_URL: str = os.getenv("RPC_URL", "https://sepolia.base.org")
    CHAIN_ID: int = int(os.getenv("CHAIN_ID", "84532"))
    ORACLE_PRIVATE_KEY: str = os.getenv("ORACLE_PRIVATE_KEY", "")
    ENERGY_TOKEN_ADDRESS: str = os.getenv("ENERGY_TOKEN_ADDRESS", "")
    METER_MANAGER_ADDRESS: str = os.getenv("METER_MANAGER_ADDRESS", "")

    MPESA_CONSUMER_KEY: str = os.getenv("MPESA_CONSUMER_KEY", "")
    MPESA_CONSUMER_SECRET: str = os.getenv("MPESA_CONSUMER_SECRET", "")
    MPESA_SHORTCODE: str = os.getenv("MPESA_SHORTCODE", "174379")
    MPESA_PASSKEY: str = os.getenv("MPESA_PASSKEY", "")
    MPESA_CALLBACK_URL: str = os.getenv("MPESA_CALLBACK_URL", "")
    MPESA_INITIATOR_NAME: str = os.getenv("MPESA_INITIATOR_NAME", "testapi")
    MPESA_INITIATOR_PASSWORD: str = os.getenv("MPESA_INITIATOR_PASSWORD", "")

    KPLC_API_URL: str = os.getenv("KPLC_API_URL", "")
    KPLC_API_KEY: str = os.getenv("KPLC_API_KEY", "")

    CARBON_REGISTRY_API_URL: str = os.getenv("CARBON_REGISTRY_API_URL", "")
    CARBON_REGISTRY_API_KEY: str = os.getenv("CARBON_REGISTRY_API_KEY", "")

    EMAIL_PROVIDER: str = os.getenv("EMAIL_PROVIDER", "sendgrid")
    SENDGRID_API_KEY: str = os.getenv("SENDGRID_API_KEY", "")
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASS: str = os.getenv("SMTP_PASS", "")
    EMAIL_FROM: str = os.getenv("EMAIL_FROM", "noreply@kilowattx.com")
    EMAIL_FROM_NAME: str = os.getenv("EMAIL_FROM_NAME", "KilowattX")

    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "https://kilowattx-user-frontend-rouge.vercel.app")

    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
