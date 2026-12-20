# Production regression test matrix

## How the suites exercise the application

The backend suite uses Node's test runner, real parsing and request handlers,
Supertest and a substituted OpenRouter boundary. The frontend unit and
integration suite uses Vitest and jsdom. The browser suite builds a separate
production-mode bundle and starts a test-only server on loopback port 4187,
serving the real Express API with synthetic provider behavior. The test server
forces a relative API URL and the browser tests block remote resources. None of
these suites requires a real OpenRouter credential or sends real provider requests.

| Requirement | Regression coverage |
| --- | --- |
| Unicode and document structure | documentParsing, pdfParser, docxParser, unicodeNormalization, docxInspector |
| Upload limits and invalid files | secureUpload, uploadValidation, security/uploadLimits, documentValidation, fileSignature, browser upload and errorRecovery |
| Resume extraction with evidence | resumeExtraction, resumeProfileSchema, resumeExtractionPipeline, evidence, achievementExtraction, sectionDetection |
| Actual JD and evidence-based matching | jobDescription, jobMatchingPipeline, keywordMatching, skillExtraction, tokenization, jobMatchGolden |
| Deterministic scores and weights | scoring, qualityGolden, jobMatchGolden, scoringInvariants, scoringPipeline, analysisResponse, providerFailure |
| Repetition and keyword stuffing | keywordIntegrity, duplicateResistance and scoring |
| AI factuality, invalid output and verified copy | factualCoaching, rewriteValidation, recommendationValidation, jsonValidator, aiService, noFabricatedResults, VerifiedRewrite, browser results |
| Provider routing, timeouts, retries and cancellation | openrouterClient, providerReliability, providerDeadline, providerFailure, environmentSchema, apiTimeout, AnalysisLifecycle, browser errorRecovery |
| Honest partial and local results | partialAnalysis, localAnalysis, noFabricatedResults, phase9Results, UnavailableAnalysis, browser partialAnalysis and localMode |
| Privacy, no provider calls locally, safe operational logs | backend privacy suites, security/privacy, localAnalysis, PrivacyFlow, browser localMode |
| CORS, quotas and security headers | integration/cors, security/cors, integration/rateLimit, security/rateLimit, securityHeaders |
| Request validation and safe errors | requestSchema, errorHandling, environmentSchema, apiErrors, noFabricatedResults, AnalysisLifecycle, browser errorRecovery |
| Responsive results and keyboard interactions | ResultsPage, phase9Results, UploadPage, UploadValidation, PrivacyFlow, browser upload and results |
| End-to-end recovery and reset | All five Playwright spec files on desktop and mobile Chromium |

The twelve synthetic scenario families and exact scoring expectations are
documented in [scoring calibration](scoring-calibration.md). The browser fixture
uses an in-memory DOCX with synthetic text and a source-backed mock. Tests are
serial at the browser level so provider call-count checks remain isolated.

## Release test commands

Run dependency installation with the checked-in lockfiles before testing.

```sh
npm --prefix backend test
npm --prefix frontend test
npm --prefix backend run test:coverage
npm --prefix frontend run test:coverage
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e
npm --prefix frontend run build
```

Playwright may instead use an installed Chromium browser via the
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` environment variable. Coverage output and
browser artifacts are ignored by Git. Playwright's test build is separate from
the frontend's normal `dist` output.

All critical regression cases and the production bundle must pass. Coverage
reports support review of under-tested branches rather than substituting for
the quality of assertions. Browser checks cover the configured viewports and
native keyboard/assistive semantics but are not a complete accessibility audit.
Provider behavior in these tests is synthetic. Live provider availability,
deployed routing, operational limits, dependency audits and production
environment checks require separate verification.

## Measured Phase 15 baseline

The regular and instrumented suites both passed with 184 backend and 48 frontend
tests. The six browser flows passed on both desktop and mobile Chromium, for
12 browser tests. The production frontend build succeeded.

| Instrumented scope | Line coverage | Branch coverage | Function coverage |
| --- | ---: | ---: | ---: |
| Backend loaded source modules | 99.75% | 95.27% | 99.23% |
| Frontend Vitest source | 97.50% | 90.23% | 91.76% |

Backend branch coverage includes 93.10% for resume quality scoring, 100% for
job match scoring, 95.45% for JSON validation and 96.00% for model fallback.
The Node report covers source modules loaded in instrumented test processes.
Document extraction workers use a restricted process environment, so their
execution is tested through parser and upload assertions rather than counted
in that report. The frontend coverage report excludes its entry bootstrap;
Playwright separately exercises the built entry point and actual request flow.
