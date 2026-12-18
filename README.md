# AI Resume Analyzer & ATS Optimizer (v2.0 - OpenRouter Edition)

A high-performance, stateless web application that analyzes PDF/DOCX resumes against target job descriptions using OpenRouter's multi-model AI fallback engine.

## 🚀 Key Features

- ⚡ **Zero Auth & Stateless**: Single-session tool (`Upload` → `Analyze` → `Results`). No database, no user accounts, zero data persistence.
- 🎯 **ATS Scoring & Section Breakdown**: Circular score gauge and animated horizontal progress bars across 6 key metrics (Skills, Projects, Experience, Education, Keywords, Formatting).
- 🔑 **Keyword Analysis**: Visual breakdown of matched, missing, and recommended keywords.
- 💡 **Actionable Suggestions**: Specific feedback categorized by **What**, **Why**, and **How**.
- ✏️ **AI Bullet Rewrites**: Side-by-side original vs. improved bullet cards with copy-to-clipboard functionality.
- 🛡️ **Resilient AI Engine**: Configurable sequential fallback across free & premium LLMs via OpenRouter and the official OpenAI SDK.

## 🛠️ Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, Lucide Icons, Axios, React Router DOM
- **Backend**: Node.js, Express, Multer (Memory Storage), `pdf-parse`, `mammoth`, OpenAI SDK

## 📦 Structure

```
ResumeOptimierAi/
├── frontend/     # Vite + React frontend app
└── backend/      # Express backend service
```

## Phase 1 regression tests

From the repository root, use Node.js 22 and npm (verified locally with Node 22.21.0 and npm 10.9.4).
For a clean checkout, install both sets of locked dependencies including development packages.

```sh
npm --prefix backend ci
npm --prefix frontend ci
```

Run the suites and check the production bundle with:

```sh
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run build
```

No running application, API key or external AI service is needed. Supertest uses a temporary
local listener. Backend test processes replace the environment and OpenRouter client before
loading the app. Frontend tests run in jsdom with a mocked upload service and share the
backend's synthetic response fixture. Keep the repository's sample_resume.docx in place.

Tests labeled **KNOWN DEFECT** pass when they reproduce the baseline bug. Update each
expectation when fixing the corresponding behavior. See the [API contract](docs/current-api-contract.md)
and [known defects](docs/known-defects.md).
