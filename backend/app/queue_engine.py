"""
In-memory Service Bus Simulator.

Provides three asyncio queues that mimic Azure Service Bus:
  - input_queue   (claims waiting to be processed)
  - output_queue  (successfully processed claims)
  - dead_letter_queue (failed claims)

Drop-in replaceable with real Azure Service Bus SDK later.
"""

from __future__ import annotations

import asyncio
from typing import Any


class ServiceBusSimulator:
    """Simulates Azure Service Bus with three async queues."""

    def __init__(self) -> None:
        self.input_queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()
        self.output_queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()
        self.dead_letter_queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()

        # Counters for metrics (total ever enqueued)
        self._input_total = 0
        self._output_total = 0
        self._dlq_total = 0

    # ── Queue accessors ──────────────────────────────────────────────────

    def _get_queue(self, queue_name: str) -> asyncio.Queue[dict[str, Any]]:
        mapping = {
            "input_queue": self.input_queue,
            "output_queue": self.output_queue,
            "dead_letter_queue": self.dead_letter_queue,
        }
        q = mapping.get(queue_name)
        if q is None:
            raise ValueError(f"Unknown queue: {queue_name}")
        return q

    # ── Public API ───────────────────────────────────────────────────────

    async def send(self, queue_name: str, message: dict[str, Any]) -> None:
        """Enqueue a message."""
        q = self._get_queue(queue_name)
        await q.put(message)
        if queue_name == "input_queue":
            self._input_total += 1
        elif queue_name == "output_queue":
            self._output_total += 1
        elif queue_name == "dead_letter_queue":
            self._dlq_total += 1

    async def receive(self, queue_name: str, timeout: float = 1.0) -> dict[str, Any] | None:
        """Dequeue a message. Returns None on timeout."""
        q = self._get_queue(queue_name)
        try:
            return await asyncio.wait_for(q.get(), timeout=timeout)
        except asyncio.TimeoutError:
            return None

    # ── Sizes ────────────────────────────────────────────────────────────

    @property
    def input_queue_size(self) -> int:
        return self.input_queue.qsize()

    @property
    def output_queue_size(self) -> int:
        return self.output_queue.qsize()

    @property
    def dlq_size(self) -> int:
        return self.dead_letter_queue.qsize()

    @property
    def totals(self) -> dict[str, int]:
        return {
            "input_total": self._input_total,
            "output_total": self._output_total,
            "dlq_total": self._dlq_total,
        }


# Singleton instance
service_bus = ServiceBusSimulator()
