# ClaimFlow — Distributed Claims Processing Platform

A production-ready distributed message-driven claims processing system built with **FastAPI**, **React + Tailwind CSS**, and an in-memory **Service Bus simulator**. Replaces legacy Guidewire ClaimCenter with a modern, scalable microservices architecture.

---

## 🏗️ Architecture

```
┌────────────────┐     ┌──────────────┐     ┌─────────────────┐
│  React UI      │────▶│  FastAPI API  │────▶│  Input Queue    │
│  (Dashboard,   │◀─ws─│  Gateway      │     │  (Service Bus)  │
│  Claims, Logs) │     └──────────────┘     └────────┬────────┘
└────────────────┘                                    │
                                              ┌───────▼────────┐
                                              │  5 Consumer    │
                                              │  Workers       │
                                              │  (Parallel)    │
                                              └───────┬────────┘
                                                      │
                                         ┌────────────┴────────────┐
                                         ▼                         ▼
                                  ┌──────────────┐        ┌──────────────┐
                                  │ Output Queue │        │  DLQ         │
                                  │ (Success)    │        │  (Failures)  │
                                  └──────────────┘        └──────────────┘
```

### Flow
1. **FNOL claim** submitted via UI or API → stored in DB → pushed to **Input Queue**
2. **5 async consumer workers** pick messages from Input Queue in parallel
3. Each claim goes through **simulated processing** (1–3s delay)
4. **80% success** → Completed + Output Queue / **20% failure** → Error + Dead Letter Queue
5. **WebSocket broadcasts** update the React UI in real-time

---

## 📁 Folder Structure

```
MLProjFInal/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point + lifecycle
│   │   ├── config.py            # Constants and settings
│   │   ├── models.py            # Pydantic models
│   │   ├── queue_engine.py      # Service Bus simulator (3 queues)
│   │   ├── store.py             # In-memory data store
│   │   ├── consumers.py         # 5 parallel worker coroutines
│   │   ├── ws_manager.py        # WebSocket connection manager
│   │   └── routes/
│   │       ├── claims.py        # POST/GET /claims, /retry, /complete
│   │       ├── metrics.py       # GET /metrics
│   │       ├── logs.py          # GET /logs
│   │       └── ws.py            # WebSocket /ws
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Sidebar, StatusBadge, KPICard
│   │   │   ├── dashboard/       # ProcessingChart, QueueHealth
│   │   │   ├── claims/          # ClaimCard, ClaimDrawer
│   │   │   └── logs/            # (integrated in Logs page)
│   │   ├── pages/               # Dashboard, Claims, Logs
│   │   ├── services/            # api.js, ws.js
│   │   ├── hooks/               # useWebSocket.js
│   │   ├── App.jsx
│   │   └── index.css            # Tailwind + dark theme
│   ├── index.html
│   └── vite.config.js
└── README.md
```

---

## 🚀 Setup & Run

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The backend starts at `http://localhost:8000` with 5 consumer workers auto-started.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend starts at `http://localhost:5173`.

---

## 🧪 End-to-End Testing

### 1. Start both servers (two terminals)

```bash
# Terminal 1 — Backend
cd backend && uvicorn app.main:app --reload

# Terminal 2 — Frontend
cd frontend && npm run dev
```

### 2. Submit claims via UI
- Open `http://localhost:5173`
- Click **"+ Submit Claim"** or **"🚀 Submit Batch (5)"** on the Dashboard
- Watch KPIs update in real-time
- Navigate to **Claims** → see Kanban board populate
- Click a claim card → see full details in drawer
- Navigate to **Logs** → see all processing events

### 3. Submit claims via API

```bash
curl -X POST http://localhost:8000/claims -H "Content-Type: application/json" -d "{\"claimant_name\":\"John Doe\",\"policy_number\":\"POL-001\",\"loss_date\":\"2026-01-15\",\"loss_description\":\"Vehicle collision\",\"amount\":5000}"
```

