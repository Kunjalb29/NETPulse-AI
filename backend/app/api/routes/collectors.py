from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.base import get_db
from app.models.collector import DataCollector
from app.schemas.collector import CollectorCreate, CollectorUpdate, CollectorOut
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/collectors", tags=["collectors"])


@router.get("", response_model=List[CollectorOut])
def list_collectors(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(DataCollector).all()


@router.post("", response_model=CollectorOut, status_code=201)
def create_collector(data: CollectorCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    collector = DataCollector(**data.model_dump())
    db.add(collector)
    db.commit()
    db.refresh(collector)
    return collector


@router.put("/{collector_id}", response_model=CollectorOut)
def update_collector(collector_id: int, data: CollectorUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    collector = db.query(DataCollector).filter(DataCollector.id == collector_id).first()
    if not collector:
        raise HTTPException(status_code=404, detail="Collector not found")
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(collector, field, val)
    db.commit()
    db.refresh(collector)
    return collector


@router.delete("/{collector_id}", status_code=204)
def delete_collector(collector_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    collector = db.query(DataCollector).filter(DataCollector.id == collector_id).first()
    if not collector:
        raise HTTPException(status_code=404, detail="Collector not found")
    db.delete(collector)
    db.commit()
