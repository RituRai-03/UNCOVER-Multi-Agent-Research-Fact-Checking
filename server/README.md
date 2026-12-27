# UNCOVER Backend Server (`server/`)

Modular Node.js + Express + MongoDB Atlas (Mongoose) backend for the UNCOVER Multi-Agent Research & Fact-Checking MERN platform.

## Directory Structure

```text
server/
├── src/
│   ├── agents/
│   │   ├── ResearchAgent.js          # Tavily web search + Gemini claim extraction
│   │   ├── FactCheckerAgent.js       # 4-tier evidence verification & quote extraction
│   │   ├── ConflictAnalystAgent.js   # Cross-source contradiction & bias detection
│   │   └── ReportGeneratorAgent.js   # Structured dossier synthesis + fallback
│   ├── config/
│   │   ├── database.js               # Mongoose connection manager & health reporter
│   │   └── env.js                    # Centralized dotenv config & secret helpers
│   ├── controllers/
│   │   ├── authController.js         # Register, login, and /me profile
│   │   ├── healthController.js       # GET /api/v1/health (healthy vs degraded DB)
│   │   ├── historyController.js      # User-owned research history CRUD
│   │   ├── reportController.js       # User-owned research report retrieval
│   │   └── researchController.js     # Protected 4-agent execution + DB persistence
│   ├── middleware/
│   │   ├── authMiddleware.js         # Bearer JWT verification & req.user attachment
│   │   ├── corsConfig.js             # Strict environment-based CORS allowlist
│   │   ├── errorHandler.js           # Centralized 404, Mongoose, JWT & sanitized 500s
│   │   ├── rateLimiter.js            # express-rate-limit global, auth & research limiters
│   │   ├── requestLogger.js          # Structured JSON latency/status logging
│   │   └── validateRequest.js        # Reusable Zod body validation middleware
│   ├── models/
│   │   ├── User.js                   # Normalized unique email, passwordHash (select: false)
│   │   ├── ResearchHistory.js        # Query, status, depth, summary stats, userId index
│   │   └── ResearchReport.js         # Full claims, sources, conflicts, images, conclusion
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── healthRoutes.js
│   │   ├── reportRoutes.js
│   │   ├── researchRoutes.js
│   │   └── index.js
│   ├── services/
│   │   ├── gemini.js                 # Gemini JSON API client with exponential retry
│   │   ├── jwtService.js             # JWT signing & verification via JWT_SECRET
│   │   ├── passwordService.js        # Salted bcryptjs hashing & comparison
│   │   ├── persistenceService.js     # Saves completed/empty/failed dossiers per user
│   │   ├── pipeline.js               # Multi-agent step/all pipeline coordinator
│   │   └── tavily.js                 # Tavily web search + image normalization
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── apiResponse.js
│   ├── validators/
│   │   ├── authValidator.js          # Zod schemas for registration & login
│   │   └── researchValidator.js      # Zod schema for research requests
│   ├── app.js                        # Express application factory
│   └── server.js                     # MongoDB connect + HTTP server bootstrap
├── tests/
│   ├── ai.compatibility.test.js
│   ├── app.foundation.test.js
│   └── auth.database.test.js
├── .env.example
└── package.json
```

## API Endpoints (`/api/v1`)

### Public
- `GET /api/v1/health` — Reports `status: "healthy"` only when MongoDB Atlas is connected, otherwise `"degraded"`.
- `POST /api/v1/auth/register` — Registers a user (`name`, `email`, `password`), hashes password with `bcryptjs`, returns user + JWT.
- `POST /api/v1/auth/login` — Verifies credentials safely without revealing which field failed, returns user + JWT.

### Protected (`Authorization: Bearer <token>`)
- `GET /api/v1/auth/me` — Returns current authenticated user profile (never `passwordHash`).
- `POST /api/v1/research` — Runs validated 4-agent pipeline (`step`: `research|factchecker|conflict|report|all`) and persists completed/empty/failed runs for the authenticated user.
- `GET /api/v1/research/history` — Lists authenticated user's investigations (`?status=&q=&page=&limit=`).
- `GET /api/v1/research/history/:id` — Retrieves one user-owned history record.
- `DELETE /api/v1/research/history/:id` — Deletes one user-owned history record and its linked report.
- `GET /api/v1/reports` — Lists authenticated user's generated reports.
- `GET /api/v1/reports/:id` — Retrieves one user-owned report by `reportId` or `historyId`.

## Environment Variables (`server/.env`)

Copy `server/.env.example` to `server/.env` (never commit `server/.env`):
- `NODE_ENV` (`development` | `production` | `test`)
- `PORT` (default `5000`)
- `CLIENT_URL`, `ALLOWED_ORIGINS`
- `MONGODB_URI=` (MongoDB Atlas SRV URI targeting `uncover` database)
- `JWT_SECRET=` (strong random secret, minimum 16 chars)
- `JWT_EXPIRES_IN=` (e.g. `7d`)
- `TAVILY_API_KEY=` (server-side only)
- `GEMINI_API_KEY=` (server-side only)
- `GEMINI_MODEL` (default `gemini-3.1-flash-lite`)

## Running & Testing Locally

```powershell
npm --prefix server install
npm --prefix server test
npm --prefix server start
```

> **Note:** Automated tests use mocked Mongoose queries and mocked fetch responses so they never mutate your production MongoDB Atlas cluster or consume AI API credits.
