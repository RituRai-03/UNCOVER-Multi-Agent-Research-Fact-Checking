# UNCOVER — MERN Stack Migration & Cosmic UI/UX Plan

**Migration Branch:** `feat/mern-migration`  
**Preserved Production Branch:** `main` (untouched during migration)  
**Legacy Baseline Directories:** `public/` & `functions/` (preserved untouched at root throughout Phase 1 and until verified cutover)

---

## 1. Preserved Core Contracts (Non-Negotiable Invariants)

Every phase of the MERN migration must preserve these exact contracts from the legacy implementation:

1. **Four-Agent Architecture & Sequential Handoff:**
   - `ResearchAgent`: Tavily live web search (`basic` / `advanced`, broadened-query fallback, `topicImages` extraction, graceful `EMPTY_RESULTS` handling) + Gemini claim extraction (`extractClaimsWithGemini`).
   - `FactCheckerAgent`: Strict 4-status enforcement (`VERIFIED`, `PARTIALLY_VERIFIED`, `DISPUTED`, `UNVERIFIED`), evidence quotes, supporting/contradicting source references (`verifyClaimsWithGemini`).
   - `ConflictAnalystAgent`: Discrepancy & methodology detection (`analyzeConflictsWithGemini`) returning structured `conflicts[]` + `consensusRating` (`HIGH_CONSENSUS`, `MODERATE_DISPUTES`, `DEEPLY_CONTESTED`), plus transient-error partial preservation.
   - `ReportGeneratorAgent`: Structured dossier assembly (`synthesizeReportWithGemini`) with `dossierTitle`, `executiveSummary`, `keyFindings`, `limitations`, `conclusion`, `compiledStats`, and deterministic fallback if AI synthesis fails transiently.
2. **Backend API Endpoints:**
   - `GET /api/health`
   - `POST /api/research` (`step`: `"research" | "factchecker" | "conflict" | "report" | "all"`, `depth`: `"standard" | "deep"`, `query`: `3..500 chars`)
3. **Zero Secret Exposure & Zero Fabricated Research:**
   - `GEMINI_API_KEY`, `TAVILY_API_KEY`, `MONGODB_URI`, and `JWT_SECRET` stay strictly server-side.
   - Demo Mode runs exclusively on verified explicit benchmark datasets (`DEMO_DATASETS`); Live Mode never substitutes fake results when APIs fail or return zero sources.

---

## 2. Target Architecture

- **`server/`**: Node.js + Express + Mongoose (MongoDB Atlas) + JWT (`jsonwebtoken`) + `bcryptjs` + `zod` + `helmet` + `express-rate-limit` + migrated `agents/` and `services/` (`tavily.js`, `gemini.js`, `pipeline.js`).
- **`client/`**: React 18 + Vite + React Router DOM + GSAP (`ScrollTrigger`) + Framer Motion + Recharts + Lucide icons, styled with a cosmic editorial palette (Deep Black `#06070B`, Midnight Navy `#0D1224`, Electric Lime `#D7FF3C`, Metallic Silver `#B8C2D6`, White `#F8FAFC`, paired with high-contrast light editorial report reading panels).
- **`tests/`**: Automated server, database, auth, pipeline, and client verification suites.

---

## 3. Phase Schedule

1. **Phase 1 (Completed):** Migration branch (`feat/mern-migration`), `.gitignore` secret protection, baseline documentation, root monorepo script prep, and baseline contract verification tests.
2. **Phase 2 (Completed):** Backend restructuring into `server/` (Express app, middleware, 4 agents, Tavily/Gemini/pipeline services).
3. **Phase 3 (Completed):** MongoDB Atlas + Mongoose models (`User`, `ResearchHistory`, `ResearchReport`), JWT + `bcryptjs` auth, protected `/api/v1/research` persistence, and user-owned history/report endpoints.
4. **Phase 4:** React + Vite `client/` scaffolding, cosmic design tokens, contexts, API service, and routing.
5. **Phase 5:** Cosmic Landing Page redesign (full-screen hero, astronaut/planets SVG, GSAP scroll storytelling, 4-agent showcase).
6. **Phase 6:** Intelligence Dashboard redesign (MongoDB stats, Recharts analytics, recent investigations, saved reports).
7. **Phase 7:** Research Workspace redesign (4 interconnected cosmic agent nodes, live stage progress, cancel/retry/partial recovery).
8. **Phase 8:** Full AI pipeline + MongoDB persistence integration.
9. **Phase 9:** Interactive Editorial Report Page redesign (18 requested elements, Recharts, Evidence Network SVG, PDF/Print/Copy/Share).
10. **Phase 10:** Research History & Authentication UI (`/login`, `/register`, `/history`).
11. **Phase 11:** Comprehensive security audit, performance tuning, and end-to-end test suite.
12. **Phase 12:** Vercel + Render + MongoDB Atlas deployment alignment and updated `README.md`.
