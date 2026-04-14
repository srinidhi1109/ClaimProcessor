"""Claims API routes."""

from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Query

from app.config import INPUT_QUEUE
from app.models import Claim, ClaimCreateRequest, ClaimStatus, LogType
from app.queue_engine import service_bus
from app.store import store
from app.ws_manager import ws_manager

router = APIRouter(prefix="/claims", tags=["Claims"])


@router.post("", status_code=201)
async def create_claim(req: ClaimCreateRequest):
    """Create a new FNOL claim, enqueue it for processing."""
    claim_id = f"CLM-{uuid.uuid4().hex[:8].upper()}"

    claim = Claim(
        claim_id=claim_id,
        claimant_name=req.claimant_name,
        policy_number=req.policy_number,
        loss_date=req.loss_date,
        loss_description=req.loss_description,
        amount=req.amount,
    )
    await store.add_claim(claim)

    # Enqueue to input queue
    await service_bus.send(INPUT_QUEUE, {
        "claim_id": claim_id,
        "claimant_name": req.claimant_name,
        "policy_number": req.policy_number,
        "loss_date": req.loss_date,
        "loss_description": req.loss_description,
        "amount": req.amount,
        "created_at": claim.created_at,
    })

    # Log inbound request
    await store.add_log(
        claim_id=claim_id,
        service_name="API-Gateway",
        log_type=LogType.INBOUND,
        message="FNOL claim created and enqueued",
        details={
            "request": req.model_dump(),
            "queue": INPUT_QUEUE,
        },
    )

    # Broadcast updates
    await ws_manager.broadcast("claim_update", claim.model_dump())
    queue_sizes = {
        "input": service_bus.input_queue_size,
        "output": service_bus.output_queue_size,
        "dlq": service_bus.dlq_size,
    }
    metrics = await store.get_metrics(queue_sizes)
    await ws_manager.broadcast("metrics_update", metrics)

    return {"status": "created", "claim": claim.model_dump()}


@router.get("")
async def get_claims(
    status: str | None = Query(None, description="Filter by status"),
    search: str | None = Query(None, description="Search by claim ID, name, or policy"),
):
    """Return all claims, optionally filtered."""
    claims = await store.get_all_claims(status=status, search=search)
    return {"claims": [c.model_dump() for c in claims]}


@router.get("/{claim_id}")
async def get_claim(claim_id: str):
    """Return a single claim by ID."""
    claim = await store.get_claim(claim_id)
    if not claim:
        return {"error": "Claim not found"}, 404
    # Get logs for this claim
    logs = await store.get_logs(claim_id=claim_id)
    return {
        "claim": claim.model_dump(),
        "logs": [l.model_dump() for l in logs],
    }


@router.post("/retry/{claim_id}")
async def retry_claim(claim_id: str):
    """Move an errored claim back to the input queue for reprocessing."""
    claim = await store.get_claim(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    if claim.status != ClaimStatus.ERROR:
        return {"error": "Only errored claims can be retried"}

    # Reset claim state
    await store.update_claim(
        claim_id,
        status=ClaimStatus.PENDING,
        error_message=None,
        processing_started_at=None,
        processing_completed_at=None,
        processed_by=None,
        retry_count=claim.retry_count + 1,
    )

    # Re-enqueue
    await service_bus.send(INPUT_QUEUE, {
        "claim_id": claim_id,
        "claimant_name": claim.claimant_name,
        "policy_number": claim.policy_number,
        "loss_date": claim.loss_date,
        "loss_description": claim.loss_description,
        "amount": claim.amount,
        "created_at": claim.created_at,
        "retry_count": claim.retry_count + 1,
    })

    await store.add_log(
        claim_id=claim_id,
        service_name="API-Gateway",
        log_type=LogType.INBOUND,
        message=f"Claim retried (attempt #{claim.retry_count + 1})",
        details={"queue": INPUT_QUEUE},
    )

    updated = await store.get_claim(claim_id)
    await ws_manager.broadcast("claim_update", updated.model_dump())

    return {"status": "retried", "claim": updated.model_dump()}


@router.post("/complete/{claim_id}")
async def mark_complete(claim_id: str):
    """Manually mark a claim as completed."""
    claim = await store.get_claim(claim_id)
    if not claim:
        return {"error": "Claim not found"}

    await store.update_claim(
        claim_id,
        status=ClaimStatus.COMPLETED,
        processing_completed_at=datetime.utcnow().isoformat(),
    )
    await store.add_log(
        claim_id=claim_id,
        service_name="API-Gateway",
        log_type=LogType.OUTBOUND,
        message="Claim manually marked as completed",
    )

    updated = await store.get_claim(claim_id)
    await ws_manager.broadcast("claim_update", updated.model_dump())

    return {"status": "completed", "claim": updated.model_dump()}
