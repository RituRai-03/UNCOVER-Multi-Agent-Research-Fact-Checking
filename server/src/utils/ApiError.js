/**
 * UNCOVER - Custom Operational API Error Class
 */

class ApiError extends Error {
  constructor(statusCode, message, code = "API_ERROR", details = undefined) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.status = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
