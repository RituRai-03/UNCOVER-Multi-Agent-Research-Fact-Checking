/**
 * UNCOVER - Server Backend Foundation Integration Tests
 * Verifies Express initialization, config, health, 404, error handling,
 * strict CORS allowlist, rate limiting, and Zod request validation.
 */

const assert = require("assert");
const { createApp } = require("../src/app");
const { getConfig, validateApiSecrets } = require("../src/config/env");
const { createLimiter } = require("../src/middleware/rateLimiter");

async function startTestServer(options = {}) {
  const app = createApp(options);
  return await new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`
      });
    });
  });
}

function bypassAuthMiddleware(req, _res, next) {
  req.user = { id: "507f1f77bcf86cd799439011", name: "Test User", email: "test@uncover.dev" };
  next();
}

async function runFoundationTests() {
  console.log("=================================================");
  console.log("  RUNNING UNCOVER SERVER FOUNDATION TEST SUITE");
  console.log("=================================================\n");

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

  // Test 1: Env Config
  await test("Environment config provides safe defaults and detects missing secrets", async () => {
    const origTavily = process.env.TAVILY_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    delete process.env.TAVILY_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const cfg = getConfig();
    assert.ok(cfg.port > 0);
    assert.ok(cfg.ai.model.length > 0);
    assert.ok(Array.isArray(cfg.allowedOrigins));

    const status = validateApiSecrets();
    assert.strictEqual(status.ready, false);
    assert.deepStrictEqual(status.missing, ["TAVILY_API_KEY", "GEMINI_API_KEY"]);

    if (origTavily !== undefined) process.env.TAVILY_API_KEY = origTavily;
    if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
  });

  // Test 2: Health Endpoints (/api/v1/health & /api/health)
  await test("GET /api/v1/health and /api/health report accurate degraded DB status without exposing secrets", async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      for (const path of ["/api/v1/health", "/api/health"]) {
        const res = await fetch(`${baseUrl}${path}`);
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.success, true);
        assert.strictEqual(body.status, "degraded");
        assert.strictEqual(body.database.connected, false);
        assert.strictEqual(typeof body.liveApisReady, "boolean");
        const serialized = JSON.stringify(body);
        assert.ok(!serialized.includes("tvly-"), "Must never expose Tavily key");
        assert.ok(!serialized.includes("AIza"), "Must never expose Gemini key");
        assert.ok(!serialized.includes("mongodb+srv"), "Must never expose MongoDB URI");
      }
    } finally {
      server.close();
    }
  });

  // Test 3: Not-Found Handling
  await test("Unrecognized routes return 404 with consistent JSON error envelope", async () => {
    const { server, baseUrl } = await startTestServer();
    try {
      const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
      assert.strictEqual(res.status, 404);
      const body = await res.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.error, true);
      assert.strictEqual(body.code, "NOT_FOUND");
    } finally {
      server.close();
    }
  });

  // Test 4: Centralized Error Handling & Production Sanitization
  await test("Centralized error handler handles malformed JSON and hides stack/secrets in production", async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";

    const { server, baseUrl } = await startTestServer({
      allowedOrigins: ["https://allowed.uncover.test"],
      registerTestRoutes: (app) => {
        app.get("/api/v1/_test-crash", () => {
          throw new Error("Sensitive internal DB string postgres://secret");
        });
      }
    });

    try {
      // Malformed JSON
      const badJsonRes = await fetch(`${baseUrl}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json"
      });
      assert.strictEqual(badJsonRes.status, 400);
      const badJsonBody = await badJsonRes.json();
      assert.strictEqual(badJsonBody.code, "INVALID_JSON");

      // Production unexpected error sanitization
      const crashRes = await fetch(`${baseUrl}/api/v1/_test-crash`);
      assert.strictEqual(crashRes.status, 500);
      const crashBody = await crashRes.json();
      assert.strictEqual(crashBody.success, false);
      assert.ok(!crashBody.message.includes("Sensitive internal"), "Production 500 must not leak internal error message");
      assert.strictEqual(crashBody.debugNote, undefined);
    } finally {
      process.env.NODE_ENV = prevEnv;
      server.close();
    }
  });

  // Test 5: Strict CORS Allowlist Behavior
  await test("CORS permits configured origins and rejects arbitrary origins", async () => {
    const { server, baseUrl } = await startTestServer({
      allowedOrigins: ["https://uncover-frontend.vercel.app"]
    });
    try {
      const allowedRes = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { Origin: "https://uncover-frontend.vercel.app" }
      });
      assert.strictEqual(allowedRes.status, 200);
      assert.strictEqual(
        allowedRes.headers.get("access-control-allow-origin"),
        "https://uncover-frontend.vercel.app"
      );
      assert.strictEqual(allowedRes.headers.get("access-control-allow-credentials"), "true");

      const blockedRes = await fetch(`${baseUrl}/api/v1/health`, {
        headers: { Origin: "https://malicious.example.com" }
      });
      assert.strictEqual(blockedRes.status, 403);
      assert.strictEqual(blockedRes.headers.get("access-control-allow-origin"), null);
      const blockedBody = await blockedRes.json();
      assert.strictEqual(blockedBody.code, "CORS_ORIGIN_DENIED");
    } finally {
      server.close();
    }
  });

  // Test 6: Rate Limiting
  await test("Rate limiter enforces max threshold and returns 429 RATE_LIMITED", async () => {
    const strictLimiter = createLimiter({ windowMs: 60000, max: 2, code: "RATE_LIMITED" });
    const { server, baseUrl } = await startTestServer({ globalLimiter: strictLimiter });
    try {
      const r1 = await fetch(`${baseUrl}/api/v1/health`);
      const r2 = await fetch(`${baseUrl}/api/v1/health`);
      const r3 = await fetch(`${baseUrl}/api/v1/health`);
      assert.strictEqual(r1.status, 200);
      assert.strictEqual(r2.status, 200);
      assert.strictEqual(r3.status, 429);
      const body = await r3.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.code, "RATE_LIMITED");
    } finally {
      server.close();
    }
  });

  // Test 7: Request Validation on POST /api/v1/research
  await test("POST /api/v1/research rejects invalid queries, steps, and depths cleanly", async () => {
    const { server, baseUrl } = await startTestServer({ authMiddleware: bypassAuthMiddleware });
    try {
      // Empty query
      const rEmpty = await fetch(`${baseUrl}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "   " })
      });
      assert.strictEqual(rEmpty.status, 400);
      assert.strictEqual((await rEmpty.json()).code, "INVALID_QUERY");

      // Too short
      const rShort = await fetch(`${baseUrl}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "AI" })
      });
      assert.strictEqual(rShort.status, 400);
      assert.strictEqual((await rShort.json()).code, "QUERY_TOO_SHORT");

      // Too long
      const rLong = await fetch(`${baseUrl}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "x".repeat(501) })
      });
      assert.strictEqual(rLong.status, 400);
      assert.strictEqual((await rLong.json()).code, "QUERY_TOO_LONG");

      // Invalid step
      const rStep = await fetch(`${baseUrl}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Quantum computing", step: "invalid_step" })
      });
      assert.strictEqual(rStep.status, 400);
      assert.strictEqual((await rStep.json()).code, "VALIDATION_ERROR");
    } finally {
      server.close();
    }
  });

  // Test 8: Missing API Secrets Returns 503 Without Running External Calls
  await test("POST /api/v1/research returns 503 MISSING_API_SECRETS when keys are absent", async () => {
    const origTavily = process.env.TAVILY_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    delete process.env.TAVILY_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const { server, baseUrl } = await startTestServer({ authMiddleware: bypassAuthMiddleware });
    try {
      const res = await fetch(`${baseUrl}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Solar capacity growth 2024", depth: "standard", step: "research" })
      });
      assert.strictEqual(res.status, 503);
      const body = await res.json();
      assert.strictEqual(body.success, false);
      assert.strictEqual(body.code, "MISSING_API_SECRETS");
      assert.ok(Array.isArray(body.missing) && body.missing.includes("TAVILY_API_KEY"));
    } finally {
      if (origTavily !== undefined) process.env.TAVILY_API_KEY = origTavily;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      server.close();
    }
  });

  console.log("\n=================================================");
  console.log(`  SERVER FOUNDATION RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) process.exit(1);
}

runFoundationTests();
