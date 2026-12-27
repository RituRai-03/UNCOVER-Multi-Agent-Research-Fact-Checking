/**
 * UNCOVER - Research API Routes
 */

const express = require("express");
const { runResearch } = require("../controllers/researchController");
const { validateBody } = require("../middleware/validateRequest");
const { researchRequestSchema } = require("../validators/researchValidator");
const { createResearchLimiter } = require("../middleware/rateLimiter");

function createResearchRouter(options = {}) {
  const router = express.Router();
  const researchLimiter = options.researchLimiter || createResearchLimiter();

  router.post(
    "/",
    researchLimiter,
    validateBody(researchRequestSchema),
    runResearch
  );

  return router;
}

module.exports = {
  createResearchRouter
};
