/**
 * UNCOVER - Strict CORS Configuration Middleware
 * Restricts browser origins to explicit environment-configured allowlists.
 * Never reflects arbitrary origins alongside credentials.
 */

const cors = require("cors");
const { getConfig } = require("../config/env");
const ApiError = require("../utils/ApiError");

function createCorsOptions(explicitOrigins) {
  return {
    origin(origin, callback) {
      // Allow non-browser / server-to-server requests with no Origin header (health checks, CLI tests)
      if (!origin) {
        return callback(null, true);
      }

      const cleanOrigin = origin.replace(/\/$/, "");
      const allowedList = explicitOrigins || getConfig().allowedOrigins;

      if (allowedList.includes(cleanOrigin)) {
        return callback(null, true);
      }

      return callback(
        new ApiError(403, `CORS policy blocked request from origin: ${cleanOrigin}`, "CORS_ORIGIN_DENIED")
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
    maxAge: 3600
  };
}

function createCorsMiddleware(explicitOrigins) {
  return cors(createCorsOptions(explicitOrigins));
}

module.exports = {
  createCorsOptions,
  createCorsMiddleware
};
