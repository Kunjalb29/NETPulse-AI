import enum
from sqlalchemy import Column, Integer, String, Float, DateTime, Enum as SAEnum, Text, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base


class DeviceType(str, enum.Enum):
    ROUTER = "router"
    SWITCH = "switch"
    SERVER = "server"
    FIREWALL = "firewall"
    VIRTUAL_MACHINE = "virtual_machine"
    OTHER = "other"


class DeviceStatus(str, enum.Enum):
    ONLINE = "online"
    OFFLINE = "offline"
    DEGRADED = "degraded"
    MAINTENANCE = "maintenance"
    UNKNOWN = "unknown"


class Device(Base):
    __tablename__ = "devices"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    type = Column(SAEnum(DeviceType), nullable=False, default=DeviceType.OTHER)
    status = Column(SAEnum(DeviceStatus), nullable=False, default=DeviceStatus.UNKNOWN)
    ip_address = Column(String(50), unique=True, nullable=False, index=True)
    location = Column(String(255))
    vendor = Column(String(100))
    model = Column(String(100))
    description = Column(Text)
    snmp_community = Column(String(100))
    uptime_percent = Column(Float, default=99.9)
    last_seen = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    metrics = relationship("Metric", back_populates="device", cascade="all, delete-orphan")
    incidents = relationship("Incident", back_populates="device")
    anomalies = relationship("Anomaly", back_populates="device", cascade="all, delete-orphan")
