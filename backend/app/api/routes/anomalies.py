from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
import math
from datetime import datetime, timezone
from app.db.base import get_db
from app.models.anomaly import Anomaly, AnomalySeverity, AnomalyStatus
from app.schemas.anomaly import AnomalyOut, AnomalyAnalyzeRequest
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/anomalies", tags=["anomalies"])


def _severity_from_score(score: float) -> AnomalySeverity:
    if score < -0.3:
        return AnomalySeverity.CRITICAL
    elif score < -0.2:
        return AnomalySeverity.HIGH
    elif score < -0.1:
        return AnomalySeverity.MEDIUM
    return AnomalySeverity.LOW


@router.get("", response_model=List[AnomalyOut])
def list_anomalies(
    status: Optional[str] = None,
    device_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Anomaly)
    if status:
        q = q.filter(Anomaly.status == status)
    if device_id:
        q = q.filter(Anomaly.device_id == device_id)
    return q.order_by(desc(Anomaly.detected_at)).offset(skip).limit(limit).all()


@router.post("/analyze")
def analyze_anomaly(
    request: AnomalyAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        if len(request.values) < 5:
            return {"anomaly_detected": False, "message": "Not enough data points (need at least 5)"}

        method = "isolation_forest"
        try:
            import numpy as np
            from sklearn.ensemble import IsolationForest

            values = np.array(request.values).reshape(-1, 1)
            model = IsolationForest(contamination=0.1, random_state=42)
            model.fit(values)
            scores = model.score_samples(values)
            latest_score = float(scores[-1])
            is_anomaly = bool(model.predict(values[-1].reshape(1, -1))[0] == -1)
        except ImportError:
            method = "z_score_statistical"
            baseline = request.values[:-1]
            mean = sum(baseline) / len(baseline)
            variance = sum((x - mean) ** 2 for x in baseline) / max(1, len(baseline))
            std = math.sqrt(variance) or 1.0
            z = abs(request.values[-1] - mean) / std
            is_anomaly = z > 2.5
            latest_score = round(-min(0.5, z / 10.0), 4)

        result = {
            "anomaly_detected": is_anomaly,
            "anomaly_score": round(latest_score, 4),
            "severity": _severity_from_score(latest_score).value if is_anomaly else None,
            "metric_name": request.metric_name,
            "latest_value": request.values[-1],
            "method": method,
        }
        if is_anomaly:
            anomaly = Anomaly(
                device_id=request.device_id,
                metric_name=request.metric_name,
                metric_value=request.values[-1],
                anomaly_score=latest_score,
                severity=_severity_from_score(latest_score),
                detection_method=method,
                description=f"Anomaly detected in {request.metric_name} with score {latest_score:.4f}",
                recommendation=f"Investigate {request.metric_name} on device {request.device_id}. Check recent configuration changes.",
            )
            db.add(anomaly)
            db.commit()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{anomaly_id}/acknowledge", response_model=AnomalyOut)
def acknowledge_anomaly(anomaly_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    anomaly = db.query(Anomaly).filter(Anomaly.id == anomaly_id).first()
    if not anomaly:
        raise HTTPException(status_code=404, detail="Anomaly not found")
    anomaly.status = AnomalyStatus.ACKNOWLEDGED
    db.commit()
    db.refresh(anomaly)
    return anomaly
