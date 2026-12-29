/**
 * UNCOVER - Authentication Controller
 * Implements register, login, getMe, forgotPassword, and resetPassword
 * without leaking password hashes, reset tokens, or account existence.
 */

const crypto = require("crypto");
const User = require("../models/User");
const { getDatabaseStatus } = require("../config/database");
const { getEmailConfig } = require("../config/env");
const { hashPassword, verifyPassword } = require("../services/passwordService");
const { signAccessToken } = require("../services/jwtService");
const { ensureEmailConfigured, sendPasswordResetEmail } = require("../services/emailService");
const { sendSuccess } = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const GENERIC_FORGOT_PASSWORD_MESSAGE =
  "If an account with that email exists, a password reset link has been sent.";

function ensureDatabaseAvailable() {
  if (!getDatabaseStatus().connected) {
    throw new ApiError(503, "Database service is currently unavailable.", "DATABASE_UNAVAILABLE");
  }
}

function hashResetToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

async function register(req, res, next) {
  try {
    ensureDatabaseAvailable();
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      throw new ApiError(409, "An account with this email address already exists.", "DUPLICATE_EMAIL");
    }

    const passwordHash = await hashPassword(password);
    const createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash
    });

    const token = signAccessToken(createdUser);
    const safeUser = {
      id: String(createdUser._id),
      name: createdUser.name,
      email: createdUser.email,
      createdAt: createdUser.createdAt
    };

    return sendSuccess(res, 201, "Account registered successfully.", {
      user: safeUser,
      token
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    ensureDatabaseAvailable();
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    // Explicitly select passwordHash for verification only
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    const invalidCredentialsError = new ApiError(
      401,
      "Invalid email or password.",
      "INVALID_CREDENTIALS"
    );

    if (!user || !user.passwordHash) {
      throw invalidCredentialsError;
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      throw invalidCredentialsError;
    }

    const token = signAccessToken(user);
    const safeUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt
    };

    return sendSuccess(res, 200, "Login successful.", {
      user: safeUser,
      token
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    ensureDatabaseAvailable();
    const user = await User.findById(req.user.id).select("-passwordHash");
    if (!user) {
      throw new ApiError(404, "User profile not found.", "USER_NOT_FOUND");
    }

    return sendSuccess(res, 200, "Authenticated user retrieved.", {
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (err) {
    return next(err);
  }
}

function createForgotPasswordHandler(options = {}) {
  const emailSender = options.sendPasswordResetEmail || sendPasswordResetEmail;
  const checkEmailConfig = options.ensureEmailConfigured || ensureEmailConfigured;

  return async function forgotPassword(req, res, next) {
    try {
      ensureDatabaseAvailable();
      // Fail gracefully if Resend credentials are unavailable (unless mocked in tests)
      if (!options.sendPasswordResetEmail) {
        checkEmailConfig();
      }

      const normalizedEmail = req.body.email.trim().toLowerCase();
      const user = await User.findOne({ email: normalizedEmail });

      if (!user) {
        // Generic response prevents account enumeration
        return sendSuccess(res, 200, GENERIC_FORGOT_PASSWORD_MESSAGE);
      }

      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

      user.resetPasswordTokenHash = tokenHash;
      user.resetPasswordExpiresAt = expiresAt;
      await user.save();

      const { clientUrl } = getEmailConfig();
      const resetUrlObj = new URL("/reset-password", `${clientUrl}/`);
      resetUrlObj.searchParams.set("token", rawToken);
      const resetUrl = resetUrlObj.toString();

      try {
        await emailSender({
          to: user.email,
          name: user.name,
          resetUrl
        });
      } catch (emailErr) {
        // Clear pending token if delivery failed so no dangling token remains
        user.resetPasswordTokenHash = null;
        user.resetPasswordExpiresAt = null;
        await user.save();
        throw emailErr;
      }

      return sendSuccess(res, 200, GENERIC_FORGOT_PASSWORD_MESSAGE);
    } catch (err) {
      return next(err);
    }
  };
}

async function resetPassword(req, res, next) {
  try {
    ensureDatabaseAvailable();
    const { token, password } = req.body;
    const tokenHash = hashResetToken(token.trim());

    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash
    }).select("+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt");

    if (!user || !user.resetPasswordExpiresAt) {
      throw new ApiError(
        400,
        "Password reset link is invalid or has already been used.",
        "INVALID_RESET_TOKEN"
      );
    }

    if (user.resetPasswordExpiresAt.getTime() <= Date.now()) {
      user.resetPasswordTokenHash = null;
      user.resetPasswordExpiresAt = null;
      await user.save();
      throw new ApiError(
        400,
        "Password reset link has expired. Please request a new one.",
        "RESET_TOKEN_EXPIRED"
      );
    }

    const newPasswordHash = await hashPassword(password);
    user.passwordHash = newPasswordHash;
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    user.passwordChangedAt = new Date();
    user.tokenVersion = (typeof user.tokenVersion === "number" ? user.tokenVersion : 0) + 1;
    await user.save();

    return sendSuccess(
      res,
      200,
      "Your password has been reset successfully. You can now sign in with your new password."
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  forgotPassword: createForgotPasswordHandler(),
  createForgotPasswordHandler,
  resetPassword,
  hashResetToken
};
