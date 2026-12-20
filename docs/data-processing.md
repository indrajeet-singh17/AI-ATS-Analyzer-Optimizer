# Resume data processing

## User choice

The browser defaults to local-only analysis on every new upload. Local mode sends
the PDF/DOCX and optional job description to the application server. Document
verification, text extraction, structured profile, keyword matching and scores run
on that server. Local mode makes no OpenRouter inference requests.

Selecting external AI coaching permits the server to send filtered extracted
resume text, eligible source excerpts and filtered job description text to the
configured OpenRouter endpoint. OpenRouter routes requests to model providers.
If coaching fails the API may return the same verified local scores as a partial
result. The uploaded binary, original filename, internal profile and API key
are excluded from the prompt. The server authenticates the provider request using
its backend-only key.

The API continues to accept multipart `analysisMode=local` or
`analysisMode=ai_assisted`. Omission retains the legacy AI-assisted behavior.
New API clients should send the selected mode explicitly and disclose external
processing before requesting coaching. There is no stored consent record.

## Contact filtering

The application excludes recognizable contact sections, labeled name/address/
contact lines, email addresses, common phone patterns and web links from
provider-bound text. Explicitly extracted contact values and common unlabeled
name headers next to contact lines are also considered. Entire affected lines
and their source IDs are omitted from AI coaching, preserving the original
evidence and calculations on the server. The same contact filter is applied to
job description text before external transmission.

Filtering is best effort. Unrecognized names, addresses, alternate phone
formats, prose, confidential employers and other identifying content may remain.
Whole-line omission may reduce coaching coverage, particularly for mixed contact
and professional content. Users should remove sensitive information from documents
before enabling external AI.

## Application storage and logs

The application uses memory-backed uploads, a short-lived extraction worker and
request-scoped analysis. It has no resume database or file archive. Responses
specify no-store on the analysis route. The frontend keeps the active result in
React state without putting result payloads in browser history or web storage.
Starting a new upload clears that state. Reset cannot retrieve or erase data
already copied to the clipboard, saved elsewhere or sent to an external provider.
Memory is reclaimed according to normal process/browser lifecycles.

Application logging accepts fixed event names and allowlisted operational fields,
including server-generated request IDs, file format and size, duration, safe error
codes, provider categories, model ID and attempt count. Resume text, job description,
filename, buffers, prompts, responses and unfiltered upstream errors are excluded.
The installed OpenAI SDK's sensitive debug logging is disabled.

Deployment platforms, network infrastructure and inference providers may keep
their own records. Operators should review platform logging, retention and
OpenRouter account settings before production deployment. OpenRouter and model
provider handling varies according to their policies and routing configuration.
The application cannot guarantee third-party deletion or retention periods.
See [OpenRouter privacy policy](https://openrouter.ai/privacy) and
[OpenRouter data handling documentation](https://openrouter.ai/docs/faq).
