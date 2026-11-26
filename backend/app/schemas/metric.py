from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class MetricOut(BaseModel):
    id: int
    device_id: int
    metric_name: str
    metric_value: float
    unit: Optional[str] = None
    source: Optional[str] = None
    timestamp: Optional[datetime] = None
    model_config = {"from_attributes": True}


class MetricCreate(BaseModel):
    device_id: int
    metric_name: str
    metric_value: float
    unit: Optional[str] = None
    source: Optional[str] = "api"


class IngestPayload(BaseModel):
    device_id: int
    metrics: list[MetricCreate]
