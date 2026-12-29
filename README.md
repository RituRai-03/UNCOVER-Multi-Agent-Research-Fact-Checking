# UNCOVER — Multi-Agent Research & Fact-Checking Platform

> **Go Beyond Information. Uncover the Truth.**

UNCOVER is a full-stack MERN (MongoDB, Express, React, Node.js) AI research and fact-checking platform that coordinates four specialized autonomous agents to investigate queries against live web evidence, verify factual claims, surface cross-source contradictions, and compile structured, citation-backed research dossiers.

**Repository:** [RituRai-03/UNCOVER-Multi-Agent-Research-Fact-Checking](https://github.com/RituRai-03/UNCOVER-Multi-Agent-Research-Fact-Checking)  
**Live Demo:** [UNCOVER Live Deployment](https://uncover-multi-agent-research-fact-checking-functions-41utxajfk.vercel.app/)

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Project Overview](#2-project-overview)
3. [Four-Agent Architecture](#3-four-agent-architecture)
4. [End-to-End Workflow](#4-end-to-end-workflow)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture & Implementation](#6-system-architecture--implementation)
7. [Features](#7-features)
8. [Project Structure](#8-project-structure)
9. [Installation & Local Setup](#9-installation--local-setup)
10. [API Documentation](#10-api-documentation)
11. [Testing & Build Verification](#11-testing--build-verification)
12. [Deployment](#12-deployment)
13. [License](#13-license)

---

## 1. Problem Statement

Online research frequently involves fragmented sources, unverified assertions, conflicting statistics, and single-pass AI summaries that obscure uncertainty. Traditional manual workflows require researchers, analysts, and students to independently:

- Search across multiple external sources and publications.
- Extract testable factual claims from unstructured articles.
- Cross-check each claim against supporting or refuting evidence.
- Identify methodological discrepancies and conflicting findings.
- Evaluate source provenance and organize conclusions into a traceable report.

UNCOVER addresses these challenges by separating **evidence retrieval**, **claim verification**, **conflict analysis**, and **report synthesis** into four distinct AI agents governed by a transparent orchestration pipeline.

---

## 2. Project Overview

UNCOVER is built for researchers, analysts, journalists, and technical teams who need inspectable, evidence-grounded answers rather than opaque summaries.

- **Evidence-First Verification:** Claims are evaluated strictly against retrieved web snippets and cited sources rather than ungrounded model recall.
- **Transparent Disagreement:** Conflicting estimates and methodological differences are surfaced side-by-side instead of being flattened into false consensus.
- **Persistent User Dossiers:** Authenticated users can archive, search, filter, revisit, export (Markdown / Print-PDF), and delete their investigations in MongoDB Atlas.
- **Offline Demo Mode:** Includes pre-compiled benchmark datasets (`client/src/utils/demoDatasets.js`) so the workspace and report explorer can be demonstrated without consuming live API quotas.

---

## 3. Four-Agent Architecture

The backend orchestrator (`server/src/services/pipeline.js`) coordinates four sequential agents (`server/src/agents/`), supporting both single-step execution (`research` → `factchecker` → `conflict` → `report`) and full end-to-end execution (`step: "all"`):

```mermaid
flowchart LR
    Q[User Research Query] --> A1[1. ResearchAgent<br/>Tavily Search + Claim Extraction]
    A1 -->|Sources & Atomic Claims| A2[2. FactCheckerAgent<br/>Gemini Evidence Evaluation]
    A2 -->|Verdicts & Verbatim Quotes| A3[3. ConflictAnalystAgent<br/>Disagreement & Consensus Matrix]
    A3 -->|Conflicts & Limitations| A4[4. ReportGeneratorAgent<br/>Structured Dossier Synthesis]
    A4 --> DB[(MongoDB Atlas<br/>History & Report)]
```

### Agent Responsibilities

1. **`ResearchAgent` (`server/src/agents/ResearchAgent.js`)**
   - Uses Google Gemini (`server/src/services/gemini.js`) to decompose the user query into targeted search branches and uses Tavily Search (`server/src/services/tavily.js`) to retrieve live web sources, publisher domains, snippets, and topic images.
   - Extracts atomic, testable claims anchored to normalized source IDs.
2. **`FactCheckerAgent` (`server/src/agents/FactCheckerAgent.js`)**
   - Evaluates each extracted claim strictly against the retrieved source corpus.
   - Categorizes claims into `VERIFIED`, `PARTIALLY_VERIFIED`, `DISPUTED`, or `UNVERIFIED` alongside rationales, confidence scores, and supporting/contradicting source references.
3. **`ConflictAnalystAgent` (`server/src/agents/ConflictAnalystAgent.js`)**
   - Compares fact-checked claims and retrieved evidence to detect empirical contradictions or methodological divergence (e.g., differing measurement definitions or study scopes).
   - Produces structured `Source A` vs. `Source B` comparisons, severity ratings, and an overall consensus assessment.
4. **`ReportGeneratorAgent` (`server/src/agents/ReportGeneratorAgent.js`)**
   - Compiles the executive summary, key findings, categorized claims, conflict matrix, limitations, and clickable citations into a standardized dossier schema.
   - Preserves partial evidence cleanly if downstream stages encounter transient external API errors.

---

## 4. End-to-End Workflow

```mermaid
sequenceDiagram
    actor User
    participant Client as React + Vite Client
    participant API as Express API (/api/v1)
    participant Pipeline as 4-Agent Orchestrator
    participant External as Tavily & Gemini APIs
    participant DB as MongoDB Atlas

    User->>Client: 1. Open UNCOVER & Register / Sign In
    Client->>API: POST /api/v1/auth/login
    API->>DB: Verify User & bcryptjs hash
    API-->>Client: Signed JWT Access Token

    User->>Client: 2. Submit Research Query in Workspace
    loop Stages: research -> factchecker -> conflict -> report
        Client->>API: POST /api/v1/research (Bearer JWT)
        API->>Pipeline: executeLivePipeline(step, query, depth, inputData)
        Pipeline->>External: Tavily Search / Gemini Reasoning
        External-->>Pipeline: Sources, Verdicts, Conflicts, Report
        Pipeline-->>API: Structured Stage Output
        API-->>Client: JSON Stage Result
    end

    API->>DB: Persist ResearchHistory & ResearchReport (userId-scoped)
    Client-->>User: 3. Interactive Report, Charts, Sources & Export
```

1. User opens UNCOVER and explores the scroll-driven landing experience (`/`).
2. User registers (`/register`) or signs in (`/login`), receiving a JWT Bearer token stored client-side (`AuthContext`).
3. User submits a query and depth (`standard` or `deep`) in the protected Workspace (`/workspace`).
4. `ResearchContext` sequentially dispatches `step` requests (`research`, `factchecker`, `conflict`, `report`) to `POST /api/v1/research` so each agent's real progress updates honestly in the UI.
5. On completion (or empty/failed terminal states), the backend persists `ResearchHistory` and `ResearchReport` records scoped to the authenticated user in MongoDB Atlas.
6. User inspects the generated dossier (`/report/:id`) with interactive claim filters, conflict comparisons, Recharts visualizations, source explorer, Markdown download, and print/PDF layout, or revisits saved investigations in `/history`.

---

## 5. Technology Stack

| Layer | Technologies & Libraries | Purpose in UNCOVER |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router 6 | Component UI, route-level `React.lazy()` code splitting, and SPA routing |
| **Motion & Charts** | GSAP + ScrollTrigger, Framer Motion, Recharts, Lucide React | Scrubbed scroll choreography on `/`, panel transitions, claim/source charts, and icons |
| **Backend** | Node.js (18+), Express 4, Zod | Modular REST API (`/api/v1`), request validation, and centralized error handling |
| **Database & Auth** | MongoDB Atlas, Mongoose 9, `jsonwebtoken`, `bcryptjs` | Persistent `User`, `ResearchHistory`, and `ResearchReport` models, salted password hashing, and JWT sessions |
| **Security** | Helmet, CORS allowlist, `express-rate-limit` | Security headers, origin enforcement, and IP rate limiting on API, research, and password reset routes |
| **AI & Search** | Google Gemini API, Tavily Search API | Structured multi-agent reasoning, JSON recovery, and real-time web source grounding |
| **Email & Hosting** | Resend REST API, Vercel, Render | Transactional password-reset emails, static SPA hosting (Vercel), and Node.js API hosting (Render) |

---

## 6. System Architecture & Implementation

```mermaid
flowchart TB
    Browser[User Browser] -->|Static SPA + /api/* Rewrite| Vercel[Vercel Frontend<br/>client/dist]
    Vercel -->|HTTPS Proxy /api/*| Render[Render Express API<br/>server/src/server.js]
    Render -->|Mongoose| Atlas[(MongoDB Atlas<br/>uncover)]
    Render -->|Web Grounding| Tavily[Tavily Search API]
    Render -->|Reasoning| Gemini[Google Gemini API]
    Render -->|Reset Emails| Resend[Resend API]
```

- **Frontend/Backend Communication:** `client/src/services/api.js` routes requests through `VITE_API_BASE_URL` (default `/api/v1`), proxied locally by Vite (`client/vite.config.js`) to `http://127.0.0.1:5000` and in production by `client/vercel.json` to Render.
- **Authentication & Session Invalidation:** `jwtService.js` signs tokens with a `tv` (`tokenVersion`) claim. `requireAuth` (`authMiddleware.js`) verifies the token signature, checks `tokenVersion` against the `User` document, and attaches `req.user`.
- **Password Recovery:** `POST /api/v1/auth/forgot-password` generates a 32-byte `crypto.randomBytes` token, stores only its SHA-256 hash with a 15-minute expiration, emails a reset link via `emailService.js` (Resend), and returns a generic `200` response regardless of email existence. `POST /api/v1/auth/reset-password` validates the token, hashes the new password with `bcryptjs`, clears the reset fields, and increments `tokenVersion` to invalidate prior JWT sessions.
- **Ownership & Error Handling:** `historyController.js` and `reportController.js` scope all queries and deletions by `{ _id, userId: req.user.id }` and validate MongoDB ObjectIds. `errorHandler.js` formats consistent JSON errors without leaking stack traces or secrets in production.

---

## 7. Features

- **Account Management:** Registration with email normalization and password-strength rules, login, profile/telemetry view (`/profile`), and logout cleanup.
- **Password Recovery:** Dedicated `/forgot-password` and `/reset-password?token=...` pages with Resend email delivery, 15-minute single-use tokens, and automatic session invalidation.
- **Live 4-Agent Research Workspace:** Query validation, `standard` vs. `deep` depth, real-time stage status, elapsed timer, abort/cancel support, and partial-output recovery.
- **Interactive Dossier & Visualizations:** Filterable claim verification cards, side-by-side conflict comparisons, Recharts distribution charts, source provenance cards, Markdown export, and print/PDF styling.
- **MongoDB Research History:** Keyword search, status filtering (`COMPLETED`, `PARTIAL`, `EMPTY_RESULTS`, `FAILED`), report reopening, and delete confirmation modal.
- **Scroll-Driven Landing Experience:** Six contrasting editorial scenes on `/` with GSAP ScrollTrigger choreography and `prefers-reduced-motion` support.

---

## 8. Project Structure

```text
UNCOVER-Multi-Agent-Research-Fact-Checking/
├── client/                         # Active MERN React + Vite frontend
│   ├── src/
│   │   ├── assets/                 # Cosmic images (assets/images/) & SVG emblems
│   │   ├── components/             # common/, workspace/, report/ UI modules
│   │   ├── context/                # AuthContext.jsx & ResearchContext.jsx
│   │   ├── layouts/                # MainLayout.jsx
│   │   ├── pages/                  # Lazy-loaded routes (Landing, Login, Register, Forgot/Reset Password, Workspace, History, Report, Profile, NotFound)
│   │   ├── services/               # api.js, authService.js, researchService.js
│   │   ├── styles/                 # tokens.css, global.css, landing.css, print.css
│   │   ├── tests/                  # Vitest + React Testing Library suite
│   │   └── utils/                  # demoDatasets.js & reportMapper.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json                 # Vercel SPA fallback & /api/:path* rewrite
│   └── vite.config.js              # Dev proxy, Vitest config & manualChunks splitting
├── server/                         # Active MERN Express + MongoDB backend
│   ├── src/
│   │   ├── agents/                 # ResearchAgent, FactCheckerAgent, ConflictAnalystAgent, ReportGeneratorAgent
│   │   ├── config/                 # env.js & database.js (MongoDB Atlas lifecycle)
│   │   ├── controllers/            # auth, health, research, history, report controllers
│   │   ├── middleware/             # authMiddleware, corsConfig, rateLimiter, requestLogger, validateRequest, errorHandler
│   │   ├── models/                 # User.js, ResearchHistory.js, ResearchReport.js
│   │   ├── routes/                 # index.js, authRoutes, healthRoutes, researchRoutes, reportRoutes
│   │   ├── services/               # pipeline.js, gemini.js, tavily.js, emailService.js, jwtService.js, passwordService.js, persistenceService.js
│   │   ├── utils/                  # ApiError.js & apiResponse.js
│   │   ├── validators/             # authValidator.js & researchValidator.js (Zod)
│   │   ├── app.js                  # Express app factory
│   │   └── server.js               # HTTP server + MongoDB bootstrap
│   ├── tests/                      # app.foundation, ai.compatibility, auth.database, passwordReset tests
│   ├── .env.example
│   └── package.json
├── public/                         # Legacy vanilla HTML/CSS/JS frontend (preserved)
├── functions/                      # Legacy Firebase Functions / Express backend (preserved)
├── test/ & tests/                  # Legacy & Phase 1 baseline smoke test suites
├── .gitignore
├── package.json                    # Root scripts for tests & legacy/MERN runners
└── README.md
```

---

## 9. Installation & Local Setup

### Prerequisites
- **Node.js** `>= 18` (Node 20+ recommended)
- **MongoDB Atlas** cluster (or local MongoDB URI)
- API keys for **Tavily**, **Google Gemini**, and **Resend** (for password reset emails)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/RituRai-03/UNCOVER-Multi-Agent-Research-Fact-Checking.git
cd UNCOVER-Multi-Agent-Research-Fact-Checking

npm --prefix server install
npm --prefix client install
```

### 2. Configure Local Environment Variables

Copy the example templates and populate your own local credentials (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**Server environment variables (`server/.env`, see [server/.env.example](file:///d:/UNCOVER-Multi-Agent-Research-Fact-Checking/server/.env.example)):**

| Variable | Purpose |
| :--- | :--- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | Backend server port (default `5000`) |
| `CLIENT_URL` | Canonical frontend URL used for CORS and password-reset links (e.g. `http://localhost:5173`) |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed frontend origins |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Random secret string (`>= 16` chars) for signing JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `TAVILY_API_KEY` | Tavily Search API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Gemini model identifier (default `gemini-3.1-flash-lite`) |
| `RESEND_API_KEY` | Resend API key for password reset emails |
| `RESEND_FROM_EMAIL` | Verified Resend sender address |

**Client environment variables (`client/.env`, see [client/.env.example](file:///d:/UNCOVER-Multi-Agent-Research-Fact-Checking/client/.env.example)):**
- `VITE_API_BASE_URL` — Defaults to `/api/v1` (proxied to `http://127.0.0.1:5000` in local development).

### 3. Run Locally

```bash
# Terminal 1 — Start Express + MongoDB Atlas backend (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Start React + Vite frontend (http://localhost:5173)
npm --prefix client run dev
```

---

## 10. API Documentation

All routes are mounted under `/api/v1` (with `/api` compatibility alias). Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description & Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns `{ success, status ("healthy" \| "degraded"), database, liveApisReady }` |
| `POST` | `/api/v1/auth/register` | Public | Body `{ name, email, password }` → `201` `{ user, token }` |
| `POST` | `/api/v1/auth/login` | Public | Body `{ email, password }` → `200` `{ user, token }` |
| `POST` | `/api/v1/auth/forgot-password` | Public | Body `{ email }` → `200` generic confirmation (rate-limited, 15m SHA-256 token via Resend) |
| `POST` | `/api/v1/auth/reset-password` | Public | Body `{ token, password }` → `200` confirmation, updates hash & invalidates prior JWTs |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Returns `{ user }` for the authenticated session |
| `POST` | `/api/v1/research` | Bearer JWT | Body `{ step, query, depth, inputData }` → `200` `{ step, persistence, data }` |
| `GET` | `/api/v1/research/history` | Bearer JWT | Query `status`, `q`, `page`, `limit` → `200` `{ items, pagination }` |
| `GET` | `/api/v1/research/history/:id` | Bearer JWT | Returns `{ item }` if owned by `req.user.id` |
| `DELETE` | `/api/v1/research/history/:id` | Bearer JWT | Deletes owned history item and linked report |
| `GET` | `/api/v1/reports` | Bearer JWT | Lists saved `{ reports, pagination }` for `req.user.id` |
| `GET` | `/api/v1/reports/:id` | Bearer JWT | Returns `{ report }` by report ID or history ID for `req.user.id` |

---

## 11. Testing & Build Verification

### Server, Legacy & Smoke Tests (Node built-in `assert` runner)

```bash
# Run all server tests + legacy backend/frontend tests + baseline smoke tests
npm test

# Run MERN server tests only (app.foundation, ai.compatibility, auth.database, passwordReset)
npm --prefix server test
```

### Client Tests & Production Build (Vitest + Vite)

```bash
# Run Vitest + React Testing Library suite (api, landing, routingAndAuth, passwordReset, workspaceAndHistory, report)
npm --prefix client test

# Build optimized production bundle (outputs to client/dist/)
npm --prefix client run build
```

> **Note:** Backend database/auth/password-reset tests use isolated Mongoose stubs and mocked email delivery, and AI compatibility tests mock external Tavily/Gemini HTTP calls so automated suites never mutate production Atlas data or send real emails.

---

## 12. Deployment

- **Frontend (Vercel):** Deployed from `client/` (`npm run build`, output `dist/`). [client/vercel.json](file:///d:/UNCOVER-Multi-Agent-Research-Fact-Checking/client/vercel.json) proxies `/api/:path*` to the Render backend and rewrites all non-API routes (`/((?!api/).*)`) to `/index.html` for React Router deep links such as `/login` and `/reset-password`.
- **Backend (Render):** Deployed from `server/` (`npm start` → `node src/server.js`). Configure `MONGODB_URI`, `JWT_SECRET`, `TAVILY_API_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CLIENT_URL`, and `ALLOWED_ORIGINS` directly in the Render environment dashboard.
- **Database (MongoDB Atlas):** Stores `users`, `researchhistories`, and `researchreports` collections in the `uncover` database.

**Live Demo:** [https://uncover-multi-agent-research-fact-checking-functions-41utxajfk.vercel.app/](https://uncover-multi-agent-research-fact-checking-functions-41utxajfk.vercel.app/)

---

## 13. License

Released under the [MIT License](https://opensource.org/licenses/MIT).
