# Production release checklist

## Repository gates

- Locked installations on Node 22.x, lint, backend tests, frontend tests, production build and desktop/mobile browser tests.
- A hosted frontend build with a synthetic HTTPS origin and a simulated separate API origin in browser tests.
- Environment validation, local readiness, graceful shutdown, upload and CORS regression tests.
- Audit both full dependency trees for critical findings and production trees for high or critical findings. Review lower-severity findings and periodically re-run audits against current advisory data.
- Phase 16 dependency review: the frontend audit reported zero vulnerabilities. The backend audit reported two moderate findings in the development-only nodemon/minimatch dependency chain, covered by [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). Nodemon's supported minimatch range remains affected. Use production-only installation and reassess a compatible update before the next development tooling review.
- Run `node scripts/check-secrets.js` after installing backend dependencies. The Git-based check detects common credential formats and private key filenames in tracked content and reachable commits. It checks configured local secret values if the ignored .env exists. It cannot prove that arbitrary encoded, binary or unknown credential formats are absent.

## Release-specific review

- [ ] GitHub CI has passed for the selected commit.
- [ ] Actual backend hosting platform, Node version, proxy topology, memory, receive and termination deadlines verified.
- [ ] Exact HTTPS frontend and API origins and production CSP verified.
- [ ] Host environment, secret handling, logging and provider data policies reviewed.
- [ ] Staging smoke checks in [deployment](deployment.md) passed with synthetic data.
- [ ] Real previous release artifact and rollback controls identified and staging rollback verified.
- [ ] Release authorized.

No repository workflow deploys the application. Complete live-host checks before declaring the release production-ready.
