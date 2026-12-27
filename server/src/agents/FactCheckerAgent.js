/**
 * UNCOVER - Server Fact-Checker Agent
 * Evaluates extracted claims strictly against collected sources.
 */

const { verifyClaimsWithGemini } = require("../services/gemini");
const ApiError = require("../utils/ApiError");

class FactCheckerAgent {
  constructor() {
    this.agentId = "agent_factchecker";
    this.name = "Fact-Checker Agent";
  }

  async execute({ query, researchOutput, keys, signal = null }) {
    if (!researchOutput || !Array.isArray(researchOutput.extractedClaims) || !Array.isArray(researchOutput.sources)) {
      throw new ApiError(400, "Fact-Checker requires researchOutput with extracted claims and sources.", "INVALID_INPUT_DATA");
    }

    const cleanQuery = query.trim();
    const log = [];

    if (researchOutput.extractedClaims.length === 0) {
      log.push("Zero extracted claims available for verification.");
      return {
        agentId: this.agentId,
        agentName: this.name,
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
      { apiKey: keys.geminiKey, signal }
    );

    let verified = 0;
    let partiallyVerified = 0;
    let disputed = 0;
    let unverified = 0;
    let totalScore = 0;

    verifiedClaims.forEach((c) => {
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
      agentId: this.agentId,
      agentName: this.name,
      status: "COMPLETED",
      claims: verifiedClaims,
      stats,
      executionLog: log,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = FactCheckerAgent;
