"""
In-memory data store for claims, logs, and metrics history.

Provides thread-safe (asyncio-lock-guarded) access to all shared state.
"""

from __future__ import annotations

import asyncio
import uuid
from collections import defaultdict
from datetime import datetime, timedelta
from typing import Any

from app.config import LOG_RETENTION_DAYS
from app.models import Claim, ClaimStatus, LogEntry, LogType


class DataStore:
    """Central in-memory store for the entire application."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self.claims: dict[str, Claim] = {}
        self.logs: list[LogEntry] = []

        # Metrics tracking
        self._processing_latencies: list[float] = []
        self._transactions_per_hour: dict[str, int] = defaultdict(int)
        self._start_time: datetime = datetime.utcnow()

    # ── Claims ───────────────────────────────────────────────────────────

    async def add_claim(self, claim: Claim) -> Claim:
        async with self._lock:
            self.claims[claim.claim_id] = claim
            hour_key = datetime.utcnow().strftime("%Y-%m-%d %H:00")
            self._transactions_per_hour[hour_key] += 1
            return claim

    async def get_claim(self, claim_id: str) -> Claim | None:
        async with self._lock:
            return self.claims.get(claim_id)

    async def get_all_claims(
        self,
        status: str | None = None,
        search: str | None = None,
    ) -> list[Claim]:
        async with self._lock:
            result = list(self.claims.values())
        if status:
            result = [c for c in result if c.status.value == status]
        if search:
            s = search.lower()
            result = [
                c for c in result
                if s in c.claim_id.lower()
                or s in c.claimant_name.lower()
                or s in c.policy_number.lower()
            ]
        # Sort newest first
        result.sort(key=lambda c: c.created_at, reverse=True)
        return result

    async def update_claim(self, claim_id: str, **kwargs: Any) -> Claim | None:
        async with self._lock:
            claim = self.claims.get(claim_id)
            if claim is None:
                return None
            for k, v in kwargs.items():
                setattr(claim, k, v)
            claim.updated_at = datetime.utcnow().isoformat()
            self.claims[claim_id] = claim
            return claim

    # ── Logs ─────────────────────────────────────────────────────────────

    async def add_log(
        self,
        claim_id: str,
        service_name: str,
        log_type: LogType,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> LogEntry:
        entry = LogEntry(
            log_id=f"LOG-{uuid.uuid4().hex[:8].upper()}",
            claim_id=claim_id,
            service_name=service_name,
            log_type=log_type,
            message=message,
            details=details,
        )
        async with self._lock:
            self.logs.append(entry)
        return entry

    async def get_logs(
        self,
        log_type: str | None = None,
        claim_id: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> list[LogEntry]:
        # Purge old logs (simulated 15-day retention)
        cutoff = (datetime.utcnow() - timedelta(days=LOG_RETENTION_DAYS)).isoformat()
        async with self._lock:
            self.logs = [l for l in self.logs if l.timestamp >= cutoff]
            result = list(self.logs)

        if log_type:
            result = [l for l in result if l.log_type.value == log_type]
        if claim_id:
            cid = claim_id.lower()
            result = [l for l in result if cid in l.claim_id.lower()]
        if start_date:
            result = [l for l in result if l.timestamp >= start_date]
        if end_date:
            result = [l for l in result if l.timestamp <= end_date]
        result.sort(key=lambda l: l.timestamp, reverse=True)
        return result

    # ── Latency tracking ─────────────────────────────────────────────────

    async def record_latency(self, latency_seconds: float) -> None:
        async with self._lock:
            self._processing_latencies.append(latency_seconds)

    # ── Computed Metrics ─────────────────────────────────────────────────

    async def get_metrics(self, queue_sizes: dict[str, int]) -> dict[str, Any]:
        async with self._lock:
            claims_list = list(self.claims.values())
            latencies = list(self._processing_latencies)
            tph = dict(self._transactions_per_hour)

        total = len(claims_list)
        processed = sum(1 for c in claims_list if c.status == ClaimStatus.COMPLETED)
        pending = sum(1 for c in claims_list if c.status == ClaimStatus.PENDING)
        processing = sum(1 for c in claims_list if c.status == ClaimStatus.PROCESSING)
        errors = sum(1 for c in claims_list if c.status == ClaimStatus.ERROR)

        success_rate = (processed / total * 100) if total > 0 else 0.0
        avg_latency = (sum(latencies) / len(latencies)) if latencies else 0.0
        elapsed = max((datetime.utcnow() - self._start_time).total_seconds(), 1)
        throughput = (processed + errors) / elapsed

        # Efficiency: completed out of all finished (completed + error)
        finished = processed + errors
        efficiency = (processed / finished * 100) if finished > 0 else 0.0

        # Transactions per hour list (for chart)
        tph_list = [
            {"hour": k, "count": v}
            for k, v in sorted(tph.items())
        ]

        return {
            "total_transactions": total,
            "processed_count": processed,
            "pending_count": pending + processing,
            "error_count": errors,
            "success_rate": round(success_rate, 1),
            "throughput": round(throughput, 4),
            "avg_processing_latency": round(avg_latency, 2),
            "processing_efficiency": round(efficiency, 1),
            "input_queue_size": queue_sizes.get("input", 0),
            "output_queue_size": queue_sizes.get("output", 0),
            "dlq_size": queue_sizes.get("dlq", 0),
            "transactions_per_hour": tph_list,
        }


# Singleton instance
store = DataStore()
