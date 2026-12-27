/**
 * UNCOVER - Standardized JSON API Response Helpers
 */

function sendSuccess(res, statusCode = 200, message = "Success", data = null, extra = {}) {
  const payload = {
    success: true,
    status: "success",
    message,
    ...extra
  };
  if (data !== null && data !== undefined) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
}

function sendError(res, statusCode = 500, message = "Internal server error", code = "INTERNAL_ERROR", extra = {}) {
  return res.status(statusCode).json({
    success: false,
    error: true,
    code,
    message,
    ...extra
  });
}

module.exports = {
  sendSuccess,
  sendError
};
