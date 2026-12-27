/**
 * UNCOVER - Forgot Password & Reset Password Backend Tests
 * Uses isolated Mongoose stubs and mocked email delivery — NEVER writes to Atlas
 * and NEVER sends real emails.
 */

const assert = require("assert");
const crypto = require("crypto");
const mongoose = require("mongoose");
const { createApp } = require("../src/app");
const { hashPassword, verifyPassword } = require("../src/services/passwordService");
const { signAccessToken } = require("../src/services/jwtService");
const { sendPasswordResetEmail } = require("../src/services/emailService");
const { createLimiter } = require("../src/middleware/rateLimiter");
const User = require("../src/models/User");

async function startServer(options = {}) {
  const app = createApp(options);
  return await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => {
      resolve({ server: s, baseUrl: `http://127.0.0.1:${s.address().port}` });
    });
  });
}

function mockQueryChain(resolvedValue) {
  const chain = {
    select() { return chain; },
    lean: async () => resolvedValue,
    then(resolve, reject) {
      return Promise.resolve(resolvedValue).then(resolve, reject);
    }
  };
  return chain;
}

async function runPasswordResetTests() {
  console.log("=================================================");
  console.log("  RUNNING UNCOVER PASSWORD RESET TEST SUITE");
  console.log("=================================================\n");

  const origJwtSecret = process.env.JWT_SECRET;
  const origJwtExpires = process.env.JWT_EXPIRES_IN;
  const origResendKey = process.env.RESEND_API_KEY;
  const origResendFrom = process.env.RESEND_FROM_EMAIL;
  const origClientUrl = process.env.CLIENT_URL;

  process.env.JWT_SECRET = "uncover_test_jwt_secret_for_automated_suite_12345";
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.CLIENT_URL = "http://localhost:5173";

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✓ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ FAIL: ${name}`);
      console.error(`    Error: ${err.message}\n`);
      failed++;
    }
  }

  const origFindOne = User.findOne;
  const origFindById = User.findById;
  const origReadyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const origDbDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, "db");

  function setDbConnected(connected) {
    Object.defineProperty(mongoose.connection, "readyState", {
      configurable: true,
      get: () => (connected ? 1 : 0)
    });
    Object.defineProperty(mongoose.connection, "db", {
      configurable: true,
      get: () => (connected ? { databaseName: "uncover_test" } : null)
    });
  }

  try {
    setDbConnected(true);

    // 1. Resend email service fails gracefully when credentials are missing
    await test("Resend emailService fails gracefully when credentials are absent", async () => {
      delete process.env.RESEND_API_KEY;
      delete process.env.RESEND_FROM_EMAIL;

      let caught = null;
      try {
        await sendPasswordResetEmail({
          to: "user@example.com",
          name: "Ada",
          resetUrl: "http://localhost:5173/reset-password?token=abc"
        });
      } catch (err) {
        caught = err;
      }
      assert(caught, "Expected emailService to throw when Resend credentials are missing");
      assert.strictEqual(caught.statusCode, 503);
      assert.strictEqual(caught.code, "EMAIL_NOT_CONFIGURED");
    });

    // Shared in-memory user store for endpoint tests
    const initialHash = await hashPassword("OldPassword1");
    const mockUser = {
      _id: "6b31041652df3351263aa9b6",
      name: "Ada Lovelace",
      email: "ada@example.com",
      passwordHash: initialHash,
      resetPasswordTokenHash: null,
      resetPasswordExpiresAt: null,
      passwordChangedAt: null,
      tokenVersion: 0,
      async save() {
        return this;
      }
    };

    User.findOne = (query) => {
      if (query && query.email === mockUser.email) {
        return mockQueryChain(mockUser);
      }
      if (
        query &&
        query.resetPasswordTokenHash &&
        mockUser.resetPasswordTokenHash === query.resetPasswordTokenHash
      ) {
        return mockQueryChain(mockUser);
      }
      return mockQueryChain(null);
    };

    User.findById = (id) => {
      if (String(id) === String(mockUser._id)) {
        return mockQueryChain(mockUser);
      }
      return mockQueryChain(null);
    };

    const sentEmails = [];
    const mockEmailSender = async (payload) => {
      sentEmails.push(payload);
      return { sent: true };
    };

    // 2. Valid forgot-password stores SHA-256 hash, 15m expiry, and dispatches reset link
    await test("POST /api/v1/auth/forgot-password stores SHA-256 hash and sends reset link", async () => {
      sentEmails.length = 0;
      const { server, baseUrl } = await startServer({ sendPasswordResetEmail: mockEmailSender });
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "Ada@Example.com" })
        });
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.success, true);
        assert.strictEqual(sentEmails.length, 1);
        assert.strictEqual(sentEmails[0].to, "ada@example.com");

        const urlObj = new URL(sentEmails[0].resetUrl);
        const rawToken = urlObj.searchParams.get("token");
        assert(rawToken && rawToken.length >= 32);

        const expectedHash = crypto.createHash("sha256").update(rawToken).digest("hex");
        assert.strictEqual(mockUser.resetPasswordTokenHash, expectedHash);
        assert.notStrictEqual(mockUser.resetPasswordTokenHash, rawToken);

        const ttlMs = mockUser.resetPasswordExpiresAt.getTime() - Date.now();
        assert(ttlMs > 14 * 60 * 1000 && ttlMs <= 15 * 60 * 1000 + 2000);
      } finally {
        server.close();
      }
    });

    // 3. Unknown email receives identical generic response without sending email
    await test("POST /api/v1/auth/forgot-password returns generic 200 for unknown email", async () => {
      sentEmails.length = 0;
      const { server, baseUrl } = await startServer({ sendPasswordResetEmail: mockEmailSender });
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "unknown-user@example.com" })
        });
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.success, true);
        assert.match(body.message, /If an account with that email exists/i);
        assert.strictEqual(sentEmails.length, 0);
      } finally {
        server.close();
      }
    });

    // 4. Weak password rejection
    await test("POST /api/v1/auth/reset-password rejects weak passwords", async () => {
      const { server, baseUrl } = await startServer({ sendPasswordResetEmail: mockEmailSender });
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: "a".repeat(64), password: "weak" })
        });
        assert.strictEqual(res.status, 400);
        const body = await res.json();
        assert.strictEqual(body.code, "VALIDATION_ERROR");
      } finally {
        server.close();
      }
    });

    // 5. Invalid token rejection
    await test("POST /api/v1/auth/reset-password rejects invalid tokens", async () => {
      const { server, baseUrl } = await startServer({ sendPasswordResetEmail: mockEmailSender });
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: "f".repeat(64), password: "NewPassword1" })
        });
        assert.strictEqual(res.status, 400);
        const body = await res.json();
        assert.strictEqual(body.code, "INVALID_RESET_TOKEN");
      } finally {
        server.close();
      }
    });

    // 6. Expired token rejection
    await test("POST /api/v1/auth/reset-password rejects expired tokens and clears them", async () => {
      const rawExpired = "b".repeat(64);
      mockUser.resetPasswordTokenHash = crypto.createHash("sha256").update(rawExpired).digest("hex");
      mockUser.resetPasswordExpiresAt = new Date(Date.now() - 60 * 1000);

      const { server, baseUrl } = await startServer({ sendPasswordResetEmail: mockEmailSender });
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: rawExpired, password: "NewPassword1" })
        });
        assert.strictEqual(res.status, 400);
        const body = await res.json();
        assert.strictEqual(body.code, "RESET_TOKEN_EXPIRED");
        assert.strictEqual(mockUser.resetPasswordTokenHash, null);
      } finally {
        server.close();
      }
    });

    // 7. Successful reset hashes password, invalidates prior JWTs, and prevents token reuse
    await test("Successful reset updates bcrypt hash, invalidates prior JWT, and blocks token reuse", async () => {
      const oldSessionJwt = signAccessToken(mockUser);
      const rawValid = "c".repeat(64);
      mockUser.resetPasswordTokenHash = crypto.createHash("sha256").update(rawValid).digest("hex");
      mockUser.resetPasswordExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const { server, baseUrl } = await startServer({ sendPasswordResetEmail: mockEmailSender });
      try {
        // Old session works before reset
        const preMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${oldSessionJwt}` }
        });
        assert.strictEqual(preMe.status, 200);

        // Perform reset
        const resetRes = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: rawValid, password: "NewStrongPassword9" })
        });
        assert.strictEqual(resetRes.status, 200);

        // Verify bcrypt hash updated & token cleared
        const matchesNew = await verifyPassword("NewStrongPassword9", mockUser.passwordHash);
        assert.strictEqual(matchesNew, true);
        assert.strictEqual(mockUser.resetPasswordTokenHash, null);
        assert.strictEqual(mockUser.resetPasswordExpiresAt, null);

        // Old JWT is now invalidated
        const postMe = await fetch(`${baseUrl}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${oldSessionJwt}` }
        });
        assert.strictEqual(postMe.status, 401);
        const postMeBody = await postMe.json();
        assert.strictEqual(postMeBody.code, "TOKEN_INVALIDATED");

        // Reuse of already-used token is rejected
        const reuseRes = await fetch(`${baseUrl}/api/v1/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: rawValid, password: "AnotherPassword2" })
        });
        assert.strictEqual(reuseRes.status, 400);
        const reuseBody = await reuseRes.json();
        assert.strictEqual(reuseBody.code, "INVALID_RESET_TOKEN");
      } finally {
        server.close();
      }
    });

    // 8. Rate limiting on password reset endpoint
    await test("Password reset rate limiter enforces 429 threshold", async () => {
      const tightLimiter = createLimiter({
        windowMs: 60000,
        max: 2,
        code: "PASSWORD_RESET_RATE_LIMITED",
        message: "Too many password reset requests."
      });
      const { server, baseUrl } = await startServer({
        sendPasswordResetEmail: mockEmailSender,
        passwordResetLimiter: tightLimiter
      });
      try {
        await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "nobody@example.com" })
        });
        await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "nobody@example.com" })
        });
        const limited = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "nobody@example.com" })
        });
        assert.strictEqual(limited.status, 429);
        const body = await limited.json();
        assert.strictEqual(body.code, "PASSWORD_RESET_RATE_LIMITED");
      } finally {
        server.close();
      }
    });
  } finally {
    User.findOne = origFindOne;
    User.findById = origFindById;
    if (origReadyStateDescriptor) {
      Object.defineProperty(mongoose.connection, "readyState", origReadyStateDescriptor);
    }
    if (origDbDescriptor) {
      Object.defineProperty(mongoose.connection, "db", origDbDescriptor);
    }
    if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = origJwtSecret;
    if (origJwtExpires === undefined) delete process.env.JWT_EXPIRES_IN;
    else process.env.JWT_EXPIRES_IN = origJwtExpires;
    if (origResendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = origResendKey;
    if (origResendFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = origResendFrom;
    if (origClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = origClientUrl;
  }

  console.log("\n=================================================");
  console.log(`  PASSWORD RESET TEST RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runPasswordResetTests().catch((err) => {
  console.error("Fatal password reset test runner error:", err);
  process.exit(1);
});
