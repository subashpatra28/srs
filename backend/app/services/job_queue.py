"""Small background-job boundary with a safe local fallback.

Production can set JOB_QUEUE_HANDLER to ``module:function``. The handler
receives ``(job_name, payload)`` and owns integration with Celery, RQ, SQS,
or another managed queue. Local development and tests execute the callable
immediately when no adapter is configured.
"""
import importlib
import os
from collections.abc import Callable
from typing import Any


def enqueue(job_name: str, payload: dict[str, Any], fallback: Callable[[], Any] | None = None) -> Any:
    handler_path = os.getenv("JOB_QUEUE_HANDLER", "").strip()
    if not handler_path:
        return fallback() if fallback else {"status": "executed", "job": job_name}
    module_name, separator, function_name = handler_path.rpartition(":")
    if not separator:
        raise RuntimeError("JOB_QUEUE_HANDLER must use module:function format")
    handler = getattr(importlib.import_module(module_name), function_name, None)
    if not callable(handler):
        raise RuntimeError("Configured job queue handler is not callable")
    return handler(job_name, payload)
