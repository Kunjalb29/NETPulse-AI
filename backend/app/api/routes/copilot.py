from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/copilot", tags=["copilot"])

TROUBLESHOOTING_RULES = {
    "cpu_percent": {
        "high": "High CPU utilization detected. Steps: 1) Check running processes with 'top' or Task Manager. 2) Identify CPU-intensive processes. 3) Consider load balancing or scaling. 4) Review scheduled jobs and batch processes. 5) Check for runaway processes or malware.",
        "critical": "CRITICAL CPU overload. Immediate action required: 1) Identify the top process consuming CPU. 2) Consider graceful service restart. 3) Scale horizontally if possible. 4) Alert the on-call engineer. 5) Review recent deployments."
    },
    "memory_percent": {
        "high": "High memory usage detected. Steps: 1) Check for memory leaks in applications. 2) Review swap usage. 3) Restart memory-leaking services. 4) Consider adding RAM or migrating workloads.",
        "critical": "Critical memory pressure. Steps: 1) Kill non-essential processes immediately. 2) Clear filesystem cache if safe. 3) Trigger failover if applicable."
    },
    "latency_ms": {
        "high": "Elevated network latency detected. Steps: 1) Run traceroute to identify the bottleneck hop. 2) Check interface utilization. 3) Review QoS policies. 4) Check for broadcast storms. 5) Inspect WAN link health.",
        "critical": "Severe latency - network near unusable. Steps: 1) Check physical link integrity. 2) Review routing table changes. 3) Activate backup links if available."
    },
    "packet_loss_percent": {
        "high": "Packet loss detected. Steps: 1) Run ping tests to isolate the lossy segment. 2) Check physical cables and SFP modules. 3) Review interface error counters. 4) Check duplex mismatch.",
        "critical": "Critical packet loss. Network connectivity severely degraded. Steps: 1) Failover to backup path immediately. 2) Dispatch field engineer to inspect physical layer."
    },
}


class CopilotRequest(BaseModel):
    question: str
    context: Optional[dict] = None


@router.post("/ask")
def ask_copilot(request: CopilotRequest, current_user: User = Depends(get_current_user)):
    q = request.question.lower()
    ctx = request.context or {}
    metric = ctx.get("metric_name", "")
    severity = ctx.get("severity", "high")

    # Rule-based fallback
    response = None
    for metric_key, levels in TROUBLESHOOTING_RULES.items():
        if metric_key in q or metric_key == metric:
            response = levels.get(severity, levels.get("high"))
            break

    if not response:
        if "latency" in q:
            response = TROUBLESHOOTING_RULES["latency_ms"]["high"]
        elif "cpu" in q:
            response = TROUBLESHOOTING_RULES["cpu_percent"]["high"]
        elif "memory" in q or "mem" in q:
            response = TROUBLESHOOTING_RULES["memory_percent"]["high"]
        elif "packet" in q or "loss" in q:
            response = TROUBLESHOOTING_RULES["packet_loss_percent"]["high"]
        elif "offline" in q or "down" in q or "unreachable" in q:
            response = "Device appears offline. Steps: 1) Ping the device IP. 2) Check physical connectivity. 3) Verify power and interface status. 4) Check firewall rules. 5) Review recent configuration changes."
        else:
            response = "I can help troubleshoot network issues. Try asking about: CPU high usage, memory pressure, latency spikes, packet loss, or device offline scenarios. For more context, include the metric name and affected device."

    return {
        "answer": response,
        "source": "rule_based",
        "disclaimer": "This is a rule-based recommendation. Always verify with actual network data before taking action."
    }
