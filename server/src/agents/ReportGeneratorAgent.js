/**
 * UNCOVER - Server Report Generator Agent
 * Synthesizes final structured visual dossier with deterministic fallback on transient errors.
 */

const { synthesizeReportWithGemini } = require("../services/gemini");
const ApiError = require("../utils/ApiError");

class ReportGeneratorAgent {
  constructor() {
    this.agentId = "agent_report";
    this.name = "Report Generator";
  }

  async execute({ query, researchOutput, factCheckerOutput, conflictOutput, keys, signal = null }) {
    if (!researchOutput || !factCheckerOutput || !conflictOutput) {
      throw new ApiError(400, "Report Generator requires outputs from all preceding agents.", "INVALID_INPUT_DATA");
    }

    const cleanQuery = query.trim();
    const log = [];
    log.push("Preparing structured visual research report...");

    const categorized = {
      verified: factCheckerOutput.claims.filter((c) => c.status === "VERIFIED"),
      partiallyVerified: factCheckerOutput.claims.filter((c) => c.status === "PARTIALLY_VERIFIED"),
      disputed: factCheckerOutput.claims.filter((c) => c.status === "DISPUTED"),
      unverified: factCheckerOutput.claims.filter((c) => c.status === "UNVERIFIED")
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
        { apiKey: keys.geminiKey, signal }
      );
    } catch (err) {
      const isTransient =
        err.status === 429 ||
        err.status === 503 ||
        err.code === "GEMINI_TIMEOUT" ||
        err.code === "GEMINI_UNAVAILABLE" ||
        err.code === "GEMINI_RATE_LIMITED";

      if (!isTransient) throw err;

      partialWarning = err.message;
      log.push(`Using deterministic synthesis from verified claims due to transient AI delay (${err.message}).`);
      reportData = {
        dossierTitle: `Investigation: ${cleanQuery}`,
        executiveSummary: `Analyzed ${compiledStats.sourcesCount} web sources and evaluated ${compiledStats.claimsTotal} claims: ${compiledStats.verifiedCount} verified, ${compiledStats.partiallyCount} partially supported, and ${compiledStats.disputedCount} disputed.`,
        keyFindings: factCheckerOutput.claims.slice(0, 4).map((c) => `[${c.status}] ${c.statement}`),
        limitations: [
          "Summary compiled directly from verified claim records after a transient AI synthesis timeout.",
          "Findings are scoped to public web snippets retrieved for this inquiry."
        ],
        conclusion: `Evidence across ${compiledStats.sourcesCount} retrieved sources points to ${compiledStats.verifiedCount} corroborated claims and ${compiledStats.disputedCount} contested points.`
      };
    }

    log.push("Final research dossier ready.");

    return {
      agentId: this.agentId,
      agentName: this.name,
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
}

module.exports = ReportGeneratorAgent;
