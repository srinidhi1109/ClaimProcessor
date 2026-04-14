"""
FastAPI application entry point.

- Registers all API routes
- Starts/stops 5 consumer workers on app lifecycle
- Configures CORS for frontend
"""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS, NUM_CONSUMERS
from app.consumers import consumer_worker
from app.routes import claims, logs, metrics, ws

# ── Worker tasks ──────────────────────────────────────────────────────────────
_worker_tasks: list[asyncio.Task] = []


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Start consumers on startup, cancel them on shutdown."""
    # Startup
    print(f"[STARTUP] Starting {NUM_CONSUMERS} consumer workers...")
    for i in range(1, NUM_CONSUMERS + 1):
        task = asyncio.create_task(consumer_worker(i))
        _worker_tasks.append(task)
    print("[OK] All consumer workers started")

    yield

    # Shutdown
    print("[SHUTDOWN] Shutting down consumer workers...")
    for task in _worker_tasks:
        task.cancel()
    await asyncio.gather(*_worker_tasks, return_exceptions=True)
    _worker_tasks.clear()
    print("[OK] All consumer workers stopped")


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Claims Processing Platform",
    description="Distributed message-driven claims processing system",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(claims.router)
app.include_router(metrics.router)
app.include_router(logs.router)
app.include_router(ws.router)


@app.get("/", tags=["Health"])
async def health():
    return {"status": "running", "service": "Claims Processing Platform"}
