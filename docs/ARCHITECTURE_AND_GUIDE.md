# NetPulse AI Documentation

## 1. System Architecture
NetPulse AI follows a layered modular architecture:
- **Presentation Layer**: React 18 + TypeScript + Vite + Tailwind CSS + Recharts + TanStack Query.
- **API & Business Layer**: FastAPI + Pydantic v2 + SQLAlchemy 2.0 + JWT RBAC.
- **Intelligence Layer**: Rule-based threshold engine + Scikit-learn Isolation Forest anomaly detection + NetPulse Copilot.
- **Simulation & Mediation Layer**: Built-in 20-device demo simulation service + REST/Prometheus/SNMP/CSV collector registry.
- **Persistence Layer**: PostgreSQL 15 with Alembic migrations.

## 2. Database Schema
- `roles` (`id`, `name`, `description`)
- `users` (`id`, `email`, `username`, `hashed_password`, `full_name`, `role_id`, `is_active`, `created_at`, `updated_at`)
- `devices` (`id`, `name`, `type`, `status`, `ip_address`, `location`, `vendor`, `model`, `description`, `snmp_community`, `uptime_percent`, `last_seen`, `created_at`, `updated_at`)
- `metrics` (`id`, `device_id`, `metric_name`, `metric_value`, `unit`, `source`, `timestamp`) with composite index `ix_metrics_device_name_time`
- `anomalies` (`id`, `device_id`, `metric_name`, `metric_value`, `anomaly_score`, `severity`, `status`, `detection_method`, `description`, `recommendation`, `detected_at`, `resolved_at`)
- `incidents` (`id`, `title`, `description`, `severity`, `status`, `device_id`, `assignee_id`, `recommendation`, `created_at`, `updated_at`, `resolved_at`)
- `incident_notes` (`id`, `incident_id`, `content`, `author_id`, `created_at`)
- `notifications` (`id`, `user_id`, `type`, `title`, `message`, `is_read`, `created_at`)
- `audit_logs` (`id`, `user_id`, `action`, `resource`, `resource_id`, `details`, `ip_address`, `created_at`)
- `data_collectors` (`id`, `name`, `type`, `status`, `config`, `description`, `is_active`, `last_collection`, `collection_count`, `error_count`, `last_error`, `created_at`, `updated_at`)

## 3. Testing Guide
Run backend tests using pytest (uses in-memory SQLite):
```bash
cd backend
pytest tests/ -v
```
Run frontend typecheck and production build:
```bash
cd frontend
npm run build
```

## 4. Demo Guide
1. Start the stack with `docker-compose up -d` (or run backend + frontend locally).
2. Open `http://localhost:3000` (Docker) or `http://localhost:5173` (local dev).
3. Sign in with `admin@netpulse.ai` / `admin123`.
4. Navigate to **Data Collection** to start/stop/reset the 20-device demo simulation.
5. Explore **Overview**, **Live Metrics**, **Fault Detection** (including ML Isolation Forest analysis), **Incidents & Alerts**, **Analytics & Reports** (with CSV export), and **NetPulse Copilot**.
