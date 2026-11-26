from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta, timezone
from typing import List
from app.db.base import get_db
from app.models.device import Device, DeviceStatus
from app.models.metric import Metric
from app.models.incident import Incident, IncidentStatus
from app.models.anomaly import Anomaly
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/overview")
def dashboard_overview(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    total_devices = db.query(func.count(Device.id)).scalar()
    active_devices = db.query(func.count(Device.id)).filter(Device.status == DeviceStatus.ONLINE).scalar()
    offline_devices = db.query(func.count(Device.id)).filter(Device.status == DeviceStatus.OFFLINE).scalar()
    degraded_devices = db.query(func.count(Device.id)).filter(Device.status == DeviceStatus.DEGRADED).scalar()

    cutoff_1h = datetime.now(timezone.utc) - timedelta(hours=1)
    active_incidents = db.query(func.count(Incident.id)).filter(
        Incident.status.in_([IncidentStatus.OPEN, IncidentStatus.INVESTIGATING, IncidentStatus.ACKNOWLEDGED])
    ).scalar()

    avg_latency_row = db.query(func.avg(Metric.metric_value)).filter(
        Metric.metric_name == "latency_ms", Metric.timestamp >= cutoff_1h
    ).scalar()
    avg_cpu_row = db.query(func.avg(Metric.metric_value)).filter(
        Metric.metric_name == "cpu_percent", Metric.timestamp >= cutoff_1h
    ).scalar()
    avg_mem_row = db.query(func.avg(Metric.metric_value)).filter(
        Metric.metric_name == "memory_percent", Metric.timestamp >= cutoff_1h
    ).scalar()

    availability = round((active_devices / total_devices * 100) if total_devices else 0, 1)

    recent_incidents = db.query(Incident).order_by(desc(Incident.created_at)).limit(5).all()
    recent_anomalies = db.query(Anomaly).order_by(desc(Anomaly.detected_at)).limit(5).all()

    return {
        "kpis": {
            "total_devices": total_devices,
            "active_devices": active_devices,
            "offline_devices": offline_devices,
            "degraded_devices": degraded_devices,
            "network_availability": availability,
            "active_incidents": active_incidents,
            "avg_latency_ms": round(avg_latency_row, 1) if avg_latency_row else 0,
            "avg_cpu_percent": round(avg_cpu_row, 1) if avg_cpu_row else 0,
            "avg_memory_percent": round(avg_mem_row, 1) if avg_mem_row else 0,
        },
        "recent_incidents": [
            {"id": i.id, "title": i.title, "severity": i.severity.value, "status": i.status.value, "created_at": i.created_at}
            for i in recent_incidents
        ],
        "recent_anomalies": [
            {"id": a.id, "device_id": a.device_id, "metric_name": a.metric_name, "severity": a.severity.value, "detected_at": a.detected_at}
            for a in recent_anomalies
        ],
    }


@router.get("/traffic")
def traffic_data(hours: int = 24, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    metrics = db.query(Metric).filter(
        Metric.metric_name.in_(["bandwidth_in_mbps", "bandwidth_out_mbps", "cpu_percent", "memory_percent"]),
        Metric.timestamp >= cutoff
    ).order_by(Metric.timestamp).all()
    result = {}
    for m in metrics:
        key = m.metric_name
        if key not in result:
            result[key] = []
        result[key].append({"timestamp": m.timestamp.isoformat(), "value": m.metric_value})
    return result
