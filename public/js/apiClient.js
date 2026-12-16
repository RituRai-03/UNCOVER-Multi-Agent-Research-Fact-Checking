/**
 * UNCOVER - Backend API Client
 * Secure communication with Firebase Cloud Functions & Render Backend (/api/research & /api/health)
 * Supports timeouts, transient retries, AbortSignal cancellation, and candidate fallback.
 */

import { APP_CONFIG } from './config.js';

let cachedWorkingBaseUrl = null;

function getCandidateBaseUrls() {
  if (cachedWorkingBaseUrl) {
    return [cachedWorkingBaseUrl];
  }

  const renderBase = (APP_CONFIG.renderBackendUrl || "https://uncover-backend-d8tn.onrender.com/api").replace(/\/$/, "");
  const candidates = [];

  if (!APP_CONFIG.isLocal) {
    candidates.push("/api");
    if (!candidates.includes(renderBase)) candidates.push(renderBase);
    return candidates;
  }

  candidates.push("http://127.0.0.1:5001/uncover-multi-agent/us-central1/api");
  candidates.push("http://localhost:5001/uncover-multi-agent/us-central1/api");
  candidates.push("http://127.0.0.1:5055/api");
  candidates.push("http://127.0.0.1:5001/api");

  if (!candidates.includes(renderBase)) candidates.push(renderBase);
  if (!candidates.includes("/api")) candidates.push("/api");

  return candidates;
}

/**
 * Fetch helper with AbortSignal combining external cancellation + per-request timeout
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = 40000, externalSignal = null) {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      const abortErr = new Error("Investigation cancelled by user.");
      abortErr.code = "REQUEST_CANCELLED";
      abortErr.name = "AbortError";
      throw abortErr;
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (externalSignal && externalSignal.aborted) {
      const cancelErr = new Error("Investigation cancelled by user.");
      cancelErr.code = "REQUEST_CANCELLED";
      cancelErr.name = "AbortError";
      throw cancelErr;
    }
    if (err.name === "AbortError") {
      const timeoutErr = new Error(`Backend request timed out after ${Math.round(timeoutMs / 1000)}s.`);
      timeoutErr.code = "BACKEND_TIMEOUT";
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

/**
 * Call the secure backend research endpoint with resilient fallback & transient retry
 */
export async function callResearchApi(step, query, depth = "standard", inputData = {}, requestOptions = {}) {
  const { signal = null, timeoutMs = 42000 } = requestOptions;
  const candidateBases = getCandidateBaseUrls();
  let lastNetworkError = null;

  for (const baseUrl of candidateBases) {
    if (signal && signal.aborted) {
      const cancelErr = new Error("Investigation cancelled by user.");
      cancelErr.code = "REQUEST_CANCELLED";
      throw cancelErr;
    }

    const endpoint = `${baseUrl.replace(/\/$/, '')}/research`;

    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetchWithTimeout(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step, query, depth, inputData })
        }, timeoutMs, signal);

        // Skip static hosts (e.g. VS Code Live Server returning 405/404 without UNCOVER error payload)
        if (response.status === 405 || response.status === 404) {
          const checkResult = await response.json().catch(() => ({}));
          if (!checkResult.code || response.status === 405) {
            console.warn(`[API Client] Candidate ${endpoint} returned HTTP ${response.status}. Skipping.`);
            break;
          }
        }

        // Retry transient 502/503/504 once
        if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt === 1) {
          const peek = await response.json().catch(() => ({}));
          if (peek.code === "MISSING_API_SECRETS") {
            const secretErr = new Error(peek.message || "Missing API secrets.");
            secretErr.code = peek.code;
            secretErr.status = response.status;
            secretErr.missing = peek.missing;
            throw secretErr;
          }
          await new Promise(r => setTimeout(r, 800));
          continue;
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

        cachedWorkingBaseUrl = baseUrl;
        return result.data;

      } catch (error) {
        if (error.code === "REQUEST_CANCELLED") {
          throw error;
        }

        if (error.code && error.code !== "BACKEND_ERROR" && error.code !== "BACKEND_TIMEOUT") {
          throw error;
        }

        if (cachedWorkingBaseUrl === baseUrl) {
          cachedWorkingBaseUrl = null;
        }

        lastNetworkError = error;
        if (error.code === "BACKEND_TIMEOUT" && attempt === 1) {
          continue;
        }
        break;
      }
    }
  }

  const testedEndpoints = candidateBases.map(b => `${b}/research`).join(", ");
  const networkErr = new Error(
    `Failed to connect to UNCOVER backend. Tested endpoints: [${testedEndpoints}].`
  );
  networkErr.code = "BACKEND_UNREACHABLE";
  networkErr.cause = lastNetworkError;
  throw networkErr;
}

export async function checkBackendHealth() {
  const candidateBases = getCandidateBaseUrls();

  for (const baseUrl of candidateBases) {
    const endpoint = `${baseUrl.replace(/\/$/, '')}/health`;
    try {
      const response = await fetchWithTimeout(endpoint, { method: "GET" }, 6000);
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
