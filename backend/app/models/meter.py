from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, Numeric, String
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Meter(Base):
    __tablename__ = "meters"

    id = Column(Integer, primary_key=True, index=True)
    meter_id = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    meter_type = Column(String(20), default="smart")  # smart, prepaid, solar
    is_active = Column(Boolean, default=True)
    # Off by default: top-ups mint on-chain energy and must be opt-in.
    auto_topup_enabled = Column(Boolean, default=False, nullable=False)
    auto_topup_threshold = Column(Numeric(18, 6), default=5.0)  # kWh
    auto_topup_amount = Column(Numeric(18, 6), default=20.0)  # kWh
    last_reading = Column(Float, default=0.0)
    last_reading_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    readings = relationship("MeterReading", back_populates="meter")
    user = relationship("User")


class MeterReading(Base):
    __tablename__ = "meter_readings"

    id = Column(Integer, primary_key=True, index=True)
    meter_id = Column(Integer, ForeignKey("meters.id"), nullable=False)
    consumption_kwh = Column(Float, nullable=False)
    voltage = Column(Float, nullable=True)
    current = Column(Float, nullable=True)
    power_factor = Column(Float, nullable=True)
    is_clean_energy = Column(Boolean, default=False)
    tx_hash = Column(String(66), nullable=True)  # Blockchain tx hash
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    meter = relationship("Meter", back_populates="readings")
