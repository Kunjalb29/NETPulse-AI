from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.db.base import get_db
from app.models.device import Device, DeviceStatus
from app.schemas.device import DeviceCreate, DeviceUpdate, DeviceOut
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/devices", tags=["devices"])


@router.get("", response_model=List[DeviceOut])
def list_devices(
    skip: int = 0,
    limit: int = 100,
    status: Optional[str] = None,
    type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Device)
    if status:
        q = q.filter(Device.status == status)
    if type:
        q = q.filter(Device.type == type)
    if search:
        q = q.filter(Device.name.ilike(f"%{search}%") | Device.ip_address.ilike(f"%{search}%"))
    return q.offset(skip).limit(limit).all()


@router.post("", response_model=DeviceOut, status_code=201)
def create_device(
    device_data: DeviceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = db.query(Device).filter(Device.ip_address == device_data.ip_address).first()
    if existing:
        raise HTTPException(status_code=400, detail="Device with this IP already exists")
    device = Device(**device_data.model_dump(), status=DeviceStatus.UNKNOWN)
    db.add(device)
    db.commit()
    db.refresh(device)
    return device


@router.get("/{device_id}", response_model=DeviceOut)
def get_device(device_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device


@router.put("/{device_id}", response_model=DeviceOut)
def update_device(
    device_id: int,
    update_data: DeviceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    for field, val in update_data.model_dump(exclude_unset=True).items():
        setattr(device, field, val)
    db.commit()
    db.refresh(device)
    return device


@router.delete("/{device_id}", status_code=204)
def delete_device(device_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    db.delete(device)
    db.commit()
