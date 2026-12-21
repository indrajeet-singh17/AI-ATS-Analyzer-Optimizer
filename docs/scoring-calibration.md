# Scoring calibration fixtures

The synthetic Phase 15 fixture set checks scoring rubric version 1.2.0 against
different career stages, occupations and evidence patterns. It contains no real
applicant records. The expected category counts and final scores are derived from
the documented weights and each constructed resume and job description.

| Scenario | Expected resume quality | Expected job match |
| --- | ---: | ---: |
| Student | 66 | 78 |
| Fresh graduate | 90 | 73 |
| Software engineer | 100 | 73 |
| Data analyst | 83 | 93 |
| Marketing professional | 83 | 88 |
| Accountant | 83 | 93 |
| Healthcare professional | 83 | 100 |
| Experienced manager | 93 | 94 |
| Career changer | 83 | 18 |
| Multilingual applicant | 100 | 85 |
| Minimal employment evidence | 51 | 78 |
| No numerical achievements | 83 | 100 |

The scores represent these constructed documents and job descriptions. They do
not characterize occupations or typical applicants. For example, the career
changer is given an intentionally mismatched job description. The student has
an assessable education record with no employment history. The healthcare and
no-numerical-achievement cases demonstrate a complete job match without requiring
numeric achievements.

## Independent expectations

The [fixture source](../backend/tests/fixtures/scoringCalibration.js) specifies
the expected numerator and denominator for every quality and match category, as
well as both final integer scores. The golden suites assert the configured
category order, weights, applicable weight, raw counts and result, independently
reconciling the weighted mean. The student has 100 applicable quality weight
because missing documented action statements now earn zero in achievement
specificity. The fixture's score follows from rounding
20 × 2/3 + 20 × 2/2 + 20 × 0/2 + 15 × 1/2 + 15 × 2/2 + 10 × 2/2 = 66.

Additional cases check partial coverage when specialized tenure is unassessed,
zero versus unavailable scores, alias repetition, repeated action statements,
literal skill boundaries and source evidence offsets. Generated repetitions
up to 80 exercise numerical invariance without assuming that the underlying
number of evidence references must stay constant.

## Calibration limitations

The fixtures are regression anchors for an initial rule-based heuristic. They
are small, deliberately interpretable and can share structures. In particular,
the multilingual case exercises preserved multilingual text alongside supported
English resume headings and skills. The suite does not establish calibration
against hiring decisions, fairness across languages or occupations, recall on
unfamiliar terminology, predictive validity, or sensitivity to actual resume
layouts. Representative independently assessed documents and domain review would
be required to establish those properties. Changes to scoring weights should be
reviewed against the methodology and versioned before updating expected values.
