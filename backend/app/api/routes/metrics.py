from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta, timezone
from app.db.base import get_db
from app.models.metric import Metric
from app.models.device import Device
from app.schemas.metric import MetricOut, MetricCreate, IngestPayload
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("", response_model=List[MetricOut])
def list_metrics(
    device_id: Optional[int] = None,
    metric_name: Optional[str] = None,
    limit: int = 100,
    hours: int = 24,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    q = db.query(Metric).filter(Metric.timestamp >= cutoff)
    if device_id:
        q = q.filter(Metric.device_id == device_id)
    if metric_name:
        q = q.filter(Metric.metric_name == metric_name)
    return q.order_by(desc(Metric.timestamp)).limit(limit).all()


@router.get("/summary")
def metrics_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=1)
    result = db.query(
        Metric.metric_name,
        func.avg(Metric.metric_value).label("avg"),
        func.max(Metric.metric_value).label("max"),
        func.min(Metric.metric_value).label("min"),
    ).filter(Metric.timestamp >= cutoff).group_by(Metric.metric_name).all()
    return [{"metric_name": r.metric_name, "avg": round(r.avg, 2), "max": round(r.max, 2), "min": round(r.min, 2)} for r in result]


@router.get("/{device_id}", response_model=List[MetricOut])
def get_device_metrics(
    device_id: int,
    metric_name: Optional[str] = None,
    hours: int = 24,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    q = db.query(Metric).filter(Metric.device_id == device_id, Metric.timestamp >= cutoff)
    if metric_name:
        q = q.filter(Metric.metric_name == metric_name)
    return q.order_by(desc(Metric.timestamp)).limit(500).all()


@router.post("/ingest", status_code=201)
def ingest_metrics(payload: IngestPayload, db: Session = Depends(get_db)):
    created = []
    for m in payload.metrics:
        metric = Metric(
            device_id=payload.device_id,
            metric_name=m.metric_name,
            metric_value=m.metric_value,
            unit=m.unit,
            source=m.source or "api",
        )
        db.add(metric)
        created.append(metric)
    db.commit()
    return {"created": len(created)}
