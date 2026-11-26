"""
Demo simulation service — generates realistic network metrics for demo devices.
Clearly labelled DEMO MODE data.
"""
import random
import math
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.device import Device, DeviceStatus
from app.models.metric import Metric
from app.models.anomaly import Anomaly, AnomalySeverity, AnomalyStatus
from app.models.incident import Incident, IncidentSeverity, IncidentStatus
from app.models.notification import Notification, NotificationType
import logging

logger = logging.getLogger(__name__)

# Thresholds for rule-based detection
THRESHOLDS = {
    "cpu_percent": {"warning": 75, "critical": 90},
    "memory_percent": {"warning": 80, "critical": 92},
    "latency_ms": {"warning": 150, "critical": 400},
    "packet_loss_percent": {"warning": 2, "critical": 10},
    "bandwidth_in_mbps": {"warning": 800, "critical": 950},
    "bandwidth_out_mbps": {"warning": 800, "critical": 950},
}

RECOMMENDATIONS = {
    "cpu_percent": "Review running processes, check for runaway services, consider load balancing.",
    "memory_percent": "Check for memory leaks, review swap usage, consider scaling.",
    "latency_ms": "Run traceroute, check interface utilization, review QoS policies.",
    "packet_loss_percent": "Inspect physical cables, check interface error counters.",
    "bandwidth_in_mbps": "Review traffic flows, apply rate limiting if needed.",
    "bandwidth_out_mbps": "Review outbound traffic, check for exfiltration or backup jobs.",
}


def _random_cpu(device_name: str, t: float) -> float:
    """Generate realistic CPU with sine wave + noise."""
    base = 35 + 20 * math.sin(t / 300 + hash(device_name) % 10)
    spike = random.uniform(0, 50) if random.random() < 0.05 else 0
    return min(100, max(0, base + random.gauss(0, 5) + spike))


def _random_memory(device_name: str, t: float) -> float:
    base = 50 + 15 * math.sin(t / 600 + hash(device_name) % 10)
    spike = random.uniform(0, 40) if random.random() < 0.03 else 0
    return min(100, max(0, base + random.gauss(0, 3) + spike))


def _random_latency() -> float:
    base = 25 + random.expovariate(0.1)
    spike = random.uniform(200, 500) if random.random() < 0.04 else 0
    return max(1, base + spike)


def _random_bandwidth() -> tuple:
    base_in = random.uniform(100, 700)
    base_out = random.uniform(50, 500)
    spike = random.uniform(200, 300) if random.random() < 0.05 else 0
    return max(0, base_in + spike), max(0, base_out + spike)


def _random_packet_loss() -> float:
    if random.random() < 0.08:
        return random.uniform(1, 15)
    return round(random.uniform(0, 0.5), 2)


def generate_metrics_for_device(db: Session, device: Device):
    t = datetime.now(timezone.utc).timestamp()
    metrics_to_add = []
    alerts_created = []

    cpu = _random_cpu(device.name, t)
    mem = _random_memory(device.name, t)
    lat = _random_latency()
    bw_in, bw_out = _random_bandwidth()
    pkt_loss = _random_packet_loss()
    uptime_pct = 100.0 if device.status == DeviceStatus.ONLINE else (
        0.0 if device.status == DeviceStatus.OFFLINE else random.uniform(85, 99)
    )

    readings = [
        ("cpu_percent", cpu, "%"),
        ("memory_percent", mem, "%"),
        ("latency_ms", lat, "ms"),
        ("bandwidth_in_mbps", bw_in, "Mbps"),
        ("bandwidth_out_mbps", bw_out, "Mbps"),
        ("packet_loss_percent", pkt_loss, "%"),
        ("uptime_percent", uptime_pct, "%"),
    ]

    for metric_name, value, unit in readings:
        m = Metric(
            device_id=device.id,
            metric_name=metric_name,
            metric_value=round(value, 2),
            unit=unit,
            source="demo_simulation",
        )
        metrics_to_add.append(m)

        # Rule-based anomaly detection
        if metric_name in THRESHOLDS:
            thresholds = THRESHOLDS[metric_name]
            severity = None
            if value >= thresholds.get("critical", float("inf")):
                severity = AnomalySeverity.CRITICAL
            elif value >= thresholds.get("warning", float("inf")):
                severity = AnomalySeverity.HIGH

            if severity:
                # Only create anomaly 20% of the time to avoid flooding
                if random.random() < 0.2:
                    anomaly = Anomaly(
                        device_id=device.id,
                        metric_name=metric_name,
                        metric_value=round(value, 2),
                        anomaly_score=-0.3 if severity == AnomalySeverity.CRITICAL else -0.15,
                        severity=severity,
                        detection_method="rule_based",
                        description=f"[DEMO] {metric_name} = {value:.1f}{unit} exceeds {severity.value} threshold ({thresholds.get('critical' if severity == AnomalySeverity.CRITICAL else 'warning')})",
                        recommendation=RECOMMENDATIONS.get(metric_name, "Investigate the metric."),
                    )
                    db.add(anomaly)
                    alerts_created.append(anomaly)

    db.add_all(metrics_to_add)

    # Update device status
    if pkt_loss > 20 or lat > 600:
        device.status = DeviceStatus.OFFLINE
    elif cpu > 90 or mem > 92:
        device.status = DeviceStatus.DEGRADED
    else:
        device.status = DeviceStatus.ONLINE
    device.last_seen = datetime.now(timezone.utc)
    device.uptime_percent = uptime_pct


def run_simulation_cycle(db: Session):
    """Run one simulation cycle for all devices."""
    devices = db.query(Device).all()
    for device in devices:
        generate_metrics_for_device(db, device)
    db.commit()
    logger.debug(f"[DEMO] Simulation cycle complete for {len(devices)} devices")
    return len(devices)