```bash
# Check all claims
curl http://localhost:8000/claims

# Check metrics
curl http://localhost:8000/metrics

# Check logs
curl http://localhost:8000/logs
```

### 4. Retry a failed claim

```bash
curl -X POST http://localhost:8000/claims/retry/CLM-XXXXXXXX
```

---

## 🎯 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/claims` | Create FNOL claim |
| `GET` | `/claims` | List claims (query: `status`, `search`) |
| `GET` | `/claims/{id}` | Get claim + logs |
| `POST` | `/claims/retry/{id}` | Retry errored claim |
| `POST` | `/claims/complete/{id}` | Manually complete claim |
| `GET` | `/metrics` | Dashboard metrics |
| `GET` | `/logs` | Logs (query: `log_type`, `claim_id`) |
| `WS` | `/ws` | WebSocket for real-time updates |

---

## 🧠 Architecture Justification

### Why Queue-Based Architecture?

1. **No Single Point of Failure** — If a consumer crashes, messages stay in the queue and are picked up by other workers. No data is lost.

2. **Horizontal Scalability** — Adding more consumers (MKU = Multiple Key Units) is trivial. Just increase `NUM_CONSUMERS` in config. In production, this maps to multiple pods/containers.

3. **Backpressure Handling** — Input queue buffers burst traffic. Consumers process at their own rate. The system gracefully handles load spikes.

4. **Dead Letter Queue (DLQ)** — Failed messages are isolated in the DLQ instead of blocking the pipeline. They can be inspected, retried, or escalated.

### Why Better Than Guidewire ClaimCenter?

| Aspect | Guidewire ClaimCenter | ClaimFlow |
|--------|-----------------------|-----------|
| Architecture | Monolithic Java app | Distributed microservices |
| Scaling | Vertical (bigger servers) | Horizontal (more workers) |
| Deployment | Complex, heavyweight | Containerizable, CI/CD ready |
| Real-time | Polling/batch refresh | WebSocket live updates |
| Fault Tolerance | Single process crash = downtime | Queue + DLQ + retry = resilient |
| Customization | XML config, Gosu scripting | Python/React, open APIs |
| Cost | Enterprise license ($$$$) | Open-source stack |

### How Scaling Works

- **MKU Simulation**: `NUM_CONSUMERS` in `config.py` controls parallel workers
- In production: map to Azure Functions, Kubernetes pods, or Celery workers
- The queue decouples producers from consumers — scale independently
- Add consumers without changing any API or frontend code

### How DLQ Improves Fault Tolerance

- Failed claims are automatically routed to the Dead Letter Queue
- DLQ claims are visible in the UI (Error column in Kanban)
- **Retry mechanism**: One-click retry from UI or API (`POST /claims/retry/{id}`)
- Retry count is tracked to prevent infinite loops
- Error messages are preserved for debugging

---

## 📊 Metrics Exposed

| Metric | Description |
|--------|-------------|
| `total_transactions` | All claims ever created |
| `processed_count` | Successfully completed |
| `pending_count` | In queue or processing |
| `error_count` | Failed (in DLQ) |
| `success_rate` | % completed out of total |
| `throughput` | Messages processed per second |
| `avg_processing_latency` | Average processing time (seconds) |
| `processing_efficiency` | % completed out of all finished |
| `input_queue_size` | Current input queue depth |
| `output_queue_size` | Current output queue depth |
| `dlq_size` | Current DLQ depth |

---

## ⚙️ Configuration

Edit `backend/app/config.py`:

```python
NUM_CONSUMERS = 5         # Number of parallel workers
FAILURE_RATE = 0.20       # 20% failure simulation
MIN_PROCESSING_DELAY = 1.0  # Min processing time (sec)
MAX_PROCESSING_DELAY = 3.0  # Max processing time (sec)
LOG_RETENTION_DAYS = 15   # Simulated log retention
```

---

*Built as a modern replacement for Guidewire ClaimCenter using Python + React.*
