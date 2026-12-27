/**
 * UNCOVER - Research Pipeline Controller
 * Dispatches validated multi-agent research requests to executeLivePipeline.
 */

const { getApiSecrets, validateApiSecrets } = require("../config/env");
const { executeLivePipeline } = require("../services/pipeline");
const ApiError = require("../utils/ApiError");

async function runResearch(req, res, next) {
  try {
    const { query, depth = "standard", step = "all", inputData = {} } = req.body;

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

    return res.status(200).json({
      success: true,
      status: "success",
      message: "Research stage completed successfully.",
      step,
      data: result
    });
  } catch (err) {
    // Propagate missing secret array nicely when thrown as ApiError
    if (err && err.details && err.details.missing) {
      err.missing = err.details.missing;
    }
    return next(err);
  }
}

module.exports = {
  runResearch
};
