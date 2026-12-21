# Operations

## Probes and termination

GET /health reports process liveness. GET /ready reports local analysis readiness and returns 503 during draining. Both responses use no-store and require the ordinary API rate-limit budget. Configure probe frequency accordingly. Optional provider availability does not affect readiness. External coaching may return a partial result while local scoring continues.

The service checks local extraction files at startup and validates the Node runtime and environment. SIGTERM and SIGINT stop accepting new HTTP connections, mark the service unready and drain active requests. At the configured grace deadline, remaining connections are closed and cancellation is propagated to active analysis. A forced exit is reported with a nonzero exit status. Host shutdown limits must allow the configured grace period.

## Resource budgets

The defaults are a 25-second HTTP request reception timeout, 60-second overall analysis deadline, 15-second extraction deadline, 40-second AI budget and 15-second per-attempt cap. A file is limited to 5 MiB, at most 30 PDF pages and 60,000 extracted UTF-16 code units. DOCX ZIP expansion and XML limits are enforced. Each extraction worker has a 128 MiB old-generation heap cap. Size instances for native allocations and four concurrent analyses by default. Limits and rate counters are per process, so a multi-instance release needs independently designed shared protection or verified per-instance limits.

## Diagnostics

Use structured event counts and request IDs to investigate failures. Log safe configuration field names, processing duration, format, model identifier and classified errors. Never submit raw documents, prompts, provider payloads or credentials to logs or monitoring systems. Verify host and proxy logging configuration to avoid logging bodies or sensitive request headers.

Investigate sustained 503s with readiness, capacity, shutdown and configuration events. Investigate partial results with classified provider outcomes and model availability. A provider outage should leave deterministic scores available when present. Use the [rollback procedure](rollback.md) for a regression and reassess the [release checklist](production-checklist.md).
