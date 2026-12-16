/**
 * UNCOVER - Multi-Agent Live Pipeline Orchestrator (Backend)
 * Coordinates Tavily search & Gemini structured reasoning with graceful empty-result
 * handling and partial-result preservation on optional-stage transient errors.
 */

const { searchTavily } = require("./tavily");
const {
  extractClaimsWithGemini,
  verifyClaimsWithGemini,
  analyzeConflictsWithGemini,
  synthesizeReportWithGemini
} = require("./gemini");

async function executeLivePipeline(step, query, depth, inputData = {}, keys = {}) {
  const { tavilyKey, geminiKey } = keys;

  if (!tavilyKey) {
    const err = new Error("Tavily API key is missing. Configure TAVILY_API_KEY in backend secrets.");
    err.code = "MISSING_TAVILY_KEY";
    err.status = 500;
    throw err;
  }

  if (!geminiKey) {
    const err = new Error("Gemini API key is missing. Configure GEMINI_API_KEY in backend secrets.");
    err.code = "MISSING_GEMINI_KEY";
    err.status = 500;
    throw err;
  }

  const cleanQuery = query ? query.trim() : "";
  if (!cleanQuery) {
    const err = new Error("Research inquiry cannot be empty.");
    err.status = 400;
    throw err;
  }

  // =========================================================================
  // STEP: RESEARCH AGENT
  // =========================================================================
  if (step === "research") {
    const log = [];
    log.push(`Searching indexed web via Tavily (depth: ${depth})...`);

    const sources = await searchTavily(cleanQuery, {
      apiKey: tavilyKey,
      depth,
      maxResults: depth === "deep" ? 7 : 4
    });

    const collectedImages = Array.isArray(sources.topicImages) ? [...sources.topicImages] : [];

    if (sources.length === 0) {
      log.push("Broadening search keywords...");
      const broader = cleanQuery.replace(/[?.,!"]/g, "").split(/\s+/).slice(0, 5).join(" ");
      if (broader && broader.toLowerCase() !== cleanQuery.toLowerCase()) {
        const fallbackSources = await searchTavily(broader, {
          apiKey: tavilyKey,
          depth: "basic",
          maxResults: 4
        });
        sources.push(...fallbackSources);
        if (Array.isArray(fallbackSources.topicImages)) {
          collectedImages.push(...fallbackSources.topicImages);
        }
      }
    }

    log.push(`Retrieved ${sources.length} web sources.`);

    // Graceful empty result instead of hard 500 crash
    if (sources.length === 0) {
      return {
        agentId: "agent_research",
        agentName: "Research Agent",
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
    const claims = await extractClaimsWithGemini(cleanQuery, sources, { apiKey: geminiKey });
    log.push(`Extracted ${claims.length} factual claims.`);

    return {
      agentId: "agent_research",
      agentName: "Research Agent",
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

  // =========================================================================
  // STEP: FACT-CHECKER AGENT
  // =========================================================================
  if (step === "factchecker") {
    const { researchOutput } = inputData;
    if (!researchOutput || !Array.isArray(researchOutput.extractedClaims) || !Array.isArray(researchOutput.sources)) {
      const err = new Error("Fact-Checker requires researchOutput with extracted claims and sources.");
      err.status = 400;
      throw err;
    }

    const log = [];
    if (researchOutput.extractedClaims.length === 0) {
      log.push("Zero extracted claims available for verification.");
      return {
        agentId: "agent_factchecker",
        agentName: "Fact-Checker Agent",
        status: "COMPLETED",
        claims: [],
        stats: { total: 0, verified: 0, partiallyVerified: 0, disputed: 0, unverified: 0, overallConfidence: 0 },
        executionLog: log,
        timestamp: new Date().toISOString()
      };
    }

    log.push(`Verifying ${researchOutput.extractedClaims.length} claims against ${researchOutput.sources.length} sources...`);

    const verifiedClaims = await verifyClaimsWithGemini(
      cleanQuery,
      researchOutput.extractedClaims,
      researchOutput.sources,
      { apiKey: geminiKey }
    );

    let verified = 0;
    let partiallyVerified = 0;
    let disputed = 0;
    let unverified = 0;
    let totalScore = 0;

    verifiedClaims.forEach(c => {
      totalScore += c.confidenceScore;
      if (c.status === "VERIFIED") verified++;
      else if (c.status === "PARTIALLY_VERIFIED") partiallyVerified++;
      else if (c.status === "DISPUTED") disputed++;
      else unverified++;
    });

    const total = verifiedClaims.length || 1;
    const overallConfidence = Math.round((totalScore / total) * 100);

    const stats = {
      total: verifiedClaims.length,
      verified,
      partiallyVerified,
      disputed,
      unverified,
      overallConfidence
    };

    log.push(`Verified ${verified} supported, ${partiallyVerified} partial, ${disputed} disputed, ${unverified} unverified.`);

    return {
      agentId: "agent_factchecker",
      agentName: "Fact-Checker Agent",
      status: "COMPLETED",
      claims: verifiedClaims,
      stats,
      executionLog: log,
      timestamp: new Date().toISOString()
    };
  }

  // =========================================================================
  // STEP: CONFLICT ANALYST AGENT (with partial preservation on transient error)
  // =========================================================================
  if (step === "conflict") {
    const { factCheckerOutput, researchOutput } = inputData;
    if (!factCheckerOutput || !Array.isArray(factCheckerOutput.claims)) {
      const err = new Error("Conflict Analyst requires factCheckerOutput with claims.");
      err.status = 400;
      throw err;
    }

    const log = [];
    log.push("Analyzing cross-source discrepancies and divergence...");
    const sources = (researchOutput && researchOutput.sources) || [];

    try {
      const conflictResult = await analyzeConflictsWithGemini(
        cleanQuery,
        factCheckerOutput.claims,
        sources,
        { apiKey: geminiKey }
      );

      log.push(`Identified ${conflictResult.conflicts.length} conflicts (${conflictResult.consensusRating}).`);

      return {
        agentId: "agent_conflict",
        agentName: "Conflict Analyst",
        status: "COMPLETED",
        conflicts: conflictResult.conflicts,
        totalConflicts: conflictResult.conflicts.length,
        consensusRating: conflictResult.consensusRating,
        executionLog: log,
        timestamp: new Date().toISOString()
      };
    } catch (err) {
      // If Gemini fails after retries with transient error, preserve prior stages gracefully
      const isTransient = err.status === 429 || err.status === 503 || err.code === "GEMINI_TIMEOUT" || err.code === "GEMINI_UNAVAILABLE" || err.code === "GEMINI_RATE_LIMITED";
      if (!isTransient) throw err;

      log.push(`Conflict analysis skipped due to transient AI delay (${err.message}); preserving verified claims.`);
      const disputedClaims = factCheckerOutput.claims.filter(c => c.status === "DISPUTED");
      return {
        agentId: "agent_conflict",
        agentName: "Conflict Analyst",
        status: "COMPLETED",
        partialWarning: err.message,
        conflicts: [],
        totalConflicts: 0,
        consensusRating: disputedClaims.length > 0 ? "MODERATE_DISPUTES" : "HIGH_CONSENSUS",
        executionLog: log,
        timestamp: new Date().toISOString()
      };
    }
  }

  // =========================================================================
  // STEP: REPORT GENERATOR AGENT (with partial preservation fallback)
  // =========================================================================
  if (step === "report") {
    const { researchOutput, factCheckerOutput, conflictOutput } = inputData;
    if (!researchOutput || !factCheckerOutput || !conflictOutput) {
      const err = new Error("Report Generator requires outputs from all preceding agents.");
      err.status = 400;
      throw err;
    }

    const log = [];
    log.push("Preparing structured visual research report...");

    const categorized = {
      verified: factCheckerOutput.claims.filter(c => c.status === "VERIFIED"),
      partiallyVerified: factCheckerOutput.claims.filter(c => c.status === "PARTIALLY_VERIFIED"),
      disputed: factCheckerOutput.claims.filter(c => c.status === "DISPUTED"),
      unverified: factCheckerOutput.claims.filter(c => c.status === "UNVERIFIED")
    };

    const compiledStats = {
      sourcesCount: researchOutput.sources.length,
      claimsTotal: factCheckerOutput.claims.length,
      verifiedCount: categorized.verified.length,
      partiallyCount: categorized.partiallyVerified.length,
      disputedCount: categorized.disputed.length,
      unverifiedCount: categorized.unverified.length,
      conflictsCount: (conflictOutput.conflicts || []).length,
      confidenceScore: (factCheckerOutput.stats && factCheckerOutput.stats.overallConfidence) || 0
    };

    let reportData;
    let partialWarning = conflictOutput.partialWarning || null;

    try {
      reportData = await synthesizeReportWithGemini(
        cleanQuery,
        researchOutput,
        factCheckerOutput,
        conflictOutput,
        { apiKey: geminiKey }
      );
    } catch (err) {
      const isTransient = err.status === 429 || err.status === 503 || err.code === "GEMINI_TIMEOUT" || err.code === "GEMINI_UNAVAILABLE" || err.code === "GEMINI_RATE_LIMITED";
      if (!isTransient) throw err;

      partialWarning = err.message;
      log.push(`Using deterministic synthesis from verified claims due to transient AI delay (${err.message}).`);
      reportData = {
        dossierTitle: `Investigation: ${cleanQuery}`,
        executiveSummary: `Analyzed ${compiledStats.sourcesCount} web sources and evaluated ${compiledStats.claimsTotal} claims: ${compiledStats.verifiedCount} verified, ${compiledStats.partiallyCount} partially supported, and ${compiledStats.disputedCount} disputed.`,
        keyFindings: factCheckerOutput.claims.slice(0, 4).map(c => `[${c.status}] ${c.statement}`),
        limitations: [
          "Summary compiled directly from verified claim records after a transient AI synthesis timeout.",
          "Findings are scoped to public web snippets retrieved for this inquiry."
        ],
        conclusion: `Evidence across ${compiledStats.sourcesCount} retrieved sources points to ${compiledStats.verifiedCount} corroborated claims and ${compiledStats.disputedCount} contested points.`
      };
    }

    log.push("Final research dossier ready.");

    return {
      agentId: "agent_report",
      agentName: "Report Generator",
      status: "COMPLETED",
      partialWarning,
      dossierTitle: reportData.dossierTitle,
      query: cleanQuery,
      executiveSummary: reportData.executiveSummary,
      keyFindings: reportData.keyFindings,
      categorizedClaims: categorized,
      conflicts: conflictOutput.conflicts || [],
      sources: researchOutput.sources,
      topicImages: researchOutput.topicImages || [],
      limitations: reportData.limitations,
      conclusion: reportData.conclusion,
      compiledStats,
      executionLog: log,
      generatedAt: new Date().toISOString()
    };
  }

  // =========================================================================
  // STEP: ALL
  // =========================================================================
  if (step === "all") {
    const researchOutput = await executeLivePipeline("research", cleanQuery, depth, {}, keys);
    if (researchOutput.isEmptyResult) {
      return {
        researchAgent: researchOutput,
        isEmptyResult: true,
        emptyReason: researchOutput.emptyReason
      };
    }

    const factCheckerOutput = await executeLivePipeline("factchecker", cleanQuery, depth, { researchOutput }, keys);
    const conflictOutput = await executeLivePipeline("conflict", cleanQuery, depth, { factCheckerOutput, researchOutput }, keys);
    const reportOutput = await executeLivePipeline("report", cleanQuery, depth, { researchOutput, factCheckerOutput, conflictOutput }, keys);

    const finalDossier = {
      id: "live_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
      isDemo: false,
      demoLabel: "LIVE RESEARCH",
      disclaimer: null,
      title: reportOutput.dossierTitle || cleanQuery,
      query: cleanQuery,
      category: "Live Investigation",
      createdAt: new Date().toISOString(),
      stats: reportOutput.compiledStats,
      topicImages: researchOutput.topicImages || [],
      researchAgent: researchOutput,
      factCheckerAgent: factCheckerOutput,
      conflictAnalystAgent: conflictOutput,
      reportGeneratorAgent: reportOutput
    };

    return {
      researchAgent: researchOutput,
      factCheckerAgent: factCheckerOutput,
      conflictAnalystAgent: conflictOutput,
      reportGeneratorAgent: reportOutput,
      finalDossier
    };
  }

  throw new Error(`Unsupported execution step: "${step}". Valid steps: "research", "factchecker", "conflict", "report", "all".`);
}

module.exports = {
  executeLivePipeline
};
