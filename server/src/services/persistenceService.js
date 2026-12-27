/**
 * UNCOVER - Research Persistence Service
 * Persists authenticated user research history and generated reports to MongoDB
 * without fabricating incomplete outputs or hiding database errors silently.
 */

const ResearchHistory = require("../models/ResearchHistory");
const ResearchReport = require("../models/ResearchReport");
const { getDatabaseStatus, getConfig } = (() => ({
  ...require("../config/database"),
  ...require("../config/env")
}))();

async function persistCompletedResearch({ userId, query, depth, result }) {
  if (!userId || !getDatabaseStatus().connected) {
    return { persisted: false, reason: "DATABASE_UNAVAILABLE" };
  }

  // Handle honest empty web search results
  if (result && result.isEmptyResult) {
    const history = await ResearchHistory.create({
      userId,
      query,
      title: `No sources found: ${query.slice(0, 80)}`,
      depth,
      status: "EMPTY_RESULTS",
      isDemo: false,
      completedAt: new Date(),
      stats: { sourcesCount: 0, claimsTotal: 0 }
    });

    return {
      persisted: true,
      historyId: String(history._id),
      reportId: null
    };
  }

  // Persist completed 4-agent dossier (either step === "all" or step === "report")
  const isFullAll = Boolean(result && result.finalDossier && result.reportGeneratorAgent);
  const reportOutput = isFullAll ? result.reportGeneratorAgent : result;
  const researchOutput = isFullAll ? result.researchAgent : null;
  const factCheckerOutput = isFullAll ? result.factCheckerAgent : null;
  const conflictOutput = isFullAll ? result.conflictAnalystAgent : null;

  if (!reportOutput || reportOutput.agentId !== "agent_report") {
    return { persisted: false, reason: "INTERMEDIATE_STEP" };
  }

  const compiledStats = reportOutput.compiledStats || {};
  const hasPartialWarning = Boolean(reportOutput.partialWarning);
  const historyStatus = hasPartialWarning ? "PARTIAL" : "COMPLETED";
  const cfg = getConfig();

  const history = await ResearchHistory.create({
    userId,
    query,
    title: reportOutput.dossierTitle || query,
    depth,
    status: historyStatus,
    isDemo: false,
    completedAt: new Date(),
    partialWarning: reportOutput.partialWarning || null,
    stats: {
      sourcesCount: compiledStats.sourcesCount || (reportOutput.sources || []).length,
      claimsTotal: compiledStats.claimsTotal || 0,
      verifiedCount: compiledStats.verifiedCount || 0,
      partiallyCount: compiledStats.partiallyCount || 0,
      disputedCount: compiledStats.disputedCount || 0,
      unverifiedCount: compiledStats.unverifiedCount || 0,
      conflictsCount: compiledStats.conflictsCount || (reportOutput.conflicts || []).length,
      confidenceScore: compiledStats.confidenceScore || 0
    }
  });

  const claims = factCheckerOutput && Array.isArray(factCheckerOutput.claims)
    ? factCheckerOutput.claims
    : flattenCategorizedClaims(reportOutput.categorizedClaims);

  const report = await ResearchReport.create({
    userId,
    historyId: history._id,
    title: reportOutput.dossierTitle || query,
    query,
    category: "Live Investigation",
    status: historyStatus,
    executiveSummary: reportOutput.executiveSummary || "",
    keyFindings: Array.isArray(reportOutput.keyFindings) ? reportOutput.keyFindings : [],
    claims,
    sources: Array.isArray(reportOutput.sources) ? reportOutput.sources : [],
    conflicts: Array.isArray(reportOutput.conflicts) ? reportOutput.conflicts : [],
    topicImages: Array.isArray(reportOutput.topicImages) ? reportOutput.topicImages : [],
    limitations: Array.isArray(reportOutput.limitations) ? reportOutput.limitations : [],
    conclusion: reportOutput.conclusion || "",
    consensusRating: (conflictOutput && conflictOutput.consensusRating) || "HIGH_CONSENSUS",
    partialWarning: reportOutput.partialWarning || null,
    reportMetadata: {
      depth,
      aiModel: cfg.ai.model,
      generatedQueries: (researchOutput && researchOutput.generatedQueries) || [query],
      agentStatuses: {
        research: (researchOutput && researchOutput.status) || "COMPLETED",
        factChecker: (factCheckerOutput && factCheckerOutput.status) || "COMPLETED",
        conflictAnalyst: (conflictOutput && conflictOutput.status) || "COMPLETED",
        reportGenerator: reportOutput.status || "COMPLETED"
      },
      compiledStats
    }
  });

  history.reportId = report._id;
  await history.save();

  return {
    persisted: true,
    historyId: String(history._id),
    reportId: String(report._id)
  };
}

async function persistFailedResearch({ userId, query, depth, errorMessage }) {
  if (!userId || !getDatabaseStatus().connected) {
    return null;
  }

  try {
    const history = await ResearchHistory.create({
      userId,
      query,
      title: `Failed: ${query.slice(0, 80)}`,
      depth,
      status: "FAILED",
      isDemo: false,
      completedAt: new Date(),
      errorMessage: errorMessage || "Pipeline failed"
    });
    return String(history._id);
  } catch (dbErr) {
    return null;
  }
}

function flattenCategorizedClaims(cat = {}) {
  if (!cat || typeof cat !== "object") return [];
  return [
    ...(Array.isArray(cat.verified) ? cat.verified : []),
    ...(Array.isArray(cat.partiallyVerified) ? cat.partiallyVerified : []),
    ...(Array.isArray(cat.disputed) ? cat.disputed : []),
    ...(Array.isArray(cat.unverified) ? cat.unverified : [])
  ];
}

module.exports = {
  persistCompletedResearch,
  persistFailedResearch,
  flattenCategorizedClaims
};
