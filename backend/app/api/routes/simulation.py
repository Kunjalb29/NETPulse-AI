from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from app.db.base import get_db, SessionLocal
from app.services.simulation import run_simulation_cycle
from app.api.deps import get_current_user
from app.models.user import User
from app.core.config import settings
import threading
import time
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/simulation", tags=["simulation"])

_sim_thread = None
_sim_running = False


def _simulation_loop():
    global _sim_running
    while _sim_running:
        try:
            db = SessionLocal()
            run_simulation_cycle(db)
            db.close()
        except Exception as e:
            logger.error(f"Simulation error: {e}")
        time.sleep(30)  # Every 30 seconds


@router.post("/start")
def start_simulation(current_user: User = Depends(get_current_user)):
    global _sim_thread, _sim_running
    if _sim_running:
        return {"status": "already_running", "message": "Demo simulation is already running"}
    _sim_running = True
    _sim_thread = threading.Thread(target=_simulation_loop, daemon=True)
    _sim_thread.start()
    return {"status": "started", "message": "Demo simulation started. Metrics will update every 30 seconds."}


@router.post("/stop")
def stop_simulation(current_user: User = Depends(get_current_user)):
    global _sim_running
    _sim_running = False
    return {"status": "stopped", "message": "Demo simulation stopped"}


@router.post("/reset")
def reset_simulation(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from app.models.metric import Metric
    from app.models.anomaly import Anomaly
    db.query(Metric).delete()
    db.query(Anomaly).delete()
    db.commit()
    # Seed fresh data
    run_simulation_cycle(db)
    return {"status": "reset", "message": "Simulation data reset. Fresh metrics generated."}


@router.get("/status")
def simulation_status(current_user: User = Depends(get_current_user)):
    return {
        "running": _sim_running,
        "demo_mode": settings.DEMO_MODE,
        "interval_seconds": 30,
    }
