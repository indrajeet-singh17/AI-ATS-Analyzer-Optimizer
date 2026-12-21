# Rollback

Keep the previous approved backend artifact, frontend artifact, lockfiles and matching runtime configuration. Record the source commit and the release-specific environment variable names without recording credential values.

For a release regression, stop the rollout or route traffic back to the previous approved release through the chosen host's verified rollback mechanism. Restore both compatible artifacts as required and preserve the current source branch and Git checkpoints. Check HTTPS, readiness, CORS, SPA routes and a synthetic local analysis. Verify operational logs and privacy settings. Reopen the release only after the regression is corrected and all gates pass.

## Repository rehearsal

Rehearse with an isolated archive of the Phase 15 checkpoint (`6432cd8bfad55e15b6b3b65de618bf01b59c6e45`). Use `git archive` to extract it into a temporary directory, install both lockfiles with `npm ci`, build the frontend, and run synthetic local API smoke tests with the existing test harness. Keep the active checkout intact. A repository rehearsal validates source and dependency recovery. Actual traffic rollback remains a staging task after the real hosting services are identified.

Phase 16 rehearsal result: both archived lockfile installations succeeded, the archived frontend built, and its backend health and local-only analysis integration tests passed (two tests, zero provider calls in the analysis test).
