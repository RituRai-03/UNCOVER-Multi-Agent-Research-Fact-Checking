/**
 * UNCOVER - Tavily Search API Integration (Server)
 * Preserves legacy live web grounding, topic image extraction, retries, and timeouts.
 */

const { getConfig } = require("../config/env");

/**
 * Execute web search via Tavily Search API with transient retry & optional AbortSignal
 * @param {string} query - Cleaned search query
 * @param {Object} options - { apiKey, depth, maxResults, signal }
 * @returns {Promise<Array<Object>>} Normalized sources (with .topicImages attached if returned)
 */
async function searchTavily(query, options = {}) {
  const cfg = getConfig();
  const { apiKey, depth = "standard", maxResults = 5, signal: externalSignal = null } = options;

  if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
    const error = new Error("Tavily API key is missing or not configured.");
    error.code = "MISSING_TAVILY_KEY";
    error.status = 500;
    throw error;
  }

  if (!query || typeof query !== "string" || !query.trim()) {
    const error = new Error("Search query must be a non-empty string.");
    error.status = 400;
    throw error;
  }

  const endpoint = "https://api.tavily.com/search";
  const searchDepth = depth === "deep" ? "advanced" : "basic";
  const limit = depth === "deep" ? Math.min(maxResults, 7) : Math.min(maxResults, 5);

  const payload = {
    api_key: apiKey.trim(),
    query: query.trim(),
    search_depth: searchDepth,
    include_answer: false,
    include_raw_content: false,
    include_images: true,
    max_results: limit
  };

  let lastError = null;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (externalSignal && externalSignal.aborted) {
      const cancelErr = new Error("Search cancelled by client.");
      cancelErr.code = "REQUEST_CANCELLED";
      cancelErr.status = 499;
      throw cancelErr;
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
    const timeoutId = setTimeout(() => controller.abort(), cfg.search.timeoutMs || 14000);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          errorData = { message: errorText };
        }

        const err = new Error(`Tavily API error (${response.status}): ${errorData.message || errorData.detail || response.statusText}`);
        err.status = response.status;
        if (response.status === 401 || response.status === 403) {
          err.code = "INVALID_TAVILY_KEY";
          throw err;
        } else if (response.status === 429) {
          err.code = "TAVILY_RATE_LIMITED";
        }

        const isTransient = response.status === 429 || response.status >= 500;
        if (isTransient && attempt < maxAttempts) {
          lastError = err;
          await new Promise((r) => setTimeout(r, 600));
          continue;
        }
        throw err;
      }

      const data = await response.json();
      const rawResults = Array.isArray(data.results) ? data.results : [];
      const rawImages = Array.isArray(data.images) ? data.images : [];

      const topicImages = rawImages
        .map((img) => {
          if (typeof img === "string" && img.startsWith("http")) {
            return { url: img, description: query.trim() };
          }
          if (img && typeof img.url === "string" && img.url.startsWith("http")) {
            return { url: img.url, description: img.description || query.trim() };
          }
          return null;
        })
        .filter(Boolean)
        .slice(0, 4);

      const sources = rawResults
        .filter((item) => item && item.url && typeof item.url === "string" && item.url.startsWith("http"))
        .map((item, index) => {
          let publisher = "Web Source";
          try {
            const parsedUrl = new URL(item.url);
            publisher = parsedUrl.hostname.replace(/^www\./, "");
          } catch (e) {
            publisher = "Web Source";
          }

          const score = typeof item.score === "number" ? Math.min(Math.max(item.score, 0), 1) : 0.85;

          return {
            id: `src_${index + 1}`,
            title: (item.title && item.title.trim()) || publisher,
            url: item.url.trim(),
            publisher,
            publishDate: item.published_date || null,
            snippet: (item.content && item.content.trim()) || "",
            authorityScore: parseFloat(score.toFixed(2)),
            citationKey: `[${index + 1}]`
          };
        });

      sources.topicImages = topicImages;
      return sources;
    } catch (error) {
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);

      if (externalSignal && externalSignal.aborted) {
        const cancelErr = new Error("Search cancelled by client.");
        cancelErr.code = "REQUEST_CANCELLED";
        cancelErr.status = 499;
        throw cancelErr;
      }

      if (error.name === "AbortError") {
        const timeoutErr = new Error("Tavily search request timed out after 14 seconds.");
        timeoutErr.code = "TAVILY_TIMEOUT";
        lastError = timeoutErr;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        throw timeoutErr;
      }

      if (attempt < maxAttempts && !error.code) {
        lastError = error;
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error("Tavily search failed.");
}

module.exports = {
  searchTavily
};
