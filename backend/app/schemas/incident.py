from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.incident import IncidentSeverity, IncidentStatus


class IncidentCreate(BaseModel):
    title: str
    description: Optional[str] = None
    severity: IncidentSeverity = IncidentSeverity.MEDIUM
    device_id: Optional[int] = None
    assignee_id: Optional[int] = None
    recommendation: Optional[str] = None


class IncidentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[IncidentSeverity] = None
    status: Optional[IncidentStatus] = None
    device_id: Optional[int] = None
    assignee_id: Optional[int] = None
    recommendation: Optional[str] = None


class IncidentNoteCreate(BaseModel):
    content: str


class IncidentNoteOut(BaseModel):
    id: int
    content: str
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


class IncidentOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    severity: IncidentSeverity
    status: IncidentStatus
    device_id: Optional[int] = None
    assignee_id: Optional[int] = None
    recommendation: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    notes: List[IncidentNoteOut] = []
    model_config = {"from_attributes": True}
