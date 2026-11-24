from fastapi import APIRouter
from app.api import auth, care, dashboard, iot, mpesa, oracle, utility

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Auth"])

api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
api_router.include_router(iot.router, prefix="/iot", tags=["IoT"])
api_router.include_router(oracle.router, prefix="/oracle", tags=["Oracle"])
api_router.include_router(mpesa.router, prefix="/mpesa", tags=["M-Pesa"])
api_router.include_router(utility.router, prefix="/utility", tags=["Utility"])
api_router.include_router(care.router, prefix="/care", tags=["Care"])
