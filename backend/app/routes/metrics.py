"""Metrics API route."""

from fastapi import APIRouter

from app.queue_engine import service_bus
from app.store import store

router = APIRouter(prefix="/metrics", tags=["Metrics"])


@router.get("")
async def get_metrics():
    """Return current system metrics and queue health."""
    queue_sizes = {
        "input": service_bus.input_queue_size,
        "output": service_bus.output_queue_size,
        "dlq": service_bus.dlq_size,
    }
    metrics = await store.get_metrics(queue_sizes)
    return metrics
