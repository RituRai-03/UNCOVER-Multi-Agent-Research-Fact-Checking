/**
 * UNCOVER - Versioned REST API Router (/api/v1 & /api compatibility mount)
 */

const express = require("express");
const healthRoutes = require("./healthRoutes");
const { createAuthRouter } = require("./authRoutes");
const { createResearchRouter } = require("./researchRoutes");
const { createReportRouter } = require("./reportRoutes");

function createApiRouter(options = {}) {
  const router = express.Router();

  router.use("/health", healthRoutes);
  router.use("/auth", createAuthRouter(options));
  router.use("/research", createResearchRouter(options));
  router.use("/reports", createReportRouter(options));

  return router;
}

module.exports = {
  createApiRouter
};
