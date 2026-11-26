from sqlalchemy.orm import Session
from app.db.base import Base, engine
from app.models import user, device, metric, incident, anomaly, notification, audit, collector
from app.core.security import get_password_hash
from app.models.user import User, Role
import logging

logger = logging.getLogger(__name__)


def init_db():
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created")


def seed_demo_data(db: Session):
    from app.models.device import Device, DeviceStatus, DeviceType
    from app.models.metric import Metric
    from app.models.incident import Incident, IncidentSeverity, IncidentStatus
    from datetime import datetime, timedelta, timezone
    import random

    # Create roles
    roles = {}
    for role_name in ["admin", "engineer", "viewer"]:
        role = db.query(Role).filter(Role.name == role_name).first()
        if not role:
            role = Role(name=role_name, description=f"{role_name.capitalize()} role")
            db.add(role)
            db.flush()
        roles[role_name] = role

    # Create users
    demo_users = [
        {"email": "admin@netpulse.ai", "username": "admin", "password": "admin123", "role": "admin", "full_name": "Admin User"},
        {"email": "engineer@netpulse.ai", "username": "engineer", "password": "eng123", "role": "engineer", "full_name": "Network Engineer"},
        {"email": "viewer@netpulse.ai", "username": "viewer", "password": "view123", "role": "viewer", "full_name": "Viewer User"},
    ]
    for u_data in demo_users:
        existing = db.query(User).filter(User.email == u_data["email"]).first()
        if not existing:
            user_obj = User(
                email=u_data["email"],
                username=u_data["username"],
                hashed_password=get_password_hash(u_data["password"]),
                full_name=u_data["full_name"],
                role_id=roles[u_data["role"]].id,
                is_active=True,
            )
            db.add(user_obj)

    db.commit()

    # Create demo devices
    demo_devices = [
        {"name": "Core-Router-01", "type": DeviceType.ROUTER, "ip_address": "192.168.1.1", "location": "Data Center A", "vendor": "Cisco"},
        {"name": "Core-Router-02", "type": DeviceType.ROUTER, "ip_address": "192.168.1.2", "location": "Data Center B", "vendor": "Juniper"},
        {"name": "Edge-Router-01", "type": DeviceType.ROUTER, "ip_address": "10.0.0.1", "location": "Edge POP 1", "vendor": "Nokia"},
        {"name": "Edge-Router-02", "type": DeviceType.ROUTER, "ip_address": "10.0.0.2", "location": "Edge POP 2", "vendor": "Cisco"},
        {"name": "Edge-Router-03", "type": DeviceType.ROUTER, "ip_address": "10.0.0.3", "location": "Edge POP 3", "vendor": "Ericsson"},
        {"name": "Access-Switch-01", "type": DeviceType.SWITCH, "ip_address": "192.168.2.1", "location": "Floor 1", "vendor": "Cisco"},
        {"name": "Access-Switch-02", "type": DeviceType.SWITCH, "ip_address": "192.168.2.2", "location": "Floor 2", "vendor": "Cisco"},
        {"name": "Core-Switch-01", "type": DeviceType.SWITCH, "ip_address": "192.168.2.10", "location": "Data Center A", "vendor": "Arista"},
        {"name": "Core-Switch-02", "type": DeviceType.SWITCH, "ip_address": "192.168.2.11", "location": "Data Center B", "vendor": "Arista"},
        {"name": "Distribution-Switch-01", "type": DeviceType.SWITCH, "ip_address": "192.168.2.20", "location": "Network Closet", "vendor": "HP"},
        {"name": "App-Server-01", "type": DeviceType.SERVER, "ip_address": "10.1.1.1", "location": "Data Center A", "vendor": "Dell"},
        {"name": "App-Server-02", "type": DeviceType.SERVER, "ip_address": "10.1.1.2", "location": "Data Center A", "vendor": "Dell"},
        {"name": "DB-Server-01", "type": DeviceType.SERVER, "ip_address": "10.1.2.1", "location": "Data Center B", "vendor": "HP"},
        {"name": "DB-Server-02", "type": DeviceType.SERVER, "ip_address": "10.1.2.2", "location": "Data Center B", "vendor": "HP"},
        {"name": "Monitoring-Server", "type": DeviceType.SERVER, "ip_address": "10.1.3.1", "location": "Data Center A", "vendor": "Dell"},
        {"name": "Perimeter-FW-01", "type": DeviceType.FIREWALL, "ip_address": "172.16.0.1", "location": "DMZ", "vendor": "Palo Alto"},
        {"name": "Perimeter-FW-02", "type": DeviceType.FIREWALL, "ip_address": "172.16.0.2", "location": "DMZ", "vendor": "Palo Alto"},
        {"name": "Internal-FW-01", "type": DeviceType.FIREWALL, "ip_address": "172.16.1.1", "location": "Data Center A", "vendor": "Fortinet"},
        {"name": "VM-Web-01", "type": DeviceType.VIRTUAL_MACHINE, "ip_address": "10.2.1.1", "location": "VMware Cluster A", "vendor": "VMware"},
        {"name": "VM-API-01", "type": DeviceType.VIRTUAL_MACHINE, "ip_address": "10.2.1.2", "location": "VMware Cluster B", "vendor": "VMware"},
    ]

    statuses = [DeviceStatus.ONLINE, DeviceStatus.ONLINE, DeviceStatus.ONLINE, DeviceStatus.DEGRADED, DeviceStatus.OFFLINE]
    for i, d_data in enumerate(demo_devices):
        existing = db.query(Device).filter(Device.ip_address == d_data["ip_address"]).first()
        if not existing:
            device_obj = Device(
                **d_data,
                status=statuses[i % len(statuses)],
                description=f"Demo {d_data['type'].value} device",
            )
            db.add(device_obj)

    db.commit()

    # Create sample incidents
    devices = db.query(Device).limit(5).all()
    severities = [IncidentSeverity.CRITICAL, IncidentSeverity.HIGH, IncidentSeverity.MEDIUM, IncidentSeverity.LOW]
    sample_incidents = [
        {"title": "High CPU on Core-Router-01", "description": "CPU utilization exceeded 90% threshold", "severity": IncidentSeverity.CRITICAL},
        {"title": "Packet Loss Detected on Edge-Router-02", "description": "Packet loss > 5% detected on WAN interface", "severity": IncidentSeverity.HIGH},
        {"title": "DB-Server-01 Memory Warning", "description": "Memory utilization at 85%", "severity": IncidentSeverity.MEDIUM},
        {"title": "Perimeter-FW-01 Latency Spike", "description": "Latency increased to 450ms", "severity": IncidentSeverity.HIGH},
        {"title": "VM-Web-01 Disk I/O High", "description": "Disk I/O at 95% utilization", "severity": IncidentSeverity.MEDIUM},
    ]
    for i, inc_data in enumerate(sample_incidents):
        existing = db.query(Incident).filter(Incident.title == inc_data["title"]).first()
        if not existing:
            incident_obj = Incident(
                **inc_data,
                device_id=devices[i % len(devices)].id if devices else None,
                status=IncidentStatus.OPEN,
                created_at=datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 48)),
            )
            db.add(incident_obj)

    db.commit()
    logger.info("Demo data seeded successfully")
