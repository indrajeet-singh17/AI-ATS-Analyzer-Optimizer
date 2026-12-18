# Known defects after Phase 4

Tests marked **KNOWN DEFECT** deliberately assert observed bugs. A green test reproduces
the problem. Replace these expectations with the intended behavior when the fix lands.
There are no skipped defect tests.

| Test file | Current observation | Future regression target |
| --- | --- | --- |
| backend/tests/unit/parser.test.js | Accents, punctuation, currency and non-Latin text disappear | Preserve meaningful Unicode |

## Phase 2 regression coverage

The AI service and HTTP tests now require errors instead of synthetic results after
missing credentials or model exhaustion. Validator tests reject absent or invalid
scores and missing keyword lists. Dashboard tests distinguish unavailable data from
zero scores and empty findings. The upload flow tests cover retry after 502, 503 and 504.

## Additional limitations

- The minimal generated PDF initially failed with a bad cross-reference entry. The current
  fixture source uses extra comment lines before the table to exercise successful extraction.
  Compact PDFs may still fail. The suite does not test OCR or complex layouts.
- Upload checks are structural. They do not guarantee successful extraction. DOCX checks
  require UTF-8 main XML parts and standard paths. Unusual layouts or encodings may fail.
- The Phase 4 production npm audit reported proxy-addr (critical), @xmldom/xmldom,
  body-parser, openai and zod (high), and qs (moderate). Review separately before release.
- Quotas and concurrency counters are process-local. Restarts reset them and replicas do not share them.
- The model chain can outlast the browser timeout. Provider availability, retries and live
  responses are outside these isolated tests.
- Model-generated scores lack a deterministic rubric. Rewrites lack source verification.
- Browser tests cover page behavior in jsdom. They do not test deployed routing, Axios
  transport, visual layout or a live browser-to-server session.
- Parser logs can still contain errors and original filenames. Use synthetic fixtures only.
