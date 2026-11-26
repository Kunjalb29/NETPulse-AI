from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.collector import CollectorType, CollectorStatus


class CollectorCreate(BaseModel):
    name: str
    type: CollectorType
    description: Optional[str] = None
    config: Optional[dict] = None


class CollectorUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    config: Optional[dict] = None
    is_active: Optional[bool] = None


class CollectorOut(BaseModel):
    id: int
    name: str
    type: CollectorType
    status: CollectorStatus
    description: Optional[str] = None
    is_active: bool
    collection_count: int
    error_count: int
    last_collection: Optional[datetime] = None
    last_error: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}
