/**
 * UNCOVER - Centralized Not-Found & Error Handling Middleware
 * Sanitizes internal stack traces in production and prevents secret leakage.
 */

const { getConfig } = require("../config/env");
const { sendError } = require("../utils/apiResponse");

function notFoundHandler(req, res) {
  return sendError(
    res,
    404,
    `Endpoint ${req.method} ${req.originalUrl ? req.originalUrl.split("?")[0] : req.path} not found.`,
    "NOT_FOUND"
  );
}

function errorHandler(err, req, res, _next) {
  const { isProduction } = getConfig();

  // Handle invalid JSON body syntax
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return sendError(res, 400, "Malformed JSON payload in request body.", "INVALID_JSON");
  }

  // Handle Mongoose invalid ObjectId
  if (err && err.name === "CastError") {
    return sendError(res, 400, "Invalid resource identifier format.", "INVALID_ID");
  }

  // Handle Mongoose duplicate key (E11000)
  if (err && err.code === 11000) {
    const dupField = err.keyPattern ? Object.keys(err.keyPattern)[0] : "resource";
    const code = dupField === "email" ? "DUPLICATE_EMAIL" : "DUPLICATE_RESOURCE";
    const msg = dupField === "email"
      ? "An account with this email address already exists."
      : "A record with this identifier already exists.";
    return sendError(res, 409, msg, code);
  }

  // Handle Mongoose schema validation errors
  if (err && err.name === "ValidationError" && err.errors) {
    const messages = Object.values(err.errors).map((e) => e.message);
    return sendError(res, 400, messages[0] || "Database validation failed.", "VALIDATION_ERROR", {
      details: messages
    });
  }

  // Handle disallowed CORS origin cleanly
  if (err && err.code === "CORS_ORIGIN_DENIED") {
    return sendError(res, 403, err.message, "CORS_ORIGIN_DENIED");
  }

  // Handle Zod validation errors if passed directly
  if (err && err.name === "ZodError" && Array.isArray(err.issues)) {
    const firstIssue = err.issues[0];
    return sendError(
      res,
      400,
      firstIssue ? firstIssue.message : "Request validation failed.",
      "VALIDATION_ERROR",
      {
        details: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message
        }))
      }
    );
  }

  const statusCode = Number(err && (err.statusCode || err.status)) || 500;
  const code = (err && err.code) || (statusCode >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR");

  // Never leak raw 500 internal error details in production
  const isUnexpectedServerErr = statusCode >= 500 && !(err && err.isOperational);
  const safeMessage = isProduction && isUnexpectedServerErr
    ? "An unexpected internal error occurred. Please try again later."
    : ((err && err.message) || "An unexpected error occurred.");

  if (process.env.NODE_ENV !== "test") {
    console.error(`[ErrorHandler] ${statusCode} (${code}): ${err && err.message}`);
  }

  const extra = {};
  if (err && err.missing) extra.missing = err.missing;
  if (err && err.details) extra.details = err.details;
  if (!isProduction && err && err.stack && statusCode >= 500) {
    extra.debugNote = "Stack trace hidden in production.";
  }

  return sendError(res, statusCode, safeMessage, code, extra);
}

module.exports = {
  notFoundHandler,
  errorHandler
};
