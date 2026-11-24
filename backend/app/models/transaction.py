from sqlalchemy import JSON, Column, DateTime, Enum as SQLEnum, Float, ForeignKey, Integer, Numeric, String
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
    amount_kwh = Column(Numeric(18, 6), nullable=True)
    amount_usd = Column(Numeric(12, 2), nullable=True)
    amount_kes = Column(Numeric(12, 2), nullable=True)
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
    amount_kes = Column(Numeric(12, 2), nullable=False)
    account_reference = Column(String(50), nullable=False)
    transaction_desc = Column(String(200), nullable=True)
    merchant_request_id = Column(String(100), nullable=True)
    checkout_request_id = Column(String(100), unique=True, index=True, nullable=True)
    mpesa_receipt = Column(String(100), nullable=True)
    status = Column(SQLEnum(MpesaStatus), default=MpesaStatus.INITIATED)
    result_code = Column(Integer, nullable=True)
    result_desc = Column(String(500), nullable=True)
    callback_metadata = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)


class PayoutStatus(str, enum.Enum):
    PENDING = "pending"
    SUCCESS = "success"
    FAILED = "failed"


class Payout(Base):
    """Outbound payout ledger (e.g. technician escrow release).

    One row per service request enforces idempotency: a retry updates the
    same row instead of paying twice.
    """

    __tablename__ = "payouts"

    id = Column(Integer, primary_key=True, index=True)
    service_request_id = Column(Integer, ForeignKey("service_requests.id"), unique=True, index=True, nullable=False)
    technician_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    gross_amount = Column(Numeric(12, 2), nullable=False)
    platform_fee = Column(Numeric(12, 2), nullable=False)
    net_amount = Column(Numeric(12, 2), nullable=False)
    status = Column(SQLEnum(PayoutStatus), default=PayoutStatus.PENDING, nullable=False)
    mpesa_conversation_id = Column(String(100), nullable=True)
    mpesa_receipt = Column(String(100), nullable=True)
    error = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
