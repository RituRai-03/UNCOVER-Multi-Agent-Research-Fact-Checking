/**
 * UNCOVER - Protected Research Reports Routes (/api/v1/reports)
 */

const express = require("express");
const { listReports, getReportById } = require("../controllers/reportController");
const { requireAuth } = require("../middleware/authMiddleware");

function createReportRouter(options = {}) {
  const router = express.Router();
  const authGuard = options.authMiddleware || requireAuth;

  router.get("/", authGuard, listReports);
  router.get("/:id", authGuard, getReportById);

  return router;
}

module.exports = {
  createReportRouter
};
