/**
 * UNCOVER - Server Conflict Analyst Agent
 * Detects cross-source discrepancies with graceful transient-error partial preservation.
 */

const { analyzeConflictsWithGemini } = require("../services/gemini");
const ApiError = require("../utils/ApiError");

class ConflictAnalystAgent {
  constructor() {
    this.agentId = "agent_conflict";
    this.name = "Conflict Analyst";
  }

  async execute({ query, factCheckerOutput, researchOutput, keys, signal = null }) {
    if (!factCheckerOutput || !Array.isArray(factCheckerOutput.claims)) {
      throw new ApiError(400, "Conflict Analyst requires factCheckerOutput with claims.", "INVALID_INPUT_DATA");
    }

    const cleanQuery = query.trim();
    const log = [];
    log.push("Analyzing cross-source discrepancies and divergence...");
    const sources = (researchOutput && researchOutput.sources) || [];

    try {
      const conflictResult = await analyzeConflictsWithGemini(
        cleanQuery,
        factCheckerOutput.claims,
        sources,
        { apiKey: keys.geminiKey, signal }
      );

      log.push(`Identified ${conflictResult.conflicts.length} conflicts (${conflictResult.consensusRating}).`);

      return {
        agentId: this.agentId,
        agentName: this.name,
        status: "COMPLETED",
        conflicts: conflictResult.conflicts,
        totalConflicts: conflictResult.conflicts.length,
        consensusRating: conflictResult.consensusRating,
        executionLog: log,
        timestamp: new Date().toISOString()
      };
    } catch (err) {
      const isTransient =
        err.status === 429 ||
        err.status === 503 ||
        err.code === "GEMINI_TIMEOUT" ||
        err.code === "GEMINI_UNAVAILABLE" ||
        err.code === "GEMINI_RATE_LIMITED";

      if (!isTransient) throw err;

      log.push(`Conflict analysis skipped due to transient AI delay (${err.message}); preserving verified claims.`);
      const disputedClaims = factCheckerOutput.claims.filter((c) => c.status === "DISPUTED");
      return {
        agentId: this.agentId,
        agentName: this.name,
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
}

module.exports = ConflictAnalystAgent;
