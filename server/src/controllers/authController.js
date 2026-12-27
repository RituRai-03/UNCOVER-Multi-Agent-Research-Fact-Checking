/**
 * UNCOVER - Authentication Controller
 * Implements register, login, and current-user profile without leaking password hashes
 * or revealing whether a specific email/password failed during login.
 */

const User = require("../models/User");
const { getDatabaseStatus } = require("../config/database");
const { hashPassword, verifyPassword } = require("../services/passwordService");
const { signAccessToken } = require("../services/jwtService");
const { sendSuccess } = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");

function ensureDatabaseAvailable() {
  if (!getDatabaseStatus().connected) {
    throw new ApiError(503, "Database service is currently unavailable.", "DATABASE_UNAVAILABLE");
  }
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

module.exports = {
  register,
  login,
  getMe
};
