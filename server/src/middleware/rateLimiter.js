/**
 * UNCOVER - Rate Limiting Middleware
 * Uses express-rate-limit with bounded window cleanup and consistent JSON error responses.
 */

const rateLimit = require("express-rate-limit");
const { getConfig } = require("../config/env");

function createLimiter({ windowMs, max, code = "RATE_LIMITED", message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: true,
        code,
        message: message || "Too many requests from this client. Please try again shortly."
      });
    }
  });
}

function createGlobalLimiter(overrides = {}) {
  const { rateLimit: rl } = getConfig();
  return createLimiter({
    windowMs: overrides.windowMs || rl.windowMs,
    max: overrides.max || rl.maxRequests,
    code: "RATE_LIMITED",
    message: "Too many requests from this IP. Please slow down and try again shortly."
  });
}

function createResearchLimiter(overrides = {}) {
  const { rateLimit: rl } = getConfig();
  return createLimiter({
    windowMs: overrides.windowMs || rl.windowMs,
    max: overrides.max || rl.researchMaxRequests,
    code: "RESEARCH_RATE_LIMITED",
    message: "Too many research requests from this client. Please wait a minute before retrying."
  });
}

module.exports = {
  createLimiter,
  createGlobalLimiter,
  createResearchLimiter
};
