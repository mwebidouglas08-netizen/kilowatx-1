from sqlalchemy import Column, DateTime, Enum as SQLEnum, Float, ForeignKey, Integer, Numeric, String
from sqlalchemy.sql import func
import enum
from app.database import Base

class RequestStatus(str, enum.Enum):
    PENDING = "pending"
    QUOTED = "quoted"
    ACCEPTED = "accepted"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    APPROVED = "approved"
    DISPUTED = "disputed"

class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    technician_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    issue_type = Column(String(100), nullable=False) # e.g., "Inverter Error", "Panel Cleaning"
    description = Column(String(1000), nullable=True)
    photo_url = Column(String(500), nullable=True)
    estimated_min = Column(Numeric(12, 2), nullable=True)
    estimated_max = Column(Numeric(12, 2), nullable=True)
    quoted_price = Column(Numeric(12, 2), nullable=True)
    status = Column(SQLEnum(RequestStatus), default=RequestStatus.PENDING)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
