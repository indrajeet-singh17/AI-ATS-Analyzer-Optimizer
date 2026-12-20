# Analysis API schema 2.0

POST /api/resume/analyze accepts the existing multipart resume and optional
jobDescription fields. The optional analysisMode field accepts ai_assisted (legacy default)
or local. Browser requests explicitly select a mode and default to local.
Unknown or repeated fields are rejected. Local mode makes no OpenRouter
request and requires at least one calculated score.

AI-assisted mode uses best-effort contact filtering before sending text and source
references externally. See [data processing](data-processing.md). Scoring continues
to use original local evidence and the response schema remains unchanged.

A valid HTTP 200 response has success true, data and meta, including:

- data.resumeQualityScore and data.jobMatchScore, each an integer from 0 to 100 or null.
- data.atsScore, the legacy alias of resumeQualityScore.
- data.qualityBreakdown and data.jobMatchBreakdown with score, applicableWeight,
  category weights, exact numerator and denominator, category scores, explanations
  and evidence and requirement counts. Job breakdowns include status and assessed
  and unassessed counts.
- data.sectionScores and data.sectionBreakdowns for the six legacy indicators.
- data.keywordEvidence, one row per identified job skill with term, priority,
  match status, evidence strength, source counts and resume section names.
- data.deterministicFeedback, explanations based on the calculated evidence.
- The legacy text, list and rewrite fields remain present for existing consumers.
  A verified rewrite includes sourceId, original, improved, verificationStatus
  ("verified") and metricSuggestions (separate questions, never included in the
  copyable rewrite).

Raw resume source text, original source offsets, internal contact details and
raw source excerpts are omitted from the breakdowns. Complete-mode coaching
selects existing source evidence and bounded recommendation categories. The backend
renders recommendations from fixed, conditional advice and the selected original
text. Unsupported source references and unsafe rewrites are omitted, with a safe
UNVERIFIED_COACHING_OMITTED warning when applicable.

## Processing status

| meta.analysisMode | meta.aiStatus | Meaning |
| --- | --- | --- |
| complete | available | Source-validated AI coaching and calculated analysis returned |
| partial | unavailable | Provider failed; at least one local score available |
| local | not_requested | Local analysis requested; no provider call made |

meta.schemaVersion is "2.0". meta.modelUsed is null for partial and local
results. meta.scoringVersion identifies the rubric. meta.jobDescriptionProvided
distinguishes absent job descriptions. meta.warnings contains code and safe
message fields. Provider warning codes are AI_SERVICE_UNAVAILABLE,
AI_RESPONSE_INVALID and ANALYSIS_TIMEOUT.

In partial and local results, AI-only text is null, and AI-only arrays and section
feedback are empty. The mode communicates that these areas were unassessed.
Recognized skills, calculated scores and deterministic keyword findings remain
available. Without a JD, jobMatchScore is null and local keyword arrays contain
no job findings. Zero is a legitimate calculated value.

The same error envelope and upload/parser/security errors remain supported.
Provider failures return HTTP 502, 503 or 504 when neither local score is available.
Local mode with no available score returns 422 INSUFFICIENT_ANALYSIS.

Phase 11 bounds AI calls, retries and validation to a shared 40-second budget
by default, with at most 15 seconds for any model and one additional transient
retry per model. The post-upload processing budget defaults to 60 seconds.
When that budget expires before local analysis is available, the API returns
HTTP 504 ANALYSIS_TIMEOUT. When local scores are available, AI deadline expiry
returns the same verified partial result with an ANALYSIS_TIMEOUT warning.
The browser transport allows 90 seconds. Client disconnects cancel local
processing and in-flight provider requests. The response schema is unchanged.
