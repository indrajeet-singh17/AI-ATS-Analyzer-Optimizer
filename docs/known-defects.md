# Baseline defects at d413de5

Tests marked **KNOWN DEFECT** deliberately assert observed bugs. A green test reproduces
the problem. Replace these expectations with the intended behavior when the fix lands.
There are no skipped defect tests.

| Test file | Current observation | Future regression target |
| --- | --- | --- |
| backend/tests/unit/aiService.test.js | Missing key produces a length-based score and identical data for nursing and accounting | No invented score or job match |
| backend/tests/unit/aiService.test.js | Exhausted model chain returns made-up achievements | Provider failure cannot invent achievements |
| backend/tests/unit/jsonValidator.test.js | Both {} and [] receive 75 and default section scores | Reject incomplete responses |
| backend/tests/unit/parser.test.js | Accents, punctuation, currency and non-Latin text disappear | Preserve meaningful Unicode |
| backend/tests/integration/uploadValidation.test.js | Oversize returns 500 | Respond with a controlled 413 |
| frontend/src/test/ResultsPage.test.jsx | Missing skills score displays 70% | Show unavailable data explicitly |

## Additional limitations

- The minimal generated PDF initially failed with a bad cross-reference entry. The current
  fixture source uses extra comment lines before the table to exercise successful extraction.
  Compact PDFs may still fail. The suite does not test OCR or complex layouts.
- Extension or MIME alone can pass the upload filter. Legacy DOC is accepted without a dedicated parser.
- CORS allows unlisted origins. Request throttling and Helmet are absent.
- The model chain can outlast the browser timeout. Provider availability, retries and live
  responses are outside these isolated tests.
- Model-generated scores lack a deterministic rubric. Rewrites lack source verification.
- Browser tests cover page behavior in jsdom. They do not test deployed routing, Axios
  transport, visual layout or a live browser-to-server session.
- Parser errors and filenames may expose sensitive details. Use synthetic fixtures only.
