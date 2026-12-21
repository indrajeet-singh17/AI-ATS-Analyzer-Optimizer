# AI Resume Analyzer & ATS Optimizer (v2.0 - OpenRouter Edition)

A high-performance, stateless web application that analyzes PDF/DOCX resumes against target job descriptions using OpenRouter's multi-model AI fallback engine.

## 🚀 Key Features

- ⚡ **Single-session analysis**: No user accounts or application resume database. Local-only analysis is the browser default, with optional external AI coaching.
- 🎯 **ATS Scoring & Section Breakdown**: Circular score gauge and animated horizontal progress bars across 6 key metrics (Skills, Projects, Experience, Education, Keywords, Formatting).
- 🔑 **Keyword Analysis**: Visual breakdown of matched, missing, and recommended keywords.
- 💡 **Actionable Suggestions**: Specific feedback categorized by **What**, **Why**, and **How**.
- ✏️ **AI Bullet Rewrites**: Side-by-side original vs. improved bullet cards with copy-to-clipboard functionality.
- 🛡️ **Resilient AI Engine**: Bounded, configurable fallback across free OpenRouter models via the official OpenAI SDK.

## 🛠️ Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Lucide Icons, Axios, React Router DOM
- **Backend**: Node.js, Express, Multer (Memory Storage), `pdfjs-dist`, `mammoth`, OpenAI SDK

## 📦 Structure

```
ResumeOptimierAi/
├── frontend/     # Vite + React frontend app
└── backend/      # Express backend service
```

## Resume upload policy

Use Node 22.13 or newer within the Node 22.x series for PDF.js and archive validation. Upload one
text-based PDF or DOCX of at most 5 MiB. Convert legacy DOC in a word processor before
uploading. Renaming the extension does not convert the file.

The [document configuration](backend/src/config/document.config.js) limits multipart
requests to one file and two optional text fields, three parts, 64-character field names
and 20,000 bytes of field data. The existing 5,000-character job description limit
still applies. PDF checks cover the header, final trailer and cross-reference location.

DOCX inspection streams ZIP entries in memory, checks checksums and validates the
content type, root relationship and main document XML. Initial limits are 512 entries,
12 MiB per expanded entry, 32 MiB total expanded data, 250:1 expansion per entry and
128 nested XML elements in inspected parts. No archive members are saved to disk.
These conservative limits may reject unusually complex resumes. See the
[API contract](docs/current-api-contract.md) for error codes.

## Document extraction

After upload verification, the backend starts one short-lived Node child process per
document. Deployment must permit child processes and include PDF.js's bundled fonts,
character maps and optional platform dependencies. The parser has a 15-second deadline
including startup and a 128 MiB V8 old-generation limit. Native allocations and buffers
are outside this heap limit. Allow for simultaneous parsers when sizing the server.

PDF.js reads up to 30 pages. Mammoth extracts DOCX text without external file access.
Both formats have a 60,000 UTF-16 code unit limit before and after normalization and a
3,000 nonempty line limit. Excess documents are rejected without sending truncated text
to AI. See backend/src/config/document.config.js for thresholds. The 50-character
minimum is retained. NFC normalization preserves Unicode and collapses excess whitespace.
The internal paragraphs array contains nonempty text lines, with blank lines retained
in the full normalized text for paragraph and page separation.

## Structured resume extraction

The backend builds an internal resume profile with section boundaries, explicit contact
details, supported skill aliases, experience and education records, projects,
qualifications and achievement evidence. Evidence references use UTF-16 offsets in
the normalized text. The profile is validated before the existing AI analysis.
Unknown facts remain unavailable. Month-level experience duration counts distinct
calendar months and requires an explicit reference month for current employment.

## Analysis responses

The versioned API returns independent Resume Quality and Job Match scores and
calculation breakdowns. AI coaching is optional to the verified scoring result.
If a provider fails and at least one local score is available, the API returns a
partial analysis with clear warnings. API clients may request local-only analysis
by setting `analysisMode=local` in the multipart form. The browser sends the
selected mode explicitly; legacy requests that omit it remain AI-assisted. See the
[version 2 contract](docs/api-contract-v2.md).

## Privacy and data handling

Local-only analysis runs on the application server and skips OpenRouter.
With external coaching enabled, filtered resume text, selected source excerpts
and filtered job description text may be sent to OpenRouter and model providers.
Contact filtering is best effort. The application keeps active results in browser
memory, clears them on a new upload, and emits only allowlisted operational logs.
Provider handling and retention are subject to their own policies and settings.
See [data processing](docs/data-processing.md) for details and limitations.

## Backend configuration

