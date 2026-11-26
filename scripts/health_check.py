#!/usr/bin/env python3
"""
Quick health check script for NetPulse AI
Run with: python scripts/health_check.py
"""
import requests
import sys

BASE_URL = "http://localhost:8000"

def check(label, url, expected_status=200):
    try:
        r = requests.get(url, timeout=5)
        ok = r.status_code == expected_status
        print(f"  {'✓' if ok else '✗'} {label}: {r.status_code}")
        return ok
    except Exception as e:
        print(f"  ✗ {label}: {e}")
        return False

print("NetPulse AI Health Check")
print("=" * 40)

results = [
    check("Backend health", f"{BASE_URL}/api/health"),
    check("API docs", f"{BASE_URL}/api/docs"),
    check("OpenAPI spec", f"{BASE_URL}/api/openapi.json"),
]

print(f"\n{'All checks passed!' if all(results) else 'Some checks FAILED'}")
sys.exit(0 if all(results) else 1)
