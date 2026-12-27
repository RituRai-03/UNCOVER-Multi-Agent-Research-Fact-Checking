/**
 * UNCOVER - Health Check Controller
 * Reports service health and provider readiness without revealing secrets.
 */

const { getConfig, validateApiSecrets } = require("../config/env");

function getHealth(req, res) {
  const cfg = getConfig();
  const secrets = validateApiSecrets();

  return res.status(200).json({
    success: true,
    message: "UNCOVER API is running",
    status: "healthy",
    service: cfg.service.name,
    version: cfg.service.version,
    aiModel: cfg.ai.model,
    environment: cfg.nodeEnv,
    liveApisReady: secrets.ready,
    hasTavilyKey: secrets.hasTavilyKey,
    hasGeminiKey: secrets.hasGeminiKey,
    timestamp: new Date().toISOString()
  });
}

module.exports = {
  getHealth
};
