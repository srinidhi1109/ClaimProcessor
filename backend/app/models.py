"""Pydantic models for the claims processing platform."""

from __future__ import annotations

import enum
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


# ── Enums ────────────────────────────────────────────────────────────────────

class ClaimStatus(str, enum.Enum):
    PENDING = "Pending"
    PROCESSING = "Processing"
    COMPLETED = "Completed"
    ERROR = "Error"


class LogType(str, enum.Enum):
    INBOUND = "Inbound"
    OUTBOUND = "Outbound"
    ERROR = "Error"


# ── Request Models ───────────────────────────────────────────────────────────

class ClaimCreateRequest(BaseModel):
    claimant_name: str = Field(..., min_length=1, examples=["John Doe"])
    policy_number: str = Field(..., min_length=1, examples=["POL-001"])
    loss_date: str = Field(..., examples=["2026-01-15"])
    loss_description: str = Field(..., examples=["Vehicle collision at intersection"])
    amount: float = Field(..., gt=0, examples=[5000.00])


# ── Domain Models ────────────────────────────────────────────────────────────

class Claim(BaseModel):
    claim_id: str
    claimant_name: str
    policy_number: str
    loss_date: str
    loss_description: str
    amount: float
    status: ClaimStatus = ClaimStatus.PENDING
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    processing_started_at: Optional[str] = None
    processing_completed_at: Optional[str] = None
    processed_by: Optional[str] = None
    error_message: Optional[str] = None
    retry_count: int = 0


class LogEntry(BaseModel):
    log_id: str
    claim_id: str
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    service_name: str
    log_type: LogType
    message: str
    details: Optional[dict[str, Any]] = None


class Metrics(BaseModel):
    total_transactions: int = 0
    processed_count: int = 0
    pending_count: int = 0
    error_count: int = 0
    success_rate: float = 0.0
    throughput: float = 0.0  # messages/sec
    avg_processing_latency: float = 0.0  # seconds
    processing_efficiency: float = 0.0  # %
    input_queue_size: int = 0
    output_queue_size: int = 0
    dlq_size: int = 0
    transactions_per_hour: list[dict[str, Any]] = Field(default_factory=list)


# ── WebSocket Message ────────────────────────────────────────────────────────

class WSMessage(BaseModel):
    type: str
    data: dict[str, Any]
