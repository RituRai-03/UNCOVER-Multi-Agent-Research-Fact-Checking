<div align="center">

# UNCOVER

### Research Deeper. Verify Better.

**Multi-Agent AI Research & Fact-Checking Platform**

[![Live App](https://img.shields.io/badge/Live_App-Vercel-06080F?style=for-the-badge&logo=vercel&logoColor=6C9BFF)](https://uncover-multi-agent-research-fact-c.vercel.app/)
[![Backend API](https://img.shields.io/badge/API-Render-06080F?style=for-the-badge&logo=render&logoColor=9D8CFF)](https://uncover-mern-backend.onrender.com/api/v1/health)
[![React](https://img.shields.io/badge/React_18-0C1222?style=for-the-badge&logo=react&logoColor=6C9BFF)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-0C1222?style=for-the-badge&logo=nodedotjs&logoColor=D7FF3C)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-0C1222?style=for-the-badge&logo=mongodb&logoColor=5CE0A0)](https://www.mongodb.com/atlas)

[Launch Live Application](https://uncover-multi-agent-research-fact-c.vercel.app/) · [View Repository](https://github.com/RituRai-03/UNCOVER-Multi-Agent-Research-Fact-Checking) · [API Reference](#api-documentation) · [Local Setup](#installation--local-setup)

</div>

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Features](#features)
- [Four-Agent Architecture](#four-agent-architecture)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation & Local Setup](#installation--local-setup)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [License](#license)

---

## Problem Statement

Online research is fragmented across articles, reports, and primary documents that frequently present incomplete context or conflicting statistics. Single-pass search engines and standard AI summaries often mask uncertainty, making manual fact-checking slow and error-prone.

**UNCOVER** solves this by orchestrating four specialized AI agents in a structured verification pipeline. Instead of generating an unverified summary, UNCOVER retrieves live web evidence, isolates testable factual claims, evaluates supporting and contradicting snippets, surfaces methodological conflicts, and compiles an auditable research dossier.

---

## Features

- **AI-Powered Research:** Decomposes complex inquiries into targeted search branches and retrieves live web sources via the Tavily Search API (`standard` and `deep` modes).
- **Multi-Agent Orchestration:** Executes four sequential agents (`ResearchAgent` → `FactCheckerAgent` → `ConflictAnalystAgent` → `ReportGeneratorAgent`) with real-time stage status, cancellation support, and partial-output recovery.
- **Evidence-Based Fact-Checking:** Classifies atomic claims into `VERIFIED`, `PARTIALLY_VERIFIED`, `DISPUTED`, or `UNVERIFIED` using verbatim source quotes and rationales.
- **Conflicting Information Analysis:** Compares opposing perspectives side-by-side (`Source A` vs. `Source B`) and documents empirical consensus or divergence without fabricating agreement.
- **Structured Report Generation:** Delivers interactive dossiers with Recharts visualizations, filterable claim cards, clickable source citations, Markdown export, and print-ready PDF styling.
- **User Authentication:** Implements JWT Bearer sessions with `bcryptjs` password hashing, email normalization, and `tokenVersion`-based session invalidation.
- **Password Recovery via Email:** Supports `/forgot-password` and `/reset-password` flows using SHA-256 hashed 15-minute single-use tokens delivered via Resend.
- **Saved Research History & Persistence:** Archives investigations and reports in MongoDB Atlas with keyword search, status filtering, ownership enforcement, and deletion controls.

---

## Four-Agent Architecture

The orchestration layer in `server/src/services/pipeline.js` coordinates four independent modules under `server/src/agents/`:

```mermaid
flowchart LR
    Q([User Query]) --> R[1. ResearchAgent]
    R -->|Sources & Claims| F[2. FactCheckerAgent]
    F -->|Verdicts & Quotes| C[3. ConflictAnalystAgent]
    C -->|Conflicts & Consensus| G[4. ReportGeneratorAgent]
    G --> OUT([Final Research Report])
```

### 1. `ResearchAgent` (`server/src/agents/ResearchAgent.js`)
Generates targeted search queries with Google Gemini, retrieves live web results and topic imagery through Tavily (`server/src/services/tavily.js`), normalizes publisher domains, and extracts atomic factual claims anchored to source IDs.

### 2. `FactCheckerAgent` (`server/src/agents/FactCheckerAgent.js`)
Evaluates each extracted claim strictly against retrieved source snippets using Gemini structured reasoning (`server/src/services/gemini.js`), assigning one of four verification statuses alongside supporting/contradicting source references.

### 3. `ConflictAnalystAgent` (`server/src/agents/ConflictAnalystAgent.js`)
Analyzes verified and disputed claims across sources to detect methodological disagreements, measurement discrepancies, and opposing conclusions, outputting structured `Source A` vs. `Source B` comparisons.

### 4. `ReportGeneratorAgent` (`server/src/agents/ReportGeneratorAgent.js`)
Synthesizes the executive summary, key findings, categorized claims, conflict matrix, limitations, and citations into the final dossier schema persisted to MongoDB Atlas.

---

## System Architecture

```mermaid
flowchart TB
    Browser[Browser / React Client<br/>Vercel Hosting] -->|HTTPS + /api/* Rewrite| API[Express REST API<br/>Render Hosting]
    API --> Auth[JWT Auth & Rate Limiting]
    API --> Pipeline[Research Pipeline Orchestrator]
    Pipeline --> Agents[Four AI Agents<br/>Research · Fact-Check · Conflict · Report]
    Agents --> Gemini[Google Gemini API]
    Agents --> Tavily[Tavily Search API]
    Auth -->|Password Reset Emails| Resend[Resend Email Service]
    API --> Atlas[(MongoDB Atlas<br/>User · ResearchHistory · ResearchReport)]
```

- **Frontend Hosting (Vercel):** Serves the production Vite SPA from `client/dist/` and proxies `/api/:path*` requests to Render via `client/vercel.json`.
- **Backend Hosting (Render):** Runs the Express server (`server/src/server.js`) with Helmet security headers, strict CORS allowlists, Zod input validation, and IP rate limiting.
- **Database (MongoDB Atlas):** Stores `User`, `ResearchHistory`, and `ResearchReport` collections with `userId` ownership isolation.
- **External APIs:** Uses Google Gemini for structured reasoning, Tavily for live web grounding, and Resend for transactional password-reset emails.

---

## Technology Stack

| Category | Stack | Role in UNCOVER |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite 6, JavaScript, CSS | Component UI, route-level `React.lazy()` code splitting, and custom cosmic design tokens |
| **Routing & UI** | React Router 6, Framer Motion, GSAP (`ScrollTrigger`), Recharts, Lucide React | SPA routing, panel transitions, scroll-driven landing choreography, report charts, and icons |
| **Backend** | Node.js (18+), Express 4, Zod, Helmet, CORS, `express-rate-limit` | Modular REST API (`/api/v1`), schema validation, security headers, and rate limiting |
| **Database & Auth** | MongoDB, Mongoose 9, `jsonwebtoken`, `bcryptjs` | Persistent schemas, salted password hashing, and `tokenVersion`-verified JWT sessions |
| **AI & Research** | Google Gemini API, Tavily Search API | Multi-agent reasoning, JSON recovery, and real-time web evidence retrieval |
| **Deployment & Services** | Vercel, Render, MongoDB Atlas, Resend | Frontend hosting, backend hosting, managed database, and password recovery email delivery |

---

## Project Structure

```text
UNCOVER-Multi-Agent-Research-Fact-Checking/
├── client/                          # Active React + Vite frontend
│   ├── src/
│   │   ├── assets/                  # Cosmic visual assets & SVG emblems
│   │   ├── components/              # common/, workspace/, and report/ UI components
│   │   ├── context/                 # AuthContext & ResearchContext
│   │   ├── layouts/                 # MainLayout
│   │   ├── pages/                   # Landing, Login, Register, Forgot/Reset Password, Workspace, History, Report, Profile, NotFound
│   │   ├── services/                # api.js, authService.js, researchService.js
│   │   ├── styles/                  # tokens.css, global.css, landing.css, print.css
│   │   ├── tests/                   # Vitest + React Testing Library suite
│   │   └── utils/                   # demoDatasets.js & reportMapper.js
│   ├── vercel.json                  # SPA fallback & /api/:path* rewrite
│   └── vite.config.js               # Dev proxy, Vitest config & chunk splitting
├── server/                          # Active Express + MongoDB backend
│   ├── src/
│   │   ├── agents/                  # ResearchAgent, FactCheckerAgent, ConflictAnalystAgent, ReportGeneratorAgent
│   │   ├── config/                  # env.js & database.js
│   │   ├── controllers/             # auth, health, research, history, report controllers
│   │   ├── middleware/              # authMiddleware, corsConfig, rateLimiter, requestLogger, validateRequest, errorHandler
│   │   ├── models/                  # User, ResearchHistory, ResearchReport
│   │   ├── routes/                  # index.js, authRoutes, healthRoutes, researchRoutes, reportRoutes
│   │   ├── services/                # pipeline.js, gemini.js, tavily.js, emailService.js, jwtService.js, passwordService.js, persistenceService.js
│   │   ├── utils/                   # ApiError.js & apiResponse.js
│   │   ├── validators/              # authValidator.js & researchValidator.js
│   │   ├── app.js                   # Express app factory
│   │   └── server.js                # Server entry point
│   ├── tests/                       # app.foundation, ai.compatibility, auth.database, passwordReset tests
│   └── .env.example                 # Placeholder environment template
├── public/                          # Legacy static frontend (preserved, not used by MERN deployment)
├── functions/                       # Legacy Firebase Functions backend (preserved, not used by MERN deployment)
└── package.json                     # Root test & runner scripts
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** `>= 18`
- **MongoDB Atlas** cluster (or local MongoDB instance)
- API keys for **Google Gemini**, **Tavily**, and **Resend**

### 1. Clone & Install

```bash
git clone https://github.com/RituRai-03/UNCOVER-Multi-Agent-Research-Fact-Checking.git
cd UNCOVER-Multi-Agent-Research-Fact-Checking

npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables

Copy the example templates and add your own local credentials (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**Backend (`server/.env`):**
- `NODE_ENV`, `PORT`
- `CLIENT_URL`, `ALLOWED_ORIGINS`
- `MONGODB_URI`
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `TAVILY_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`

**Frontend (`client/.env`):**
- `VITE_API_BASE_URL` (defaults to `/api/v1`, proxied to `http://127.0.0.1:5000` in Vite dev mode)

### 3. Run Development Servers

```bash
# Terminal 1 — Express + MongoDB backend (port 5000)
npm --prefix server run dev

# Terminal 2 — React + Vite frontend (port 5173)
npm --prefix client run dev
```

### 4. Run Tests & Production Build

```bash
# Backend + legacy + baseline smoke tests
npm test

# MERN backend tests only
npm --prefix server test

# React + Vitest frontend tests
npm --prefix client test

# Frontend production build (outputs to client/dist/)
npm --prefix client run build
```

---

## API Documentation

Base path: `/api/v1` (protected endpoints require `Authorization: Bearer <token>`).

### Health & Authentication

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Reports service status (`healthy` / `degraded`), MongoDB state, and AI key readiness |
| `POST` | `/api/v1/auth/register` | Public | Registers a new account and returns `{ user, token }` |
| `POST` | `/api/v1/auth/login` | Public | Authenticates credentials and returns `{ user, token }` |
| `POST` | `/api/v1/auth/forgot-password` | Public | Sends a 15-minute SHA-256 reset link via Resend (returns generic `200`) |
| `POST` | `/api/v1/auth/reset-password` | Public | Validates token & password strength, updates hash, and invalidates prior JWTs |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Returns the authenticated user profile |

### Research, History & Reports

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/research` | Bearer JWT | Executes a pipeline stage (`research`, `factchecker`, `conflict`, `report`, or `all`) and persists outcomes |
| `GET` | `/api/v1/research/history` | Bearer JWT | Lists owned investigations with `status`, `q`, `page`, and `limit` filters |
| `GET` | `/api/v1/research/history/:id` | Bearer JWT | Retrieves a single owned history record |
| `DELETE` | `/api/v1/research/history/:id` | Bearer JWT | Deletes an owned history record and its linked report |
| `GET` | `/api/v1/reports` | Bearer JWT | Lists owned saved research reports |
| `GET` | `/api/v1/reports/:id` | Bearer JWT | Retrieves an owned research report by report ID or history ID |

---

## Deployment

UNCOVER's active MERN stack is deployed across three services:

- **Frontend (Vercel):** [https://uncover-multi-agent-research-fact-c.vercel.app/](https://uncover-multi-agent-research-fact-c.vercel.app/)  
  Root Directory: `client` · Build Command: `npm run build` · Output Directory: `dist` · API Proxy & SPA Routing: `client/vercel.json`
- **Backend (Render):** [https://uncover-mern-backend.onrender.com/](https://uncover-mern-backend.onrender.com/)  
  Health Check: [https://uncover-mern-backend.onrender.com/api/v1/health](https://uncover-mern-backend.onrender.com/api/v1/health)
- **Database (MongoDB Atlas):** Managed `uncover` database cluster storing users, research history, and generated reports.

Configure all secrets (`MONGODB_URI`, `JWT_SECRET`, `TAVILY_API_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CLIENT_URL`, `ALLOWED_ORIGINS`) in the Render environment dashboard before deploying.

---

## License

Released under the [MIT License](https://opensource.org/licenses/MIT).
