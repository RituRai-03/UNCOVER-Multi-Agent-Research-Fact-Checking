# UNCOVER Backend Server (`server/`)

Modular Node.js + Express backend for the UNCOVER Multi-Agent Research & Fact-Checking MERN platform.

## Directory Structure

```text
server/
├── src/
│   ├── agents/
│   │   ├── ResearchAgent.js         # Tavily web search + Gemini claim extraction
│   │   ├── FactCheckerAgent.js      # 4-tier evidence verification & quote extraction
│   │   ├── ConflictAnalystAgent.js  # Cross-source contradiction & bias detection
│   │   └── ReportGeneratorAgent.js  # Structured dossier synthesis + fallback
│   ├── config/
│   │   └── env.js                   # Centralized dotenv config & origin/secret helpers
│   ├── controllers/
│   │   ├── healthController.js      # GET /api/v1/health & /api/health
│   │   └── researchController.js    # POST /api/v1/research & /api/research
│   ├── middleware/
│   │   ├── corsConfig.js            # Strict environment-based CORS allowlist
│   │   ├── errorHandler.js          # Centralized 404 & sanitized production errors
│   │   ├── rateLimiter.js           # express-rate-limit global + research limiters
│   │   ├── requestLogger.js         # Structured JSON latency/status logging
│   │   └── validateRequest.js       # Reusable Zod body validation middleware
│   ├── routes/
│   │   ├── healthRoutes.js
│   │   ├── researchRoutes.js
│   │   └── index.js
│   ├── services/
│   │   ├── gemini.js                # Gemini JSON API client with exponential retry
│   │   ├── pipeline.js              # Multi-agent step/all pipeline coordinator
│   │   └── tavily.js                # Tavily web search + image normalization
│   ├── utils/
│   │   ├── ApiError.js
│   │   └── apiResponse.js
│   ├── validators/
│   │   └── researchValidator.js     # Zod schema for research requests
│   ├── app.js                       # Express application factory (testable without port bind)
│   └── server.js                    # HTTP server bootstrap + SIGINT/SIGTERM shutdown
├── tests/
│   ├── ai.compatibility.test.js
│   └── app.foundation.test.js
├── .env.example
└── package.json
```

## Request Flow

`Client Request` &rarr; `Helmet Security Headers` &rarr; `CORS Origin Allowlist` &rarr; `JSON Body Parser (2 MB limit)` &rarr; `Structured Request Logger` &rarr; `express-rate-limit` &rarr; `Zod Validation` &rarr; `Controller` &rarr; `Multi-Agent Pipeline (Tavily + Gemini)` &rarr; `Centralized Error Handler / JSON Response`

## Environment Variables (`server/.env`)

See `server/.env.example`. Never commit `.env` or real API keys:
- `NODE_ENV` (`development` | `production` | `test`)
- `PORT` (default `5000`)
- `CLIENT_URL`, `ALLOWED_ORIGINS`
- `TAVILY_API_KEY` (server-side only)
- `GEMINI_API_KEY` (server-side only)
- `GEMINI_MODEL` (default `gemini-3.1-flash-lite`)

## Running Locally

```powershell
npm --prefix server install
npm --prefix server test
npm --prefix server start
```
