/**
 * UNCOVER - Centralized Backend Environment Configuration
 * Loads server/.env and server/.env.local safely without exposing secrets.
 */

const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

function loadEnvFiles() {
  const serverRoot = path.resolve(__dirname, "../..");
  const candidateFiles = [
    path.join(serverRoot, ".env.local"),
    path.join(serverRoot, ".env")
  ];

  for (const filePath of candidateFiles) {
    if (fs.existsSync(filePath)) {
      dotenv.config({ path: filePath, override: false });
    }
  }
}

loadEnvFiles();

function parseAllowedOrigins() {
  const raw = [
    process.env.CLIENT_URL || "",
    process.env.ALLOWED_ORIGINS || ""
  ]
    .join(",")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const unique = new Set(raw);

  // Include standard local dev origins only in non-production environments
  if ((process.env.NODE_ENV || "development") !== "production") {
    unique.add("http://localhost:5173");
    unique.add("http://127.0.0.1:5173");
    unique.add("http://localhost:3000");
    unique.add("http://127.0.0.1:5500");
  }

  return Array.from(unique);
}

function getConfig() {
  const nodeEnv = process.env.NODE_ENV || "development";
  const port = Number(process.env.PORT) || 5000;

  return {
    nodeEnv,
    isProduction: nodeEnv === "production",
    port,
    host: process.env.HOST || "0.0.0.0",
    clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, ""),
    allowedOrigins: parseAllowedOrigins(),
    ai: {
      model: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
      temperature: 0.2,
      timeoutMs: 24000
    },
    search: {
      timeoutMs: 14000,
      maxResults: {
        standard: 4,
        deep: 7
      }
    },
    rateLimit: {
      windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60 * 1000,
      maxRequests: Number(process.env.RATE_LIMIT_MAX) || 60,
      researchMaxRequests: Number(process.env.RESEARCH_RATE_LIMIT_MAX) || 25,
      authMaxRequests: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
      passwordResetMaxRequests: Number(process.env.PASSWORD_RESET_RATE_LIMIT_MAX) || 5
    },
    mongo: {
      configured: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim()),
      dbName: (process.env.MONGODB_DB_NAME || "uncover").trim() || "uncover"
    },
    jwt: {
      configured: Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.trim()),
      expiresIn: (process.env.JWT_EXPIRES_IN || "7d").trim() || "7d"
    },
    service: {
      name: "UNCOVER Multi-Agent Research API",
      version: "2.0.0"
    }
  };
}

/**
 * Retrieve JWT secret strictly from environment variables (never hardcoded).
 */
function getJwtConfig() {
  const secret = process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : "";
  const expiresIn = (process.env.JWT_EXPIRES_IN || "7d").trim() || "7d";
  return { secret, expiresIn };
}

/**
 * Retrieve server-side API secrets cleanly at request time.
 */
function getApiSecrets() {
  return {
    tavilyKey: process.env.TAVILY_API_KEY ? process.env.TAVILY_API_KEY.trim() : null,
    geminiKey: process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : null
  };
}

/**
 * Validate required runtime API keys without throwing at server boot
 * (allowing /api/v1/health to accurately report readiness).
 */
function validateApiSecrets() {
  const { tavilyKey, geminiKey } = getApiSecrets();
  const missing = [];
  if (!tavilyKey) missing.push("TAVILY_API_KEY");
  if (!geminiKey) missing.push("GEMINI_API_KEY");
  return {
    ready: missing.length === 0,
    missing,
    hasTavilyKey: Boolean(tavilyKey),
    hasGeminiKey: Boolean(geminiKey)
  };
}

function getEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY ? process.env.RESEND_API_KEY.trim() : "";
  const fromEmail = process.env.RESEND_FROM_EMAIL ? process.env.RESEND_FROM_EMAIL.trim() : "";
  const rawClientUrl = (process.env.CLIENT_URL || process.env.FRONTEND_URL || "http://localhost:5173")
    .trim()
    .replace(/\/+$/, "");
  return {
    apiKey,
    fromEmail,
    clientUrl: rawClientUrl,
    configured: Boolean(apiKey && fromEmail)
  };
}

module.exports = {
  getConfig,
  getApiSecrets,
  validateApiSecrets,
  getJwtConfig,
  getEmailConfig,
  parseAllowedOrigins
};
