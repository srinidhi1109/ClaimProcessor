"""Logs API route."""

from fastapi import APIRouter, Query

from app.store import store

router = APIRouter(prefix="/logs", tags=["Logs"])


@router.get("")
async def get_logs(
    log_type: str | None = Query(None, description="Filter: Inbound, Outbound, Error"),
    claim_id: str | None = Query(None, description="Search by claim ID"),
    start_date: str | None = Query(None, description="ISO start date"),
    end_date: str | None = Query(None, description="ISO end date"),
):
    """Return application logs with optional filters."""
    logs = await store.get_logs(
        log_type=log_type,
        claim_id=claim_id,
        start_date=start_date,
        end_date=end_date,
    )
    return {"logs": [l.model_dump() for l in logs]}
