from __future__ import annotations

import os
from typing import Optional

from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.trace import Tracer

from ai_platform.core.config import settings

_tracer: Optional[Tracer] = None


def configure_tracing() -> None:
    """Initialize OpenTelemetry tracing with OTLP exporter."""
    global _tracer

    otlp_endpoint = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:4318")
    service_name = os.getenv("OTEL_SERVICE_NAME", settings.service_name)

    resource = Resource.create(
        {
            "service.name": service_name,
            "service.version": settings.version,
            "deployment.environment": settings.environment,
        }
    )

    provider = TracerProvider(resource=resource)
    exporter = OTLPSpanExporter(endpoint=otlp_endpoint)
    processor = BatchSpanProcessor(exporter)
    provider.add_span_processor(processor)

    trace.set_tracer_provider(provider)
    _tracer = trace.get_tracer(service_name, settings.version)


def get_tracer() -> Tracer:
    """Return the configured tracer, initializing if needed."""
    global _tracer
    if _tracer is None:
        configure_tracing()
    return _tracer
