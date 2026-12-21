# Deterministic scoring methodology

Scoring version 1.2.0 applies heuristic weights to the normalized resume
profile and evidence-backed job comparison. These weights need calibration against
representative resumes. Scores measure observable evidence rather than employer
screening probabilities.

The [synthetic calibration suite](scoring-calibration.md) reconciles exact category
counts and weighted scores across twelve intentionally constructed career and
evidence scenarios, without modifying the rubric. The examples establish
regression expectations. External validation remains outstanding.

## Calculation

Each category retains its raw numerator, denominator, configured weight, supporting
resume spans and linked requirement IDs. A denominator of zero produces an unavailable
category. For eligible categories, the score is 100 × numerator / denominator.
The overall score is the weighted mean of eligible category scores, rounded to the
nearest integer at the end. Unavailable categories are excluded and applicable weight
is recorded. Identical evidence and configuration give identical scores.

## Resume Quality Score

For a recognizable resume all six quality category weights apply. Missing
documented background, action statements, skills or section headings contribute
zero credit for the corresponding check. A document with no recognizable resume
evidence still has an unavailable quality score. Individual experience, project
and education section scores remain unavailable when their records are absent.
Education continues to substitute for work and projects when applicable.
This prevents missing evidence from removing weight and increasing quality.
The two skills-presentation checks have a fixed denominator. Deleting listed
skills cannot improve quality simply by reducing the number of unsupported
claims; distinct skill coverage remains part of job matching. A project header
with an explicit technology stack and documented action statements is treated
as project-associated skill evidence.

| Category | Weight | Measurement |
| --- | ---: | --- |
| Section completeness | 20 | Three checks for a contact method, documented background, and summary, objective or identified role/qualification |
| Background evidence | 20 | Supported experience and project field checks, or education checks when neither is assessable |
| Achievement specificity | 20 | One point per distinct extracted action statement plus one for an explicitly stated metric, out of twice the number of statements |
| Skills presentation | 15 | Two equally weighted checks: an explicit skills section and documented practical skill evidence in work or projects |
| Structural readability | 15 | Recognized nonempty sections divided by recognized section headings |
| Parsing compatibility | 10 | Absence of format-specific extraction warnings and replacement character warnings |

Experience field checks use one documented role, employer, date range and action
statement. Project checks use an identified title and contribution. Education checks
use a documented qualification and institution. Dates and academic grades are optional
for the education check. A background category can draw on education for entry-level
candidates. Missing project or work records leave their corresponding section scores
unavailable. Unknown vocabulary and action phrases can reduce assessment coverage.
An unclassifiable document with insufficient substantive evidence receives no quality
score. Extraction compatibility measures text extraction only; font sizes, margins
and visual order are outside this method.

## Job Match Score

| Category | Weight | Measurement |
| --- | ---: | --- |
| Required skill coverage | 35 | Matched unique assessed required skills / assessed required skills |
| Experience and responsibilities | 25 | Matched assessed experience and responsibility requirements / assessed requirements |
| Preferred skill coverage | 10 | Matched unique assessed preferred skills / assessed preferred skills |
| Qualification alignment | 10 | Matched assessed education, certification and qualification requirements / assessed requirements |
| Domain and role terminology | 10 | Matched assessed domain terms and skills with unspecified priority / assessed terms |
| Contextual evidence | 10 | Matched unique skills with action-context evidence / matched unique skills |

A clear alternative of known skills in an explicit requirement list (for example,
Python or JavaScript) is one requirement satisfied by either skill. Other ambiguous
requirements remain unassessed. A job description must yield at least one assessable requirement. No job description
or insufficient evidence produces an unavailable Job Match Score. Ambiguous and
unassessable requirements are excluded and counted separately. A partial match
indicates that some identified requirements were unassessed. A high result based on
few assessed requirements should be interpreted alongside coverage. Unknown tenure,
credentials and responsibility alignment remain unavailable rather than presumed
missing. The terminology and contextual metrics reflect mentions, not confirmed
proficiency or employment performance.

Required and preferred aliases are canonicalized by the matching service. Repeated
mentions and identical accomplishment statements do not add scoring credit.
Contextual support is a single presence check per matched skill. Repetition warnings
have no arbitrary numerical penalty.

## Current API compatibility

The version 2 response exposes both scores and breakdowns. The existing `atsScore`
field carries Resume Quality Score, with the six legacy section indicators calculated
from corresponding evidence. `sectionScores.keywords` is the unweighted coverage
of assessable distinct job skills, or null without assessable job skills.
`sectionScores.formatting` is text extraction compatibility. The legacy section
indicators differ from the weighted quality categories and should not be averaged.

Null means unavailable and zero is an observed zero. The current response retains
`meta.scoringVersion` and `meta.scoreBasis` so consumers can interpret the legacy
score. The [version 2 contract](api-contract-v2.md) describes the response.

AI provides source-based coaching. The strict model response schema excludes score
fields. Server-calculated scores are attached after coaching validation. The
endpoint returns partial results on provider failure when a local score is available,
and retains controlled errors when neither local score can be calculated.
