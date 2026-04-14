"""
Consumer workers — 5 parallel async tasks that process claims from the input queue.

Each worker:
1. Dequeues a message from the input queue
2. Sets claim status to Processing
3. Simulates a processing delay (1-3 seconds)
4. 80% success → Completed + output queue / 20% fail → Error + DLQ
5. Logs every step
6. Broadcasts updates via WebSocket
"""

from __future__ import annotations

import asyncio
import random
from datetime import datetime

from app.config import (
    DEAD_LETTER_QUEUE,
    FAILURE_RATE,
    INPUT_QUEUE,
    MAX_PROCESSING_DELAY,
    MIN_PROCESSING_DELAY,
    OUTPUT_QUEUE,
)
from app.models import ClaimStatus, LogType
from app.queue_engine import service_bus
from app.store import store
from app.ws_manager import ws_manager


async def _broadcast_claim(claim_id: str) -> None:
    """Broadcast the latest claim state to all WebSocket clients."""
    claim = await store.get_claim(claim_id)
    if claim:
        await ws_manager.broadcast("claim_update", claim.model_dump())


async def _broadcast_metrics() -> None:
    """Broadcast current metrics to all WebSocket clients."""
    queue_sizes = {
        "input": service_bus.input_queue_size,
        "output": service_bus.output_queue_size,
        "dlq": service_bus.dlq_size,
    }
    metrics = await store.get_metrics(queue_sizes)
    await ws_manager.broadcast("metrics_update", metrics)


async def consumer_worker(worker_id: int) -> None:
    """
    Long-running consumer coroutine.

    Continuously polls the input queue and processes claims.
    """
    service_name = f"Consumer-{worker_id}"
    print(f"[{service_name}] Started")

    while True:
        try:
            message = await service_bus.receive(INPUT_QUEUE, timeout=2.0)
            if message is None:
                continue

            claim_id = message.get("claim_id", "UNKNOWN")

            # ── Mark Processing ──────────────────────────────────────
            await store.update_claim(
                claim_id,
                status=ClaimStatus.PROCESSING,
                processing_started_at=datetime.utcnow().isoformat(),
                processed_by=service_name,
            )
            await store.add_log(
                claim_id=claim_id,
                service_name=service_name,
                log_type=LogType.INBOUND,
                message=f"Claim picked up for processing by {service_name}",
                details={"worker_id": worker_id, "queue": INPUT_QUEUE},
            )
            await _broadcast_claim(claim_id)
            await _broadcast_metrics()

            # ── Simulate processing delay ────────────────────────────
            delay = random.uniform(MIN_PROCESSING_DELAY, MAX_PROCESSING_DELAY)
            await asyncio.sleep(delay)

            # ── Determine outcome ────────────────────────────────────
            success = random.random() > FAILURE_RATE

            completed_at = datetime.utcnow().isoformat()
            started_at_str = (await store.get_claim(claim_id)).processing_started_at
            if started_at_str:
                started_at = datetime.fromisoformat(started_at_str)
                latency = (datetime.fromisoformat(completed_at) - started_at).total_seconds()
                await store.record_latency(latency)

            if success:
                await store.update_claim(
                    claim_id,
                    status=ClaimStatus.COMPLETED,
                    processing_completed_at=completed_at,
                )
                await service_bus.send(OUTPUT_QUEUE, {**message, "status": "Completed"})
                await store.add_log(
                    claim_id=claim_id,
                    service_name=service_name,
                    log_type=LogType.OUTBOUND,
                    message=f"Claim processed successfully by {service_name}",
                    details={
                        "worker_id": worker_id,
                        "processing_time": round(delay, 2),
                        "queue": OUTPUT_QUEUE,
                    },
                )
                print(f"[{service_name}] [OK] Claim {claim_id} completed ({delay:.1f}s)")
            else:
                error_msg = random.choice([
                    "Validation failed: missing policy details",
                    "External service timeout during adjudication",
                    "Data integrity check failed",
                    "Coverage verification error",
                    "Payment gateway unreachable",
                ])
                await store.update_claim(
                    claim_id,
                    status=ClaimStatus.ERROR,
                    processing_completed_at=completed_at,
                    error_message=error_msg,
                )
                await service_bus.send(
                    DEAD_LETTER_QUEUE,
                    {**message, "status": "Error", "error": error_msg},
                )
                await store.add_log(
                    claim_id=claim_id,
                    service_name=service_name,
                    log_type=LogType.ERROR,
                    message=f"Claim processing failed: {error_msg}",
                    details={
                        "worker_id": worker_id,
                        "processing_time": round(delay, 2),
                        "error": error_msg,
                        "queue": DEAD_LETTER_QUEUE,
                    },
                )
                print(f"[{service_name}] [FAIL] Claim {claim_id} failed: {error_msg}")

            await _broadcast_claim(claim_id)
            await _broadcast_metrics()

        except asyncio.CancelledError:
            print(f"[{service_name}] Shutting down")
            break
        except Exception as exc:
            print(f"[{service_name}] Unexpected error: {exc}")
            await asyncio.sleep(1)
