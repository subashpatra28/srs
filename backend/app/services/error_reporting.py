"""Opt-in error reporting boundary for Sentry/APM or a managed collector."""
import importlib
import os
from typing import Any


def report_exception(exc: Exception, context: dict[str, Any]) -> None:
    handler_path = os.getenv("ERROR_REPORTER_HANDLER", "").strip()
    if not handler_path:
        return
    module_name, separator, function_name = handler_path.rpartition(":")
    if not separator:
        raise RuntimeError("ERROR_REPORTER_HANDLER must use module:function format")
    handler = getattr(importlib.import_module(module_name), function_name, None)
    if not callable(handler):
        raise RuntimeError("Configured error reporter handler is not callable")
    handler(exc, context)
