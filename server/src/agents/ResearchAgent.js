/**
 * UNCOVER - Server Research Agent
 * Discovers real-time web evidence via Tavily and extracts factual claims via Gemini.
 */

const { searchTavily } = require("../services/tavily");
const { extractClaimsWithGemini } = require("../services/gemini");

class ResearchAgent {
  constructor() {
    this.agentId = "agent_research";
    this.name = "Research Agent";
  }

  async execute({ query, depth = "standard", keys, signal = null }) {
    const cleanQuery = query.trim();
    const log = [];
    log.push(`Searching indexed web via Tavily (depth: ${depth})...`);

    const sources = await searchTavily(cleanQuery, {
      apiKey: keys.tavilyKey,
      depth,
      maxResults: depth === "deep" ? 7 : 4,
      signal
    });

    const collectedImages = Array.isArray(sources.topicImages) ? [...sources.topicImages] : [];

    if (sources.length === 0) {
      log.push("Broadening search keywords...");
      const broader = cleanQuery.replace(/[?.,!"]/g, "").split(/\s+/).slice(0, 5).join(" ");
      if (broader && broader.toLowerCase() !== cleanQuery.toLowerCase()) {
        const fallbackSources = await searchTavily(broader, {
          apiKey: keys.tavilyKey,
          depth: "basic",
          maxResults: 4,
          signal
        });
        sources.push(...fallbackSources);
        if (Array.isArray(fallbackSources.topicImages)) {
          collectedImages.push(...fallbackSources.topicImages);
        }
      }
    }

    log.push(`Retrieved ${sources.length} web sources.`);

    if (sources.length === 0) {
      return {
        agentId: this.agentId,
        agentName: this.name,
        status: "EMPTY_RESULTS",
        isEmptyResult: true,
        emptyReason: `No authoritative web sources matched "${cleanQuery}". Try simpler keywords or a broader framing.`,
        inputQuery: cleanQuery,
        depthLevel: depth,
        generatedQueries: [cleanQuery],
        sources: [],
        topicImages: [],
        extractedClaims: [],
        executionLog: log,
        timestamp: new Date().toISOString()
      };
    }

    log.push("Extracting testable claims via Gemini...");
    const claims = await extractClaimsWithGemini(cleanQuery, sources, {
      apiKey: keys.geminiKey,
      signal
    });
    log.push(`Extracted ${claims.length} factual claims.`);

    return {
      agentId: this.agentId,
      agentName: this.name,
      status: "COMPLETED",
      isEmptyResult: false,
      inputQuery: cleanQuery,
      depthLevel: depth,
      generatedQueries: [cleanQuery],
      sources,
      topicImages: collectedImages.slice(0, 4),
      extractedClaims: claims,
      executionLog: log,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = ResearchAgent;
