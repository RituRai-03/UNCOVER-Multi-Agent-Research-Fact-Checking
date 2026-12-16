/**
 * UNCOVER - Backend API Client
 * Secure communication with Firebase Cloud Functions & Render Backend (/api/research & /api/health)
 * Features resilient multi-candidate endpoint resolution for local emulator, VS Code Live Server, and production.
 */

import { APP_CONFIG } from './config.js';

let cachedWorkingBaseUrl = null;

/**
 * Get prioritized candidate base URLs for connecting to Cloud Functions / Render Backend
 */
function getCandidateBaseUrls() {
  if (cachedWorkingBaseUrl) {
    return [cachedWorkingBaseUrl];
  }

  const renderBase = (APP_CONFIG.renderBackendUrl || "https://uncover-backend-d8tn.onrender.com/api").replace(/\/$/, "");
  const candidates = [];

  // 1. In production (Vercel, custom domain)
  // Use relative '/api' first (proxied by vercel.json rewrite to Render), then direct Render URL as fallback
  if (!APP_CONFIG.isLocal) {
    candidates.push("/api");
    if (!candidates.includes(renderBase)) candidates.push(renderBase);
    return candidates;
  }

  // 2. In local development (Live Server on 5500, localhost:3000, etc.)
  // Priority:
  // (a) Local Firebase Functions Emulator (127.0.0.1 IPv4 & localhost)
  const localV4 = "http://127.0.0.1:5001/uncover-multi-agent/us-central1/api";
  const localHost = "http://localhost:5001/uncover-multi-agent/us-central1/api";
  candidates.push(localV4);
  candidates.push(localHost);

  // (b) Local Standalone Express Server (5055 & 5001)
  const localStandalone = "http://127.0.0.1:5055/api";
  const localExpress5001 = "http://127.0.0.1:5001/api";
  candidates.push(localStandalone);
  candidates.push(localExpress5001);

  // (c) Deployed Render Backend (enables local VS Code Live Server on 5500 to work immediately!)
  if (!candidates.includes(renderBase)) candidates.push(renderBase);

  // (d) Relative '/api' (for local environments with an active proxy, e.g. firebase serve)
  if (!candidates.includes("/api")) candidates.push("/api");

  return candidates;
}

/**
 * Call the secure backend research endpoint with resilient fallback
 * @param {string} step - "research" | "factchecker" | "conflict" | "report" | "all"
 * @param {string} query - Cleaned research question
 * @param {string} depth - "standard" | "deep"
 * @param {Object} inputData - Structured inputs passed from preceding agents
 * @returns {Promise<Object>} Output payload from the backend agent
 */
export async function callResearchApi(step, query, depth = "standard", inputData = {}) {
  const candidateBases = getCandidateBaseUrls();
  let lastNetworkError = null;

  for (const baseUrl of candidateBases) {
    const endpoint = `${baseUrl.replace(/\/$/, '')}/research`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          step,
          query,
          depth,
          inputData
        })
      });

      // If the candidate returns 405 (Method Not Allowed) or 404 (Not Found) without an UNCOVER error code,
      // it is a static file server (e.g. VS Code Live Server) that does not implement the API.
      // Skip it gracefully and continue to the next candidate!
      if (response.status === 405 || response.status === 404) {
        const checkResult = await response.json().catch(() => ({}));
        if (!checkResult.code || response.status === 405) {
          console.warn(`[API Client] Candidate ${endpoint} returned HTTP ${response.status}. Skipping to next candidate.`);
          continue;
        }
      }

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const err = new Error(result.message || `Backend API error (${response.status})`);
        err.code = result.code || "BACKEND_ERROR";
        err.status = response.status;
        err.missing = result.missing;
        err.endpoint = endpoint;
        throw err;
      }

      // If we got a successful response (200 OK), remember this working base URL!
      cachedWorkingBaseUrl = baseUrl;
      return result.data;

    } catch (error) {
      if (error.code && error.code !== "BACKEND_ERROR") {
        // This is a valid application-level response from the actual UNCOVER backend
        // (e.g. 503 MISSING_API_SECRETS, 400 INVALID_QUERY, 429 RATE_LIMITED, 500 PIPELINE_ERROR)
        throw error;
      }

      // If cached URL failed, clear the cache
      if (cachedWorkingBaseUrl === baseUrl) {
        cachedWorkingBaseUrl = null;
      }

      // Network-level connection failure or skipped non-API host
      lastNetworkError = error;
    }
  }

  // If ALL candidates failed with network errors
  const testedEndpoints = candidateBases.map(b => `${b}/research`).join(", ");
  const networkErr = new Error(
    `Failed to connect to UNCOVER backend. Tested endpoints: [${testedEndpoints}].`
  );
  networkErr.code = "BACKEND_UNREACHABLE";
  networkErr.cause = lastNetworkError;
  throw networkErr;
}

/**
 * Check backend health and API configuration status
 */
export async function checkBackendHealth() {
  const candidateBases = getCandidateBaseUrls();

  for (const baseUrl of candidateBases) {
    const endpoint = `${baseUrl.replace(/\/$/, '')}/health`;
    try {
      const response = await fetch(endpoint, { method: "GET" });
      if (response.ok) {
        cachedWorkingBaseUrl = baseUrl;
        const data = await response.json();
        return { online: true, endpoint, ...data };
      }
    } catch (e) {
      // Try next candidate
    }
  }

  return { online: false, error: "No candidate endpoint responded to health check." };
}
