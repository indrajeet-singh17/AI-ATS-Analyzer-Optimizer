# API contract after Phase 12

This describes observed behavior, including [known defects](known-defects.md).
The application exposes two routes without authentication.
The server assigns an X-Request-Id to each request. Origins must match the configured
allowlist. Unlisted origins receive 403 without CORS approval. Requests without Origin
remain supported. Approved preflights advertise GET and POST with Accept and Content-Type.
Credentials are disabled. See the [configuration guide](../README.md#backend-configuration).

## GET /health

HTTP 200 JSON includes `status` ("ok"), `service` ("AI Resume Analyzer API") and
`timestamp` (ISO date-time). This does not check provider availability.

## POST /api/resume/analyze

Send multipart/form-data. The browser uses the configured VITE_API_URL or a relative URL
and waits up to 90 seconds. Analysis responses specify Cache-Control: no-store.

| Field | Behavior |
| --- | --- |
| resume | One nonempty PDF or DOCX up to 5 MiB. Extension and detected content must agree. Specific MIME types must match. Generic application/octet-stream is allowed after verification. |
| jobDescription | Optional single string. Trimmed before checking the 5,000 UTF-16 code unit limit. Defaults to an empty string. |
| analysisMode | Optional `ai_assisted` (legacy default) or `local`. Local mode skips the external provider. The browser defaults to local and explicitly sends the selected mode. |

Unknown text fields, repeated descriptions and non-multipart requests are rejected.

Only verified PDFs and DOCX packages reach PDF.js and Mammoth respectively.
Fewer than 50 cleaned characters results in 422. Legacy DOC requires conversion.

The backend constructs a validated internal resume profile from the normalized
document before AI analysis. Evidence offsets refer to the normalized UTF-16 text.
The profile is kept in request memory. AI-assisted mode sends filtered resume
and job description text with eligible source references. Recognizable contact
details are omitted on a best-effort basis. The public response has no new profile
or contact fields. See [data processing](data-processing.md).

### Success

HTTP 200 returns `{ success: true, data, meta }`. The [complete synthetic data example](../backend/tests/fixtures/validAnalysis.json)
is shared by the API and frontend tests. The normalized provider result has the following shape.

| Fields | Type |
| --- | --- |
| atsScore | Calculated Resume Quality Score, integer from 0 to 100 or null |
| detectedRole, resumeSummary, experienceAnalysis, educationAnalysis, finalRecommendation | Strings or null when coaching is unavailable |
| resumeQualityScore, jobMatchScore | Independent calculated integer scores or null |
| qualityBreakdown, jobMatchBreakdown, sectionBreakdowns | Calculated category breakdowns without raw supporting text |
| keywordEvidence, deterministicFeedback | Structured skill matching and verified scoring observations |
| strengths, weaknesses, matchedKeywords, missingKeywords, recommendedKeywords, skillsDetected, suggestedSkills, grammarSuggestions, formattingSuggestions, atsIssues | Arrays of strings |
| sectionScores | Calculated integer scores or null for skills, projects, experience, education, keywords, formatting |
| sectionWiseFeedback | Strings for summary, experience, education, skills, projects. |
| improvedBulletPoints | Array of source-verified rewrites with sourceId, original, improved, verificationStatus and separate metricSuggestions |

Metadata contains `modelUsed` (string or null), `processingTimeMs` (number) and `extractedLength`
(normalized UTF-16 length). Extraction adds `format` (pdf or docx), `pageCount` (PDF
page count or null for DOCX) and `extractionWarnings` (an array of safe codes).
Possible warnings are PAGES_WITHOUT_TEXT, DOCX_EXTRACTION_WARNING and
REPLACEMENT_CHARACTERS. Raw text and paragraph arrays stay out of metadata.

Calculated scores are independent of AI output. Null indicates unavailable evidence.
The legacy overall score is resume quality. See [scoring methodology](scoring-methodology.md).
Metadata includes schemaVersion, scoringVersion, scoreBasis, analysisMode, aiStatus,
jobDescriptionProvided and structured warnings. See [version 2 contract](api-contract-v2.md).
When a job description is supplied, the backend independently extracts requirements
and compares them against the resume. The existing matched and missing keyword arrays
contain unique assessable skill terms from that comparison. A missing term means
no supported mention was detected. Recommendations in the keyword array are omitted
for job-specific analysis. Coaching fields use validated source selections and
conditional advice. Unsupported factual rewrites are omitted.

`meta.jobMatching` reports `status` and `skillStatus` (absent, insufficient or available),
counts of matched, missing and unassessed requirements, and a boolean repetitionWarning.
The internal job and resume evidence stays in request memory. A missing job description
keeps the existing general AI keyword guidance, with status absent.

Matched and missing keywords must be arrays of nonblank strings. Empty arrays are valid.
Invalid responses advance to the next configured model. If none succeeds and a local
score is available, the API returns HTTP 200 with mode partial and a provider warning.
If neither score is available, the prior provider error status is preserved. Local mode
requires at least one available score.

UploadPage merges meta into the data object and saves it only to React state.
ResultsPage reads that active state and redirects to /upload when it is absent.
Starting a new upload clears the active result.

### Errors

The application error envelope is `{ success: false, error: { code, message, requestId } }`.
UploadPage reads error.message. Current examples follow.

| HTTP | Code | Condition |
| --- | --- | --- |
| 400 | INVALID_REQUEST | Missing file, malformed form or invalid fields |
| 400 | EMPTY_FILE | Zero-byte file |
| 403 | ORIGIN_DENIED | Unlisted origin |
| 413 | FILE_TOO_LARGE | File exceeds 5 MiB |
| 415 | UNSUPPORTED_FILE_TYPE | Unsupported extension, including DOC |
| 415 | FILE_TYPE_MISMATCH | Conflicting document metadata or signature |
| 422 | INVALID_DOCUMENT | Unrecognized content, invalid structure or damaged archive |
| 422 | DOCUMENT_LIMIT_EXCEEDED | Archive or extraction limit exceeded |
| 422 | PARSE_FAILED | Parser failure |
| 422 | INSUFFICIENT_TEXT | Too little readable text, including blank documents |
| 422 | INSUFFICIENT_ANALYSIS | Requested local-only analysis has no assessable score |
| 422 | SCANNED_DOCUMENT_UNSUPPORTED | Every PDF page appears image-only |
| 504 | PARSE_TIMEOUT | Extraction process exceeded its deadline |
| 429 | RATE_LIMIT_EXCEEDED | General or analysis quota exceeded. Check Retry-After in seconds. |
| 500 | INTERNAL_SERVER_ERROR | Default when no more specific status or code exists |
| 502 | AI_RESPONSE_INVALID | Last model returned invalid or empty analysis and local results unavailable |
| 503 | AI_SERVICE_UNAVAILABLE | Missing usable key or final provider failure and local results unavailable |
| 503 | ANALYSIS_BUSY | All analysis slots occupied |
| 504 | ANALYSIS_TIMEOUT | Provider or post-upload processing deadline exceeded and local results unavailable |
