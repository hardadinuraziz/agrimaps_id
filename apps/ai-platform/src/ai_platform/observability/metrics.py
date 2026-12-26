from __future__ import annotations

from collections import defaultdict


class MetricsRegistry:
    def __init__(self) -> None:
        self._counters: dict[str, float] = defaultdict(float)
        self._latencies: dict[str, list[float]] = defaultdict(list)

    def inc(self, name: str, value: float = 1.0) -> None:
        self._counters[name] += value

    def observe(self, name: str, value: float) -> None:
        self._latencies[name].append(value)

    def snapshot(self) -> dict:
        return {"counters": dict(self._counters), "latencies": {k: len(v) for k, v in self._latencies.items()}}
