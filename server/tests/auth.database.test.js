/**
 * UNCOVER - Phase 3 Authentication, Database & Ownership Isolation Tests
 * Uses isolated Mongoose mocks/stubs — NEVER writes destructive test records to Atlas.
 */

const assert = require("assert");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { createApp } = require("../src/app");
const { connectDatabase, getDatabaseStatus } = require("../src/config/database");
const { hashPassword, verifyPassword } = require("../src/services/passwordService");
const { signAccessToken, verifyAccessToken } = require("../src/services/jwtService");
const User = require("../src/models/User");
const ResearchHistory = require("../src/models/ResearchHistory");
const ResearchReport = require("../src/models/ResearchReport");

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
    sort() { return chain; },
    skip() { return chain; },
    limit() { return chain; },
    lean: async () => resolvedValue,
    then(resolve, reject) {
      return Promise.resolve(resolvedValue).then(resolve, reject);
    }
  };
  return chain;
}

async function runAuthAndDbTests() {
  console.log("=================================================");
  console.log("  RUNNING UNCOVER AUTH & DATABASE TEST SUITE");
  console.log("=================================================\n");

  const origJwtSecret = process.env.JWT_SECRET;
  const origJwtExpires = process.env.JWT_EXPIRES_IN;
  process.env.JWT_SECRET = "uncover_test_jwt_secret_for_automated_suite_12345";
  process.env.JWT_EXPIRES_IN = "1h";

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

  // Save originals to restore cleanly
  const origReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const origUserFindOne = User.findOne;
  const origUserCreate = User.create;
  const origUserFindById = User.findById;
  const origHistCreate = ResearchHistory.create;
  const origHistFind = ResearchHistory.find;
  const origHistCount = ResearchHistory.countDocuments;
  const origHistFindOne = ResearchHistory.findOne;
  const origHistFindOneAndDelete = ResearchHistory.findOneAndDelete;
  const origReportCreate = ResearchReport.create;
  const origReportFind = ResearchReport.find;
  const origReportFindOne = ResearchReport.findOne;
  const origReportDeleteOne = ResearchReport.deleteOne;

  function setDbConnectedMock(isConnected) {
    Object.defineProperty(mongoose.connection, "readyState", {
      configurable: true,
      get: () => (isConnected ? 1 : 0)
    });
  }

  function restoreAllMocks() {
    if (origReadyStateDesc) {
      Object.defineProperty(mongoose.connection, "readyState", origReadyStateDesc);
    }
    User.findOne = origUserFindOne;
    User.create = origUserCreate;
    User.findById = origUserFindById;
    ResearchHistory.create = origHistCreate;
    ResearchHistory.find = origHistFind;
    ResearchHistory.countDocuments = origHistCount;
    ResearchHistory.findOne = origHistFindOne;
    ResearchHistory.findOneAndDelete = origHistFindOneAndDelete;
    ResearchReport.create = origReportCreate;
    ResearchReport.find = origReportFind;
    ResearchReport.findOne = origReportFindOne;
    ResearchReport.deleteOne = origReportDeleteOne;
  }

  try {
    // 1. MongoDB connection configuration
    await test("MongoDB connection manager rejects missing URI safely", async () => {
      await assert.rejects(
        () => connectDatabase(""),
        (e) => e.code === "DATABASE_NOT_CONFIGURED"
      );
    });

    // 2. Disconnected health status
    await test("Health endpoint accurately reports degraded when DB is disconnected", async () => {
      setDbConnectedMock(false);
      const status = getDatabaseStatus();
      assert.strictEqual(status.connected, false);

      const { server, baseUrl } = await startServer();
      try {
        const res = await fetch(`${baseUrl}/api/v1/health`);
        assert.strictEqual(res.status, 200);
        const body = await res.json();
        assert.strictEqual(body.status, "degraded");
        assert.strictEqual(body.database.connected, false);
      } finally {
        server.close();
        restoreAllMocks();
      }
    });

    // 3. Password hashing & verification
    await test("Password hashing uses salted bcryptjs hash and verifies accurately", async () => {
      const hash = await hashPassword("ResearchPass99");
      assert.notStrictEqual(hash, "ResearchPass99");
      assert.ok(hash.startsWith("$2"));
      assert.strictEqual(await verifyPassword("ResearchPass99", hash), true);
      assert.strictEqual(await verifyPassword("WrongPassword", hash), false);
    });

    // 4. Registration success & passwordHash omission
    await test("POST /api/v1/auth/register creates user with normalized email, hashed password, and JWT", async () => {
      setDbConnectedMock(true);
      let capturedCreateArg = null;
      const userId = new mongoose.Types.ObjectId();

      User.findOne = () => mockQueryChain(null);
      User.create = async (doc) => {
        capturedCreateArg = doc;
        return {
          _id: userId,
          name: doc.name,
          email: doc.email,
          passwordHash: doc.passwordHash,
          createdAt: new Date()
        };
      };

      const { server, baseUrl } = await startServer();
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Ada Lovelace",
            email: "  ADA@Example.COM ",
            password: "Password123"
          })
        });
        assert.strictEqual(res.status, 201);
        const body = await res.json();
        assert.strictEqual(body.success, true);
        assert.strictEqual(body.data.user.email, "ada@example.com");
        assert.strictEqual(body.data.user.passwordHash, undefined);
        assert.ok(body.data.token);
        assert.notStrictEqual(capturedCreateArg.passwordHash, "Password123");
      } finally {
        server.close();
        restoreAllMocks();
      }
    });

    // 5. Duplicate registration rejection
    await test("POST /api/v1/auth/register rejects duplicate email with 409 DUPLICATE_EMAIL", async () => {
      setDbConnectedMock(true);
      User.findOne = () => mockQueryChain({ _id: new mongoose.Types.ObjectId(), email: "ada@example.com" });

      const { server, baseUrl } = await startServer();
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Ada Two",
            email: "ada@example.com",
            password: "Password123"
          })
        });
        assert.strictEqual(res.status, 409);
        const body = await res.json();
        assert.strictEqual(body.code, "DUPLICATE_EMAIL");
      } finally {
        server.close();
        restoreAllMocks();
      }
    });

    // 6. Login success & incorrect password rejection
    await test("POST /api/v1/auth/login succeeds with valid credentials and rejects wrong password", async () => {
      setDbConnectedMock(true);
      const userId = new mongoose.Types.ObjectId();
      const hashed = await hashPassword("ValidPass2026");

      User.findOne = () =>
        mockQueryChain({
          _id: userId,
          name: "Ada Lovelace",
          email: "ada@example.com",
          passwordHash: hashed,
          createdAt: new Date()
        });

      const { server, baseUrl } = await startServer();
      try {
        const okRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "ada@example.com", password: "ValidPass2026" })
        });
        assert.strictEqual(okRes.status, 200);
        const okBody = await okRes.json();
        assert.ok(okBody.data.token);
        assert.strictEqual(okBody.data.user.passwordHash, undefined);

        const badRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "ada@example.com", password: "WrongPassword99" })
        });
        assert.strictEqual(badRes.status, 401);
        const badBody = await badRes.json();
        assert.strictEqual(badBody.code, "INVALID_CREDENTIALS");
      } finally {
        server.close();
        restoreAllMocks();
      }
    });

    // 7. Invalid & expired JWT rejection + protected /me access
    await test("JWT middleware rejects invalid/expired tokens and allows valid user on /auth/me", async () => {
      setDbConnectedMock(true);
      const userId = new mongoose.Types.ObjectId();
      User.findById = () =>
        mockQueryChain({
          _id: userId,
          name: "Ada Lovelace",
          email: "ada@example.com",
          createdAt: new Date(),
          updatedAt: new Date()
        });

      const validToken = signAccessToken({ _id: userId, email: "ada@example.com", name: "Ada Lovelace" });
      const expiredToken = jwt.sign(
        { sub: String(userId), email: "ada@example.com" },
        process.env.JWT_SECRET,
        { expiresIn: -10, issuer: "uncover-api" }
      );

      assert.throws(() => verifyAccessToken("not.a.token"), (e) => e.code === "INVALID_TOKEN");
      assert.throws(() => verifyAccessToken(expiredToken), (e) => e.code === "TOKEN_EXPIRED");

      const { server, baseUrl } = await startServer();
      try {
        const unauth = await fetch(`${baseUrl}/api/v1/auth/me`);
        assert.strictEqual(unauth.status, 401);

        const badTok = await fetch(`${baseUrl}/api/v1/auth/me`, {
          headers: { Authorization: "Bearer invalid.jwt.value" }
        });
        assert.strictEqual(badTok.status, 401);
        assert.strictEqual((await badTok.json()).code, "INVALID_TOKEN");

        const expTok = await fetch(`${baseUrl}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${expiredToken}` }
        });
        assert.strictEqual(expTok.status, 401);
        assert.strictEqual((await expTok.json()).code, "TOKEN_EXPIRED");

        const ok = await fetch(`${baseUrl}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${validToken}` }
        });
        assert.strictEqual(ok.status, 200);
        const okBody = await ok.json();
        assert.strictEqual(okBody.data.user.email, "ada@example.com");
      } finally {
        server.close();
        restoreAllMocks();
      }
    });

    // 8. Protected research route rejects unauthenticated calls & persists completed research
    await test("POST /api/v1/research requires auth and persists history + report on completion", async () => {
      setDbConnectedMock(true);
      const userId = new mongoose.Types.ObjectId();
      const historyId = new mongoose.Types.ObjectId();
      const reportId = new mongoose.Types.ObjectId();

      User.findById = () =>
        mockQueryChain({ _id: userId, name: "Researcher", email: "res@example.com" });

      let savedHistoryDoc = null;
      let savedReportDoc = null;

      ResearchHistory.create = async (doc) => {
        savedHistoryDoc = { ...doc, _id: historyId, save: async () => {} };
        return savedHistoryDoc;
      };
      ResearchReport.create = async (doc) => {
        savedReportDoc = { ...doc, _id: reportId };
        return savedReportDoc;
      };

      const origFetch = global.fetch;
      const origTavily = process.env.TAVILY_API_KEY;
      const origGemini = process.env.GEMINI_API_KEY;
      process.env.TAVILY_API_KEY = "tvly-test-key";
      process.env.GEMINI_API_KEY = "gem-test-key";

      global.fetch = async (url, init) => {
        const target = String(url);
        if (target.startsWith("http://127.0.0.1")) return origFetch(url, init);
        if (target.includes("tavily.com")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              images: ["https://iea.org/chart.png"],
              results: [{ title: "IEA 2024", url: "https://iea.org/2024", content: "2 TW solar", score: 0.95 }]
            })
          };
        }
        if (target.includes("generativelanguage.googleapis.com")) {
          const sys = JSON.parse(init.body).systemInstruction?.parts?.[0]?.text || "";
          let payload = { dossierTitle: "Solar 2024", executiveSummary: "Summary", keyFindings: ["2 TW"], limitations: ["Snippet scope"], conclusion: "Verified." };
          if (sys.includes("Research Agent")) payload = { claims: [{ id: "clm_1", statement: "Solar passed 2 TW.", sourceReferences: ["src_1"] }] };
          else if (sys.includes("Fact-Checker")) payload = { claims: [{ id: "clm_1", statement: "Solar passed 2 TW.", status: "VERIFIED", confidenceScore: 0.95, rationale: "IEA confirms", supportingSources: ["src_1"] }] };
          else if (sys.includes("Conflict Analyst")) payload = { conflicts: [], consensusRating: "HIGH_CONSENSUS" };
          return {
            ok: true,
            status: 200,
            json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] })
          };
        }
        return origFetch(url, init);
      };

      const token = signAccessToken({ _id: userId, email: "res@example.com", name: "Researcher" });
      const { server, baseUrl } = await startServer();

      try {
        const unauthRes = await fetch(`${baseUrl}/api/v1/research`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: "Did solar pass 2 TW?", step: "all" })
        });
        assert.strictEqual(unauthRes.status, 401);

        const okRes = await fetch(`${baseUrl}/api/v1/research`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ query: "Did solar pass 2 TW?", step: "all" })
        });
        assert.strictEqual(okRes.status, 200);
        const body = await okRes.json();
        assert.strictEqual(body.persistence.persisted, true);
        assert.strictEqual(body.persistence.historyId, String(historyId));
        assert.strictEqual(body.persistence.reportId, String(reportId));
        assert.strictEqual(String(savedHistoryDoc.userId), String(userId));
        assert.strictEqual(String(savedReportDoc.userId), String(userId));
        assert.strictEqual(savedReportDoc.claims[0].status, "VERIFIED");
      } finally {
        server.close();
        global.fetch = origFetch;
        if (origTavily !== undefined) process.env.TAVILY_API_KEY = origTavily;
        else delete process.env.TAVILY_API_KEY;
        if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
        else delete process.env.GEMINI_API_KEY;
        restoreAllMocks();
      }
    });

    // 9. User ownership enforcement, invalid ObjectId, and DB failure handling
    await test("History/Report endpoints enforce strict userId ownership, reject invalid ObjectId, and handle DB outage", async () => {
      setDbConnectedMock(true);
      const userA = new mongoose.Types.ObjectId();
      const userB = new mongoose.Types.ObjectId();
      const targetId = new mongoose.Types.ObjectId();

      const records = [
        { _id: targetId, userId: userA, query: "User A private query", status: "COMPLETED" }
      ];

      User.findById = (id) =>
        mockQueryChain({ _id: id, name: "User", email: "user@example.com" });

      ResearchHistory.findOne = (filter) => {
        const match = records.find(
          (r) => String(r._id) === String(filter._id) && String(r.userId) === String(filter.userId)
        );
        return mockQueryChain(match || null);
      };

      ResearchReport.findOne = (filter) => {
        const match = records.find(
          (r) => String(r._id) === String(filter.$or[0]._id) && String(r.userId) === String(filter.userId)
        );
        return mockQueryChain(match || null);
      };

      ResearchHistory.findOneAndDelete = async (filter) => {
        const idx = records.findIndex(
          (r) => String(r._id) === String(filter._id) && String(r.userId) === String(filter.userId)
        );
        if (idx === -1) return null;
        return records[idx];
      };
      ResearchReport.deleteOne = async () => ({ deletedCount: 1 });

      const tokenA = signAccessToken({ _id: userA, email: "a@example.com", name: "User A" });
      const tokenB = signAccessToken({ _id: userB, email: "b@example.com", name: "User B" });
      const { server, baseUrl } = await startServer();

      try {
        // Invalid ObjectId
        const badIdRes = await fetch(`${baseUrl}/api/v1/research/history/not-an-object-id`, {
          headers: { Authorization: `Bearer ${tokenA}` }
        });
        assert.strictEqual(badIdRes.status, 400);
        assert.strictEqual((await badIdRes.json()).code, "INVALID_ID");

        // User B cannot access User A's history or report
        const crossHistoryRes = await fetch(`${baseUrl}/api/v1/research/history/${targetId}`, {
          headers: { Authorization: `Bearer ${tokenB}` }
        });
        assert.strictEqual(crossHistoryRes.status, 404);

        const crossReportRes = await fetch(`${baseUrl}/api/v1/reports/${targetId}`, {
          headers: { Authorization: `Bearer ${tokenB}` }
        });
        assert.strictEqual(crossReportRes.status, 404);

        // User A can access & delete own record
        const ownRes = await fetch(`${baseUrl}/api/v1/research/history/${targetId}`, {
          headers: { Authorization: `Bearer ${tokenA}` }
        });
        assert.strictEqual(ownRes.status, 200);

        const delRes = await fetch(`${baseUrl}/api/v1/research/history/${targetId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${tokenA}` }
        });
        assert.strictEqual(delRes.status, 200);

        // Database outage returns 503 DATABASE_UNAVAILABLE
        setDbConnectedMock(false);
        const dbDownRes = await fetch(`${baseUrl}/api/v1/reports`, {
          headers: { Authorization: `Bearer ${tokenA}` }
        });
        assert.strictEqual(dbDownRes.status, 503);
        assert.strictEqual((await dbDownRes.json()).code, "DATABASE_UNAVAILABLE");
      } finally {
        server.close();
        restoreAllMocks();
      }
    });
  } finally {
    restoreAllMocks();
    if (origJwtSecret !== undefined) process.env.JWT_SECRET = origJwtSecret;
    else delete process.env.JWT_SECRET;
    if (origJwtExpires !== undefined) process.env.JWT_EXPIRES_IN = origJwtExpires;
    else delete process.env.JWT_EXPIRES_IN;
  }

  console.log("\n=================================================");
  console.log(`  AUTH & DB TEST RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) process.exit(1);
}

runAuthAndDbTests();
