import enum
from sqlalchemy import Column, Integer, String, DateTime, Boolean, Enum as SAEnum, Text, JSON
from sqlalchemy.sql import func
from app.db.base import Base


class CollectorType(str, enum.Enum):
    REST_API = "rest_api"
    PROMETHEUS = "prometheus"
    SNMP = "snmp"
    CSV = "csv"


class CollectorStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    ERROR = "error"


class DataCollector(Base):
    __tablename__ = "data_collectors"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    type = Column(SAEnum(CollectorType), nullable=False)
    status = Column(SAEnum(CollectorStatus), default=CollectorStatus.INACTIVE)
    config = Column(JSON)
    description = Column(Text)
    is_active = Column(Boolean, default=True)
    last_collection = Column(DateTime(timezone=True))
    collection_count = Column(Integer, default=0)
    error_count = Column(Integer, default=0)
    last_error = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
