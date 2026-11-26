from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.routes import auth, devices, metrics, incidents, anomalies, reports, dashboard, collectors, notifications, copilot, simulation
from app.db.init_db import init_db, seed_demo_data
from app.db.base import SessionLocal
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="NetPulse AI API",
    description="Intelligent Network Monitoring & Infrastructure Analytics Platform",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
for router in [auth, devices, metrics, incidents, anomalies, reports, dashboard, collectors, notifications, copilot, simulation]:
    app.include_router(router.router, prefix="/api")


_initialized = False


def ensure_initialized():
    global _initialized
    if _initialized:
        return
    init_db()
    db = SessionLocal()
    try:
        seed_demo_data(db)
        from app.services.simulation import run_simulation_cycle
        from app.models.metric import Metric
        if settings.DEMO_MODE and db.query(Metric).count() == 0:
            run_simulation_cycle(db)
            logger.info("Initial demo simulation data generated")
        _initialized = True
    except Exception as e:
        logger.error(f"Initialization error: {e}")
    finally:
        db.close()


@app.middleware("http")
async def init_on_first_request(request, call_next):
    ensure_initialized()
    return await call_next(request)


@app.on_event("startup")
async def startup_event():
    logger.info("NetPulse AI Backend starting up...")
    ensure_initialized()
    logger.info("NetPulse AI Backend ready!")


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "NetPulse AI", "version": "1.0.0"}
