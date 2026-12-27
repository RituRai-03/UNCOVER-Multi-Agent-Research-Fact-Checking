/**
 * UNCOVER - Multi-Agent Live Pipeline Orchestrator (Server)
 * Connects ResearchAgent -> FactCheckerAgent -> ConflictAnalystAgent -> ReportGeneratorAgent.
 * Preserves 100% contract compatibility with functions/services/pipeline.js.
 */

const ResearchAgent = require("../agents/ResearchAgent");
const FactCheckerAgent = require("../agents/FactCheckerAgent");
const ConflictAnalystAgent = require("../agents/ConflictAnalystAgent");
const ReportGeneratorAgent = require("../agents/ReportGeneratorAgent");
const ApiError = require("../utils/ApiError");

const researchAgent = new ResearchAgent();
const factCheckerAgent = new FactCheckerAgent();
const conflictAnalystAgent = new ConflictAnalystAgent();
const reportGeneratorAgent = new ReportGeneratorAgent();

async function executeLivePipeline(step, query, depth = "standard", inputData = {}, keys = {}, options = {}) {
  const { tavilyKey, geminiKey } = keys;
  const { signal = null } = options;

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
    throw new ApiError(400, "Research inquiry cannot be empty.", "INVALID_QUERY");
  }

  if (step === "research") {
    return await researchAgent.execute({ query: cleanQuery, depth, keys, signal });
  }

  if (step === "factchecker") {
    return await factCheckerAgent.execute({
      query: cleanQuery,
      researchOutput: inputData.researchOutput,
      keys,
      signal
    });
  }

  if (step === "conflict") {
    return await conflictAnalystAgent.execute({
      query: cleanQuery,
      factCheckerOutput: inputData.factCheckerOutput,
      researchOutput: inputData.researchOutput,
      keys,
      signal
    });
  }

  if (step === "report") {
    return await reportGeneratorAgent.execute({
      query: cleanQuery,
      researchOutput: inputData.researchOutput,
      factCheckerOutput: inputData.factCheckerOutput,
      conflictOutput: inputData.conflictOutput,
      keys,
      signal
    });
  }

  if (step === "all") {
    const researchOutput = await executeLivePipeline("research", cleanQuery, depth, {}, keys, options);
    if (researchOutput.isEmptyResult) {
      return {
        researchAgent: researchOutput,
        isEmptyResult: true,
        emptyReason: researchOutput.emptyReason
      };
    }

    const factCheckerOutput = await executeLivePipeline("factchecker", cleanQuery, depth, { researchOutput }, keys, options);
    const conflictOutput = await executeLivePipeline("conflict", cleanQuery, depth, { factCheckerOutput, researchOutput }, keys, options);
    const reportOutput = await executeLivePipeline("report", cleanQuery, depth, { researchOutput, factCheckerOutput, conflictOutput }, keys, options);

    const finalDossier = {
      id: "live_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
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

  throw new ApiError(
    400,
    `Unsupported execution step: "${step}". Valid steps: "research", "factchecker", "conflict", "report", "all".`,
    "UNSUPPORTED_STEP"
  );
}

module.exports = {
  executeLivePipeline,
  agents: {
    researchAgent,
    factCheckerAgent,
    conflictAnalystAgent,
    reportGeneratorAgent
  }
};