Use the repository root [.env.example](.env.example) as a guide. The backend validates
configuration before listening. For production set NODE_ENV=production, FRONTEND_URL
to the exact HTTPS frontend origin, and OPENROUTER_API_KEY to a non-placeholder backend secret when coaching is enabled.
Set AI_COACHING_ENABLED=false for an explicitly local-only deployment.
Startup validates presence and format, without contacting OpenRouter. Use only a trusted
HTTPS endpoint for OPENROUTER_BASE_URL. Development and test can start without a key.

## Release checks

Use Node 22.x (at least 22.13) with both committed lockfiles. Run `npm ci`,
`npm run lint` and `npm test` in each application, then `npm run build` and
`npm run test:e2e` in frontend. Install Chromium first with
`npx playwright install chromium`. The automated suites use synthetic documents
and mocked AI. The CI workflow runs the same checks, dependency audits and a
tracked-secret scan without deploying the application.

See [deployment](docs/deployment.md), [release checklist](docs/production-checklist.md),
[operations](docs/operations.md) and [rollback](docs/rollback.md) before releasing.

### Provider reliability

The default model order uses catalog-listed free JSON-capable text models:
[Muse Ember](https://openrouter.ai/meta/muse-ember-1.1%3Afree),
[Gemma 4 26B](https://openrouter.ai/google/gemma-4-26b-a4b-it%3Afree) and
[Gemma 4 31B](https://openrouter.ai/google/gemma-4-31b-it%3Afree).
OPENROUTER_MODELS accepts an ordered subset of these unique IDs. Model availability
and account eligibility can change. Automated tests use mocked inference only.

| Setting | Default | Scope |
| --- | --- | --- |
| ANALYSIS_DEADLINE_MS | 60000 | Verification through analysis, after multipart reception |
| AI_TOTAL_TIMEOUT_MS | 40000 | All AI calls, validation and retry delays combined |
| AI_MODEL_TIMEOUT_MS | 15000 | Each model, including its retries |
| AI_MAX_RETRIES_PER_MODEL | 1 | Additional attempts on transient failures |
| AI_RETRY_DELAY_MS | 250 | Initial delay when no Retry-After is supplied |

The AI budget cannot exceed the overall budget, and the model budget cannot
exceed the AI budget. SDK retries are disabled. Authentication, payment,
authorization and oversized-context errors stop AI attempts. Missing models and
invalid responses advance to the next model. Transient errors and rate limits
may retry within budget. Retry-After is honored across model changes when it
fits the remaining budget. The browser allows 90 seconds including transport.
Closing the connection cancels local parsing or AI work, though remote processing
may continue. Upload reception and synchronous CPU work cannot be preempted by
the post-upload timer.

ADDITIONAL_ORIGINS accepts comma-separated exact origins, without paths or wildcards.
Development also allows localhost ports 5173 and 3000 over HTTP. Production sends HSTS.
Requests without an Origin header are allowed and still subject to limits.

| Setting | Default | Scope |
| --- | --- | --- |
| API_MAX_REQUESTS / API_WINDOW_MS | 100 / 60000 | Per client IP, including health checks |
| ANALYSIS_MAX_REQUESTS / ANALYSIS_WINDOW_MS | 10 / 60000 | Per client IP for analysis attempts, including invalid forms |
| ANALYSIS_MAX_CONCURRENT | 4 | Per process, covering upload through controller completion |
| TRUST_PROXY_HOPS | 0 | Direct connections ignore forwarded client addresses |

These starting limits require tuning against deployment traffic. Counters live in memory.
Approved CORS preflights terminate before quotas. Configure a positive proxy hop count
only when every path has that fixed number of trusted proxies and direct access is blocked.
Otherwise forwarded addresses may be spoofed or many users may share a single quota.

## Regression tests

From the repository root, use Node.js 22.13+ and npm (verified locally with Node 22.21.0 and npm 10.9.4).
For a clean checkout, install both sets of locked dependencies including development packages.

```sh
npm --prefix backend ci
npm --prefix frontend ci
```

Run the suites and check the production bundle with:

```sh
npm --prefix backend test
npm --prefix frontend test
npm --prefix backend run test:coverage
npm --prefix frontend run test:coverage
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e
npm --prefix frontend run build
```

No running application, API key or external AI service is needed. Supertest uses a temporary
local listener. Backend test processes replace the environment and OpenRouter client before
loading the app. Frontend Vitest tests run in jsdom with a mocked upload service and share
synthetic fixtures. Playwright builds an isolated production-mode frontend bundle, starts a
loopback server with the real API and mock provider, and runs desktop and mobile Chromium flows.
If using an installed Chromium browser, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`
to its executable instead of downloading Playwright's browser. Keep the repository's
sample_resume.docx in place for parser fixtures.

See the [regression matrix](docs/test-matrix.md), [synthetic scoring calibration](docs/scoring-calibration.md),
[API contract](docs/current-api-contract.md) and [known limitations](docs/known-defects.md).
