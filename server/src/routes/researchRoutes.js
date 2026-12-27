/**
 * UNCOVER - Protected Research & History Routes (/api/v1/research)
 */

const express = require("express");
const { runResearch } = require("../controllers/researchController");
const { listHistory, getHistoryById, deleteHistoryById } = require("../controllers/historyController");
const { requireAuth } = require("../middleware/authMiddleware");
const { validateBody } = require("../middleware/validateRequest");
const { researchRequestSchema } = require("../validators/researchValidator");
const { createResearchLimiter } = require("../middleware/rateLimiter");

function createResearchRouter(options = {}) {
  const router = express.Router();
  const researchLimiter = options.researchLimiter || createResearchLimiter();
  const authGuard = options.authMiddleware || requireAuth;

  router.get("/history", authGuard, listHistory);
  router.get("/history/:id", authGuard, getHistoryById);
  router.delete("/history/:id", authGuard, deleteHistoryById);

  router.post(
    "/",
    authGuard,
    researchLimiter,
    validateBody(researchRequestSchema),
    runResearch
  );

  return router;
}

module.exports = {
  createResearchRouter
};
