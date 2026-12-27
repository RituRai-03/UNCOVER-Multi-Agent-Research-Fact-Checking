/**
 * UNCOVER - Authentication Routes (/api/v1/auth)
 */

const express = require("express");
const { register, login, getMe } = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");
const { validateBody } = require("../middleware/validateRequest");
const { registerSchema, loginSchema } = require("../validators/authValidator");
const { createLimiter } = require("../middleware/rateLimiter");
const { getConfig } = require("../config/env");

function createAuthRouter(options = {}) {
  const router = express.Router();
  const cfg = getConfig();

  const authLimiter =
    options.authLimiter ||
    createLimiter({
      windowMs: cfg.rateLimit.windowMs,
      max: cfg.rateLimit.authMaxRequests || 20,
      code: "AUTH_RATE_LIMITED",
      message: "Too many authentication attempts. Please wait a minute before retrying."
    });

  router.post("/register", authLimiter, validateBody(registerSchema), register);
  router.post("/login", authLimiter, validateBody(loginSchema), login);
  router.get("/me", requireAuth, getMe);

  return router;
}

module.exports = {
  createAuthRouter
};
