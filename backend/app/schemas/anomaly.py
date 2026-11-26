from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.anomaly import AnomalySeverity, AnomalyStatus


class AnomalyOut(BaseModel):
    id: int
    device_id: int
    metric_name: str
    metric_value: Optional[float] = None
    anomaly_score: Optional[float] = None
    severity: AnomalySeverity
    status: AnomalyStatus
    detection_method: str
    description: Optional[str] = None
    recommendation: Optional[str] = None
    detected_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


class AnomalyAnalyzeRequest(BaseModel):
    device_id: int
    metric_name: str
    values: List[float]
