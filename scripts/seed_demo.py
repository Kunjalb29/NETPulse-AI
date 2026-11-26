#!/usr/bin/env python3
"""
Seed script — can be run independently to reset and re-seed demo data.
Usage: python scripts/seed_demo.py
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from app.db.base import SessionLocal
from app.db.init_db import init_db, seed_demo_data
from app.services.simulation import run_simulation_cycle

print("Initializing database...")
init_db()

db = SessionLocal()
try:
    print("Seeding demo data...")
    seed_demo_data(db)
    print("Running initial simulation cycle...")
    n = run_simulation_cycle(db)
    print(f"Generated metrics for {n} devices")
    print("Done! NetPulse AI is ready.")
finally:
    db.close()
