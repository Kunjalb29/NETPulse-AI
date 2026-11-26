from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base


class Metric(Base):
    __tablename__ = "metrics"
    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id", ondelete="CASCADE"), nullable=False, index=True)
    metric_name = Column(String(100), nullable=False, index=True)
    metric_value = Column(Float, nullable=False)
    unit = Column(String(50))
    source = Column(String(100), default="demo")
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    device = relationship("Device", back_populates="metrics")

    __table_args__ = (
        Index("ix_metrics_device_name_time", "device_id", "metric_name", "timestamp"),
    )
