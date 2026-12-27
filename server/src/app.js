/**
 * UNCOVER - Express Application Factory
 * Separates Express app setup from HTTP server startup for modular testability.
 */

const express = require("express");
const helmet = require("helmet");
const { getConfig } = require("./config/env");
const { createCorsMiddleware } = require("./middleware/corsConfig");
const { createGlobalLimiter } = require("./middleware/rateLimiter");
const requestLogger = require("./middleware/requestLogger");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { createApiRouter } = require("./routes");
const { getHealth } = require("./controllers/healthController");

function createApp(options = {}) {
  const app = express();
  const cfg = getConfig();

  // Trust reverse proxy (Render / Vercel) for accurate IP rate limiting
  app.set("trust proxy", 1);

  // Security headers
  app.use(helmet());

  // Strict environment-based CORS allowlist
  app.use(createCorsMiddleware(options.allowedOrigins));

  // Bounded body parsers
  app.use(express.json({ limit: options.jsonLimit || "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // Structured non-sensitive request logging
  app.use(requestLogger);

  // Global rate limiter
  const globalLimiter = options.globalLimiter || createGlobalLimiter(options.rateLimitOverrides);
  app.use("/api", globalLimiter);

  // Versioned API v1 routes + /api compatibility alias + root health probe
  const apiRouter = createApiRouter(options);
  app.use("/api/v1", apiRouter);
  app.use("/api", apiRouter);
  app.get("/", getHealth);

  // Optional custom test route hook (used only when passed by integration tests)
  if (typeof options.registerTestRoutes === "function") {
    options.registerTestRoutes(app);
  }

  // Centralized 404 and error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  app.locals.config = cfg;
  return app;
}

module.exports = {
  createApp
};
