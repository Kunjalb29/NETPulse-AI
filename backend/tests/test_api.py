from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import pytest

from app.main import app
from app.db.base import Base, get_db
from app.db.init_db import seed_demo_data

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_demo_data(db)
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def get_auth_headers():
    res = client.post("/api/auth/login", json={"email": "admin@netpulse.ai", "password": "admin123"})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_login_and_me():
    headers = get_auth_headers()
    res = client.get("/api/auth/me", headers=headers)
    assert res.status_code == 200
    assert res.json()["email"] == "admin@netpulse.ai"


def test_devices_crud():
    headers = get_auth_headers()
    res = client.get("/api/devices", headers=headers)
    assert res.status_code == 200
    assert len(res.json()) >= 20

    new_dev = {
        "name": "Test-Router-99",
        "type": "router",
        "ip_address": "10.99.99.99",
        "location": "Lab",
        "vendor": "Cisco",
    }
    create_res = client.post("/api/devices", json=new_dev, headers=headers)
    assert create_res.status_code == 201
    dev_id = create_res.json()["id"]

    upd_res = client.put(f"/api/devices/{dev_id}", json={"location": "Lab 2"}, headers=headers)
    assert upd_res.status_code == 200
    assert upd_res.json()["location"] == "Lab 2"

    del_res = client.delete(f"/api/devices/{dev_id}", headers=headers)
    assert del_res.status_code == 204


def test_dashboard_and_reports():
    headers = get_auth_headers()
    ov = client.get("/api/dashboard/overview", headers=headers)
    assert ov.status_code == 200
    assert "kpis" in ov.json()

    rep = client.get("/api/reports/summary?days=7", headers=headers)
    assert rep.status_code == 200
    assert "total_devices" in rep.json()


def test_ml_anomaly_analysis():
    headers = get_auth_headers()
    res = client.post(
        "/api/anomalies/analyze",
        json={"device_id": 1, "metric_name": "cpu_percent", "values": [20, 22, 21, 23, 20, 22, 99]},
        headers=headers,
    )
    assert res.status_code == 200
    assert "anomaly_detected" in res.json()


def test_copilot():
    headers = get_auth_headers()
    res = client.post("/api/copilot/ask", json={"question": "Why is CPU high?"}, headers=headers)
    assert res.status_code == 200
    assert "answer" in res.json()
