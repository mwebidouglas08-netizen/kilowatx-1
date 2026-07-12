from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum as SQLEnum
from sqlalchemy.sql import func
import enum
from app.database import Base


class TransactionType(str, enum.Enum):
    TOPUP = "topup"
    CONSUMPTION = "consumption"
    P2P_PURCHASE = "p2p_purchase"
    P2P_SALE = "p2p_sale"
    UTILITY_PURCHASE = "utility_purchase"
    NFT_MINT = "nft_mint"


class TransactionStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    FAILED = "failed"


class MpesaStatus(str, enum.Enum):
    INITIATED = "initiated"
    SUCCESS = "success"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    meter_id = Column(String(50), nullable=True)
    tx_type = Column(SQLEnum(TransactionType), nullable=False)
    status = Column(SQLEnum(TransactionStatus), default=TransactionStatus.PENDING)
    amount_kwh = Column(Float, nullable=True)
    amount_usd = Column(Float, nullable=True)
    amount_kes = Column(Float, nullable=True)
    tx_hash = Column(String(66), nullable=True)
    block_number = Column(Integer, nullable=True)
    description = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    confirmed_at = Column(DateTime(timezone=True), nullable=True)


class MpesaTransaction(Base):
    __tablename__ = "mpesa_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    phone_number = Column(String(20), nullable=False)
    amount_kes = Column(Float, nullable=False)
    account_reference = Column(String(50), nullable=False)
    transaction_desc = Column(String(200), nullable=True)
    merchant_request_id = Column(String(100), nullable=True)
    checkout_request_id = Column(String(100), unique=True, index=True, nullable=True)
    mpesa_receipt = Column(String(100), nullable=True)
    status = Column(SQLEnum(MpesaStatus), default=MpesaStatus.INITIATED)
    result_code = Column(Integer, nullable=True)
    result_desc = Column(String(500), nullable=True)
    callback_metadata = Column(String(2000), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
