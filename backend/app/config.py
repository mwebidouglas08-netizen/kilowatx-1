from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # App
    APP_NAME: str = "KilowattX Backend"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    API_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/kilowattx"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Blockchain
    RPC_URL: str = "https://sepolia.base.org"
    CHAIN_ID: int = 84532
    ORACLE_PRIVATE_KEY: str = ""
    ENERGY_TOKEN_ADDRESS: str = ""
    METER_MANAGER_ADDRESS: str = ""

    # M-Pesa
    MPESA_CONSUMER_KEY: str = ""
    MPESA_CONSUMER_SECRET: str = ""
    MPESA_SHORTCODE: str = "174379"
    MPESA_PASSKEY: str = ""
    MPESA_CALLBACK_URL: str = ""
    MPESA_INITIATOR_NAME: str = "testapi"
    MPESA_INITIATOR_PASSWORD: str = ""

    # Kenya Power
    KPLC_API_URL: str = ""
    KPLC_API_KEY: str = ""

    # Carbon Registry
    CARBON_REGISTRY_API_URL: str = ""
    CARBON_REGISTRY_API_KEY: str = ""

    # Frontend CORS
    FRONTEND_URL: str = "http://localhost:3000"

    # Security
    SECRET_KEY: str = "change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
