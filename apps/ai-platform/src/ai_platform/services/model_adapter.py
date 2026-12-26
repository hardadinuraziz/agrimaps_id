from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any, Protocol


@dataclass
class InferenceResult:
    text: str
    model: str
    provider: str
    usage: dict[str, Any]
    latency_ms: float


class ModelAdapter(Protocol):
    def infer(self, prompt: str, model: str, timeout: float = 30.0) -> InferenceResult: ...


class MockAdapter:
    provider = "mock"

    def infer(self, prompt: str, model: str, timeout: float = 30.0) -> InferenceResult:
        return InferenceResult(text=f"mock response to: {prompt}", model=model, provider=self.provider, usage={"tokens": len(prompt.split())}, latency_ms=1.0)


class OpenAICompatibleAdapter:
    provider = "openai-compatible"

    def __init__(self, base_url: str | None = None, api_key: str | None = None) -> None:
        self.base_url = base_url or os.getenv("AI_PROVIDER_BASE_URL", "")
        self.api_key = api_key or os.getenv("AI_PROVIDER_API_KEY", "")

    def is_configured(self) -> bool:
        return bool(self.base_url and self.api_key)

    def infer(self, prompt: str, model: str, timeout: float = 30.0) -> InferenceResult:
        if not self.is_configured():
            raise RuntimeError("provider not configured")
        # Real call not executed in tests; adapter contract only.
        raise NotImplementedError("real inference requires approved credentials")
