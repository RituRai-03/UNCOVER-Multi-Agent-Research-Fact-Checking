/**
 * UNCOVER - JWT Authentication Token Service
 * Reads JWT_SECRET and JWT_EXPIRES_IN strictly from environment variables.
 */

const jwt = require("jsonwebtoken");
const { getJwtConfig } = require("../config/env");
const ApiError = require("../utils/ApiError");

function requireJwtSecret() {
  const { secret } = getJwtConfig();
  if (!secret || secret.length < 16) {
    throw new ApiError(
      500,
      "JWT authentication is not configured on the server.",
      "AUTH_NOT_CONFIGURED"
    );
  }
  return secret;
}

function signAccessToken(user) {
  const secret = requireJwtSecret();
  const { expiresIn } = getJwtConfig();

  const payload = {
    sub: String(user._id || user.id),
    email: user.email,
    name: user.name,
    tv: typeof user.tokenVersion === "number" ? user.tokenVersion : 0
  };

  return jwt.sign(payload, secret, {
    expiresIn,
    issuer: "uncover-api"
  });
}

function verifyAccessToken(token) {
  const secret = requireJwtSecret();

  try {
    return jwt.verify(token, secret, {
      issuer: "uncover-api"
    });
  } catch (err) {
    if (err && err.name === "TokenExpiredError") {
      throw new ApiError(401, "Authentication token has expired.", "TOKEN_EXPIRED");
    }
    throw new ApiError(401, "Invalid authentication token.", "INVALID_TOKEN");
  }
}

module.exports = {
  signAccessToken,
  verifyAccessToken
};
