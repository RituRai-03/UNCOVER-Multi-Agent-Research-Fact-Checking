/**
 * UNCOVER - Reusable Zod Request Validation Middleware
 */

const { sendError } = require("../utils/apiResponse");

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body || {});
    if (result.success) {
      req.body = result.data;
      return next();
    }

    const firstIssue = result.error.issues[0];
    let errorCode = "VALIDATION_ERROR";

    if (firstIssue && firstIssue.path && firstIssue.path[0] === "query") {
      if (firstIssue.code === "too_small") {
        errorCode = firstIssue.message.includes("empty") ? "INVALID_QUERY" : "QUERY_TOO_SHORT";
      } else if (firstIssue.code === "too_big") {
        errorCode = "QUERY_TOO_LONG";
      } else {
        errorCode = "INVALID_QUERY";
      }
    }

    return sendError(
      res,
      400,
      firstIssue ? firstIssue.message : "Invalid request payload.",
      errorCode,
      {
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      }
    );
  };
}

module.exports = {
  validateBody
};
