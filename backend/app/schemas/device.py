from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.device import DeviceType, DeviceStatus


class DeviceBase(BaseModel):
    name: str
    type: DeviceType
    ip_address: str
    location: Optional[str] = None
    vendor: Optional[str] = None
    model: Optional[str] = None
    description: Optional[str] = None
    snmp_community: Optional[str] = None


class DeviceCreate(DeviceBase):
    pass


class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[DeviceType] = None
    ip_address: Optional[str] = None
    location: Optional[str] = None
    vendor: Optional[str] = None
    model: Optional[str] = None
    description: Optional[str] = None
    status: Optional[DeviceStatus] = None
    snmp_community: Optional[str] = None


class DeviceOut(DeviceBase):
    id: int
    status: DeviceStatus
    uptime_percent: Optional[float] = None
    last_seen: Optional[datetime] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}
