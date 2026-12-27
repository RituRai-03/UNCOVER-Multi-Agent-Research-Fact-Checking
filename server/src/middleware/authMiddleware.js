/**
 * UNCOVER - JWT Authentication Middleware
 * Validates Authorization Bearer header, verifies JWT, and attaches req.user.
 */

const User = require("../models/User");
const { verifyAccessToken } = require("../services/jwtService");
const { getDatabaseStatus } = require("../config/database");
const ApiError = require("../utils/ApiError");

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string") {
    return null;
  }
  const parts = header.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer" || !parts[1]) {
    return null;
  }
  return parts[1];
}

async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new ApiError(401, "Authentication required. Provide a valid Bearer token.", "UNAUTHORIZED");
    }

    const decoded = verifyAccessToken(token);
    const userId = decoded && decoded.sub;
    if (!userId) {
      throw new ApiError(401, "Invalid authentication token.", "INVALID_TOKEN");
    }

    if (!getDatabaseStatus().connected) {
      throw new ApiError(503, "Database is unavailable. Please try again shortly.", "DATABASE_UNAVAILABLE");
    }

    const user = await User.findById(userId).select("-passwordHash");
    if (!user) {
      throw new ApiError(401, "User account no longer exists or token is invalid.", "UNAUTHORIZED");
    }

    if (
      typeof decoded.tv === "number" &&
      decoded.tv !== (typeof user.tokenVersion === "number" ? user.tokenVersion : 0)
    ) {
      throw new ApiError(
        401,
        "Session invalidated after password reset. Please sign in again.",
        "TOKEN_INVALIDATED"
      );
    }

    req.user = {
      id: String(user._id),
      name: user.name,
      email: user.email
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  requireAuth,
  extractBearerToken
};
