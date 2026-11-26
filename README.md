# NetPulse AI — Intelligent Network Monitoring & Infrastructure Analytics Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-blue)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-blue)](https://docker.com)

> **Enterprise-grade Network Monitoring, Fault Detection & Infrastructure Analytics SaaS Platform**

NetPulse AI is a full-stack, production-quality network operations platform designed to monitor network infrastructure, detect anomalies using machine learning, manage incidents, and generate analytics reports. Built for demonstration to technology and telecommunications organizations.

---

## 📋 Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Quick Start](#quick-start)
- [Docker Deployment](#docker-deployment)
- [Manual Setup](#manual-setup)
- [Demo Credentials](#demo-credentials)
- [API Documentation](#api-documentation)
- [Architecture](#architecture)
- [Project Structure](#project-structure)

---

## ✨ Features

| Module | Description |
|--------|-------------|
| **Overview Dashboard** | Real-time KPI cards, traffic charts, incident feed, anomaly summary |
| **Device Management** | Full CRUD for routers, switches, servers, firewalls, VMs with filtering |
| **Live Metrics** | Auto-refreshing metric charts for CPU, memory, latency, bandwidth, packet loss |
| **Fault Detection** | Rule-based thresholds + ML Isolation Forest anomaly detection |
| **Incident Management** | Full workflow: open → acknowledged → investigating → resolved |
| **Analytics & Reports** | Period summaries, daily charts, CSV export |
| **Data Collection** | Collector management, demo simulation engine |
| **NetPulse Copilot** | Rule-based AI troubleshooting assistant |
| **Demo Simulation** | Realistic network simulation for 20 devices without real hardware |
| **Authentication** | JWT-based auth, role-based access (Admin/Engineer/Viewer) |

---

## 🛠 Technology Stack

### Frontend
- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS** — utility-first styling
- **Recharts** — interactive charts
- **TanStack Query** — server state management
- **React Router 6** — client-side routing
- **Zustand** — auth state
- **Sonner** — toast notifications

### Backend
- **Python 3.11** + **FastAPI** — async REST APIs
- **SQLAlchemy 2.0** — ORM with PostgreSQL
- **Alembic** — database migrations
- **Pydantic 2** — data validation
- **Scikit-learn** — Isolation Forest anomaly detection
- **python-jose** — JWT authentication
- **PassLib** — password hashing

### Infrastructure
- **PostgreSQL 15** — primary database
- **Docker + Docker Compose** — containerized deployment

---

## 🚀 Quick Start (Docker)

### Prerequisites
- Docker Desktop installed and running
- Git

```bash
# Clone the repository
git clone https://github.com/Kunjalb29/NETPulse-AI.git
cd NETPulse-AI

# Copy and configure environment (optional — defaults work for demo)
cp backend/.env.example backend/.env

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f backend
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs (Swagger)**: http://localhost:8000/api/docs

---

## 💻 Manual Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+

### 1. Database Setup

```sql
-- Connect to PostgreSQL and run:
CREATE DATABASE netpulse_db;
CREATE USER netpulse WITH ENCRYPTED PASSWORD 'netpulse123';
GRANT ALL PRIVILEGES ON DATABASE netpulse_db TO netpulse;
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Linux/Mac)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env with your database URL and secret key

# Start backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend auto-creates tables and seeds demo data on first startup.

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs at http://localhost:5173

---

## 🔐 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Administrator** | admin@netpulse.ai | admin123 |
| **Network Engineer** | engineer@netpulse.ai | eng123 |
| **Viewer** | viewer@netpulse.ai | view123 |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    React Frontend (Vite)                 │
│    Dashboard | Devices | Metrics | Incidents | Reports  │
└─────────────────────┬───────────────────────────────────┘
                      │ REST API + JWT Auth
┌─────────────────────▼───────────────────────────────────┐
│                   FastAPI Backend                        │
│  Auth | Devices | Metrics | Incidents | Anomalies       │
├─────────────────────────────────────────────────────────┤
│              Fault Detection Engine                     │
│   Rule-Based Thresholds | Isolation Forest ML           │
├─────────────────────────────────────────────────────────┤
│             Demo Simulation Service                     │
│  20 Devices | Realistic Metric Generation | Anomalies  │
└─────────────────────┬───────────────────────────────────┘
                      │ SQLAlchemy ORM
┌─────────────────────▼───────────────────────────────────┐
│                  PostgreSQL Database                     │
│  Users | Devices | Metrics | Incidents | Anomalies     │
└─────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
NETPulse-AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/          # auth, devices, metrics, incidents...
│   │   │   └── deps.py          # JWT dependency injection
│   │   ├── core/
│   │   │   ├── config.py        # App configuration
│   │   │   └── security.py      # JWT + password hashing
│   │   ├── db/
│   │   │   ├── base.py          # SQLAlchemy engine & session
│   │   │   └── init_db.py       # Schema creation & demo seeding
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/
│   │   │   └── simulation.py    # Demo network simulation
│   │   └── main.py              # FastAPI app entry point
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/client.ts        # Axios API client
│   │   ├── components/
│   │   │   ├── layout/          # AppLayout, Sidebar, TopNav
│   │   │   └── shared/          # Reusable UI components
│   │   ├── pages/               # All application pages
│   │   ├── store/auth.ts        # Zustand auth store
│   │   └── App.tsx              # Router setup
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login and get JWT token |
| POST | `/api/auth/register` | Register new user |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/dashboard/overview` | Dashboard KPIs and summaries |
| GET | `/api/dashboard/traffic` | Traffic time-series data |
| GET/POST | `/api/devices` | List/create devices |
| GET/PUT/DELETE | `/api/devices/{id}` | Device CRUD |
| GET | `/api/metrics` | Metric records with filters |
| GET | `/api/metrics/summary` | Aggregated metric stats |
| GET/POST | `/api/incidents` | List/create incidents |
| PUT | `/api/incidents/{id}` | Update incident status |
| POST | `/api/incidents/{id}/notes` | Add investigation note |
| GET | `/api/anomalies` | List detected anomalies |
| POST | `/api/anomalies/analyze` | Run ML anomaly analysis |
| GET | `/api/reports/summary` | Analytics report data |
| GET | `/api/reports/export` | Download CSV report |
| GET/POST | `/api/collectors` | Data collector management |
| POST | `/api/simulation/start` | Start demo simulation |
| POST | `/api/simulation/stop` | Stop demo simulation |
| POST | `/api/simulation/reset` | Reset simulation data |
| POST | `/api/copilot/ask` | AI troubleshooting assistant |
| GET | `/api/health` | Backend health check |

Full interactive API docs: http://localhost:8000/api/docs

---

## 🤖 Demo Simulation

The platform includes a network simulation engine that generates realistic metrics:

**20 simulated devices:**
- 5 Routers (Core + Edge)
- 5 Switches (Core + Access + Distribution)
- 5 Servers (App + DB + Monitoring)
- 3 Firewalls (Perimeter + Internal)
- 2 Virtual Machines

**Simulated metrics per device:**
- CPU utilization (with realistic peaks and valleys)
- Memory utilization
- Network bandwidth (inbound/outbound)
- Latency
- Packet loss (with occasional spikes)
- Uptime percentage

**Automatic fault simulation:**
- Occasional CPU spikes above thresholds
- Memory pressure events
- Latency spikes
- Device degradation and recovery

Start the simulation from the Data Collection page or via API:
```bash
curl -X POST http://localhost:8000/api/simulation/start \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🔧 Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string |
| `SECRET_KEY` | (required in production) | JWT signing key (min 32 chars) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | JWT token lifetime |
| `DEMO_MODE` | `true` | Enable demo simulation on startup |
| `CORS_ORIGINS` | `http://localhost:5173` | Allowed frontend origins |
| `OPENAI_API_KEY` | (optional) | For LLM-enhanced Copilot |

---

## 🗄 Database Schema

**Core tables:**
- `users` — authentication and profiles
- `roles` — admin, engineer, viewer
- `devices` — monitored network devices
- `metrics` — time-series performance data
- `anomalies` — detected fault conditions
- `incidents` — incident management records
- `incident_notes` — investigation notes
- `notifications` — user notifications
- `audit_logs` — administrative action log
- `data_collectors` — collection source configuration

---

## 🚀 Future Enhancements

- [ ] Real SNMP polling integration
- [ ] Prometheus metrics scraping
- [ ] Email/SMS alert notifications
- [ ] Grafana dashboard integration
- [ ] Advanced network topology visualization
- [ ] Custom alert rule builder
- [ ] Multi-tenant support
- [ ] Mobile application
- [ ] Integration with Jira/ServiceNow for incident management
- [ ] LLM-powered Copilot with OpenAI GPT-4

---

## 📄 License

MIT License — built for demonstration purposes.

---

*NetPulse AI — Built with ❤️ for enterprise network operations teams*
