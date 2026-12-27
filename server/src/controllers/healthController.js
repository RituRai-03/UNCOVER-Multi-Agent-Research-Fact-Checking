/**
 * UNCOVER - Health Check Controller
 * Accurately reports live MongoDB connection state ("healthy" vs "degraded")
 * and AI provider readiness without exposing credentials.
 */

const { getConfig, validateApiSecrets } = require("../config/env");
const { getDatabaseStatus } = require("../config/database");

function getHealth(req, res) {
  const cfg = getConfig();
  const secrets = validateApiSecrets();
  const dbStatus = getDatabaseStatus();

  const overallStatus = dbStatus.connected ? "healthy" : "degraded";

  return res.status(200).json({
    success: true,
    message: dbStatus.connected
      ? "UNCOVER API is running"
      : "UNCOVER API is running in degraded mode (database unavailable)",
    status: overallStatus,
    service: cfg.service.name,
    version: cfg.service.version,
    aiModel: cfg.ai.model,
    environment: cfg.nodeEnv,
    database: {
      connected: dbStatus.connected,
      state: dbStatus.state,
      name: dbStatus.name
    },
    liveApisReady: secrets.ready,
    hasTavilyKey: secrets.hasTavilyKey,
    hasGeminiKey: secrets.hasGeminiKey,
    timestamp: new Date().toISOString()
  });
}

module.exports = {
  getHealth
};
