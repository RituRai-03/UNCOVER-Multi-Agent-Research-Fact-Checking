/**
 * UNCOVER - Research Pipeline Controller
 * Executes validated 4-agent research pipeline for authenticated users and persists
 * completed/empty/failed outcomes to MongoDB without mutating agent contracts.
 */

const { getApiSecrets, validateApiSecrets } = require("../config/env");
const { executeLivePipeline } = require("../services/pipeline");
const { persistCompletedResearch, persistFailedResearch } = require("../services/persistenceService");
const ApiError = require("../utils/ApiError");

async function runResearch(req, res, next) {
  const { query, depth = "standard", step = "all", inputData = {} } = req.body;
  const userId = req.user && req.user.id;

  try {
    const secretStatus = validateApiSecrets();
    if (!secretStatus.ready) {
      throw new ApiError(
        503,
        `Backend API secrets are not configured (${secretStatus.missing.join(", ")}).`,
        "MISSING_API_SECRETS",
        { missing: secretStatus.missing }
      );
    }

    const keys = getApiSecrets();
    const abortController = new AbortController();
    req.on("close", () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const result = await executeLivePipeline(
      step,
      query,
      depth,
      inputData,
      keys,
      { signal: abortController.signal }
    );

    let persistence = { persisted: false };
    if (userId && (step === "all" || step === "report" || (result && result.isEmptyResult))) {
      try {
        persistence = await persistCompletedResearch({ userId, query, depth, result });
      } catch (dbErr) {
        persistence = { persisted: false, warning: "Failed to persist research to database." };
      }
    }

    return res.status(200).json({
      success: true,
      status: "success",
      message: "Research stage completed successfully.",
      step,
      persistence,
      data: result
    });
  } catch (err) {
    if (userId && (step === "all" || step === "research") && err.code !== "MISSING_API_SECRETS") {
      await persistFailedResearch({ userId, query, depth, errorMessage: err.message });
    }
    if (err && err.details && err.details.missing) {
      err.missing = err.details.missing;
    }
    return next(err);
  }
}

module.exports = {
  runResearch
};
