from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_
from typing import Optional
from datetime import datetime, timedelta, timezone
from fastapi.responses import StreamingResponse
import csv, io
from app.db.base import get_db
from app.models.metric import Metric
from app.models.device import Device
from app.models.incident import Incident
from app.models.anomaly import Anomaly
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/summary")
def report_summary(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    total_devices = db.query(func.count(Device.id)).scalar()
    online_devices = db.query(func.count(Device.id)).filter(Device.status == "online").scalar()
    total_incidents = db.query(func.count(Incident.id)).filter(Incident.created_at >= cutoff).scalar()
    resolved_incidents = db.query(func.count(Incident.id)).filter(
        Incident.created_at >= cutoff, Incident.status == "resolved"
    ).scalar()
    total_anomalies = db.query(func.count(Anomaly.id)).filter(Anomaly.detected_at >= cutoff).scalar()
    avg_metrics = db.query(
        Metric.metric_name,
        func.avg(Metric.metric_value).label("avg_value"),
    ).filter(Metric.timestamp >= cutoff).group_by(Metric.metric_name).all()
    daily = []
    for i in range(days):
        day = datetime.now(timezone.utc) - timedelta(days=days - i - 1)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        count = db.query(func.count(Incident.id)).filter(
            and_(Incident.created_at >= day_start, Incident.created_at < day_end)
        ).scalar()
        daily.append({"date": day_start.strftime("%Y-%m-%d"), "incidents": count})
    return {
        "total_devices": total_devices,
        "online_devices": online_devices,
        "availability_percent": round((online_devices / total_devices * 100) if total_devices else 0, 1),
        "total_incidents": total_incidents,
        "resolved_incidents": resolved_incidents,
        "total_anomalies": total_anomalies,
        "avg_metrics": [{"metric_name": r.metric_name, "avg_value": round(r.avg_value, 2)} for r in avg_metrics],
        "daily_incidents": daily,
        "period_days": days,
    }


@router.get("/export")
def export_report(
    days: int = 7,
    format: str = "csv",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    incidents = db.query(Incident).filter(Incident.created_at >= cutoff).order_by(desc(Incident.created_at)).all()
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["ID", "Title", "Severity", "Status", "Device ID", "Created At", "Resolved At"])
        for inc in incidents:
            writer.writerow([inc.id, inc.title, inc.severity.value, inc.status.value, inc.device_id,
                             inc.created_at, inc.resolved_at])
        output.seek(0)
        return StreamingResponse(
            io.BytesIO(output.read().encode()),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=netpulse_report_{days}d.csv"}
        )
    return {"error": "Only CSV export is supported in this version"}
