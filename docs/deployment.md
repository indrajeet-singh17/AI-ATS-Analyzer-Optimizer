# Deployment

The backend host has not been established in this repository. Select a host capable of running the persistent Node 22.x server and isolated document extraction child processes. The frontend includes Vercel configuration. Obtain release approval before connecting either host to an automatic deployment pipeline.

## Backend

1. Use Node 22.13 or newer in the 22.x series. Install with `npm ci --omit=dev` in backend and start with `npm start`.
2. Supply environment settings through the host's secret configuration. Use the root `.env.example` as a reference. Set `NODE_ENV=production`, `PORT` to the assigned port and `FRONTEND_URL` to the actual HTTPS frontend origin. Additional exact HTTPS origins are optional. Only configure proxy hops after verifying the complete proxy path.
3. Set `OPENROUTER_API_KEY` on the backend when coaching is enabled. Review provider retention and routing policies documented in [data processing](data-processing.md). For local-only operation set `AI_COACHING_ENABLED=false`. Leave the key unset in this mode.
4. Budget the host/proxy for 25 seconds of request reception and up to 60 seconds of processing with the defaults. The browser timeout is 90 seconds. Configure the host termination window to exceed the shutdown grace window (65 seconds by default). A proxy body limit must accommodate a 5 MiB file plus multipart overhead. Allow sufficient memory for concurrent document workers, request buffers and the operating system. See [operations](operations.md).
5. Route HTTPS traffic to the service and use `/health` and `/ready` for liveness and readiness. Confirm both startup and an intentional drain in staging.

## Frontend

For Vercel use the frontend directory as the project root, supported Node 22.x, `npm ci`, `npm run build` and the dist output. Set `VITE_API_URL` to the exact HTTPS API origin with no path or credentials. Hosted builds reject a missing or invalid origin. Other hosting providers must set the same variable and reproduce the SPA routes and security headers from `frontend/vercel.json`. Restrict the Content Security Policy's HTTPS connect sources to the verified API origin once hosting is established. Every VITE variable is public by design, and this project permits only the API URL.

## Staging smoke

- Check HTTPS, GET /health and GET /ready directly on the backend. Expect 200 and no sensitive metadata.
- Load /, /upload, /results and /privacy directly and refresh each; check static assets and confirm unknown API paths are not rewritten to the dashboard.
- Verify an OPTIONS preflight on /api/resume/analyze from the actual frontend origin returns its exact Access-Control-Allow-Origin. An unrelated origin must fail.
- Upload synthetic PDF and DOCX resumes in local mode. Verify the independent scores, evidence and absence of external coaching. Check oversize rejection and an invalid document.
- Verify AI-assisted availability separately only after authorization to send synthetic content to the configured provider. Automated tests use a mocked provider. Confirm frontend requests reach the intended HTTPS service and that the privacy disclosure matches the deployed configuration.
- Recheck dependency and secret scan results and the release checklist before switching production traffic.
