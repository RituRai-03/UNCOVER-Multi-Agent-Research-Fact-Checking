/**
 * UNCOVER - AI Pipeline & Four Agents Compatibility Suite
 * Verifies preserved agent contracts, Tavily/Gemini error/retry/JSON recovery,
 * strict 4-status enforcement, partial preservation, and full mocked end-to-end execution.
 */

const assert = require("assert");
const { executeLivePipeline, agents } = require("../src/services/pipeline");
const { searchTavily } = require("../src/services/tavily");
const { callGemini, parseGeminiJson } = require("../src/services/gemini");
const { createApp } = require("../src/app");

async function runCompatibilityTests() {
  console.log("=================================================");
  console.log("  RUNNING UNCOVER AI COMPATIBILITY TEST SUITE");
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

  // 1. All 4 Agents Preserved
  await test("All four AI agents are exported with standard execute() signatures", async () => {
    assert.strictEqual(agents.researchAgent.agentId, "agent_research");
    assert.strictEqual(agents.factCheckerAgent.agentId, "agent_factchecker");
    assert.strictEqual(agents.conflictAnalystAgent.agentId, "agent_conflict");
    assert.strictEqual(agents.reportGeneratorAgent.agentId, "agent_report");
    for (const agent of Object.values(agents)) {
      assert.strictEqual(typeof agent.execute, "function");
    }
  });

  // 2. JSON recovery helper
  await test("parseGeminiJson recovers valid JSON wrapped in markdown fences or prose", async () => {
    const raw = "Here is the result:\n```json\n{\"claims\":[{\"id\":\"clm_1\",\"statement\":\"Test\"}]}\n```\nDone.";
    const parsed = parseGeminiJson(raw);
    assert.strictEqual(parsed.claims.length, 1);
    assert.strictEqual(parsed.claims[0].id, "clm_1");
  });

  // 3. Key & Empty validation parity
  await test("Pipeline rejects missing keys and invalid steps consistently", async () => {
    await assert.rejects(
      () => executeLivePipeline("research", "Test", "standard", {}, { tavilyKey: "", geminiKey: "g" }),
      (e) => e.code === "MISSING_TAVILY_KEY"
    );
    await assert.rejects(
      () => executeLivePipeline("research", "Test", "standard", {}, { tavilyKey: "t", geminiKey: "" }),
      (e) => e.code === "MISSING_GEMINI_KEY"
    );
    await assert.rejects(
      () => executeLivePipeline("bad_step", "Test", "standard", {}, { tavilyKey: "t", geminiKey: "g" }),
      (e) => e.code === "UNSUPPORTED_STEP"
    );
  });

  // 4. Tavily normalization, topicImages, and empty-result graceful return
  await test("Tavily search extracts topicImages, filters bad URLs, and handles empty results gracefully", async () => {
    const origFetch = global.fetch;
    global.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        images: ["https://cdn.example.com/chart.png", "invalid-img-url"],
        results: [
          {
            title: "IEA Report",
            url: "https://www.iea.org/reports/solar",
            content: "Solar capacity passed 2 TW.",
            score: 0.94,
            published_date: "2024-10-01"
          },
          {
            title: "Bad URL",
            url: "ftp://invalid",
            content: "Ignored"
          }
        ]
      })
    });

    try {
      const sources = await searchTavily("solar 2024", { apiKey: "tvly-test", depth: "standard" });
      assert.strictEqual(sources.length, 1);
      assert.strictEqual(sources[0].publisher, "iea.org");
      assert.strictEqual(sources[0].citationKey, "[1]");
      assert.strictEqual(sources.topicImages.length, 1);
      assert.strictEqual(sources.topicImages[0].url, "https://cdn.example.com/chart.png");
    } finally {
      global.fetch = origFetch;
    }

    // Empty search test
    global.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ results: [], images: [] })
    });
    try {
      const emptyRes = await executeLivePipeline("research", "nonexistent topic query", "standard", {}, {
        tavilyKey: "tvly-test",
        geminiKey: "gem-test"
      });
      assert.strictEqual(emptyRes.isEmptyResult, true);
      assert.strictEqual(emptyRes.status, "EMPTY_RESULTS");
      assert.strictEqual(emptyRes.sources.length, 0);
    } finally {
      global.fetch = origFetch;
    }
  });

  // 5. Gemini 503 Retry & Partial Recovery
  await test("Gemini retries on 503 and Conflict/Report agents preserve partial evidence on transient outage", async () => {
    const origFetch = global.fetch;
    let attempts = 0;

    global.fetch = async () => {
      attempts++;
      if (attempts === 1) {
        return {
          ok: false,
          status: 503,
          statusText: "Service Unavailable",
          text: async () => JSON.stringify({ error: { message: "Model overloaded" } })
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ ok: true }) }] } }]
        })
      };
    };

    try {
      const ok = await callGemini("prompt", "sys", { apiKey: "gem-test", maxAttempts: 2 });
      assert.strictEqual(ok.ok, true);
      assert.strictEqual(attempts, 2);
    } finally {
      global.fetch = origFetch;
    }

    // Total 503 outage in conflict step should gracefully preserve prior evidence
    global.fetch = async () => ({
      ok: false,
      status: 503,
      statusText: "Unavailable",
      text: async () => JSON.stringify({ error: { message: "Persistent outage" } })
    });

    try {
      const conflictOut = await executeLivePipeline(
        "conflict",
        "solar milestone",
        "standard",
        {
          researchOutput: { sources: [{ id: "src_1", publisher: "iea.org", snippet: "2 TW" }] },
          factCheckerOutput: { claims: [{ id: "clm_1", statement: "Claim", status: "DISPUTED" }] }
        },
        { tavilyKey: "tvly-test", geminiKey: "gem-test" }
      );
      assert.strictEqual(conflictOut.status, "COMPLETED");
      assert.ok(conflictOut.partialWarning.includes("503"));
      assert.strictEqual(conflictOut.consensusRating, "MODERATE_DISPUTES");
    } finally {
      global.fetch = origFetch;
    }
  });

  // 6. Full End-to-End 4-Agent Pipeline + Express POST /api/v1/research Compatibility (Mocked)
  await test("End-to-end POST /api/v1/research executes all 4 agents via Express route with full dossier shape", async () => {
    const origFetch = global.fetch;
    const origTavily = process.env.TAVILY_API_KEY;
    const origGemini = process.env.GEMINI_API_KEY;
    process.env.TAVILY_API_KEY = "tvly-mock-key";
    process.env.GEMINI_API_KEY = "gem-mock-key";

    let appServer;
    global.fetch = async (url, init) => {
      const target = String(url);
      if (target.startsWith("http://127.0.0.1")) {
        return origFetch(url, init);
      }
      if (target.includes("tavily.com")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            images: ["https://iea.org/img.png"],
            results: [
              { title: "IEA 2024", url: "https://iea.org/2024", content: "Solar exceeded 2 TW.", score: 0.96 }
            ]
          })
        };
      }
      if (target.includes("generativelanguage.googleapis.com")) {
        const body = JSON.parse(init.body);
        const sys = body.systemInstruction?.parts?.[0]?.text || "";
        let payload;
        if (sys.includes("Research Agent")) {
          payload = { claims: [{ id: "clm_1", statement: "Solar exceeded 2 TW in 2024.", sourceReferences: ["src_1"] }] };
        } else if (sys.includes("Fact-Checker Agent")) {
          payload = {
            claims: [
              {
                id: "clm_1",
                statement: "Solar exceeded 2 TW in 2024.",
                status: "invalid_status_coerced",
                confidenceScore: 0.92,
                rationale: "Confirmed by IEA.",
                supportingSources: ["src_1"],
                contradictingSources: [],
                evidenceQuotes: [{ sourceId: "src_1", quote: "Solar exceeded 2 TW." }]
              }
            ]
          };
        } else if (sys.includes("Conflict Analyst Agent")) {
          payload = { conflicts: [], consensusRating: "HIGH_CONSENSUS" };
        } else {
          payload = {
            dossierTitle: "Solar 2024 Assessment",
            executiveSummary: "Global solar crossed 2 TW.",
            keyFindings: ["Solar exceeded 2 TW in 2024."],
            limitations: ["Web snippets only."],
            conclusion: "Confirmed."
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }]
          })
        };
      }
      return origFetch(url, init);
    };

    try {
      const app = createApp({
        authMiddleware: (req, _res, next) => {
          req.user = { id: "507f1f77bcf86cd799439011", name: "Test User", email: "test@uncover.dev" };
          next();
        }
      });
      const started = await new Promise((resolve) => {
        const s = app.listen(0, "127.0.0.1", () => resolve({ s, port: s.address().port }));
      });
      appServer = started.s;

      const res = await fetch(`http://127.0.0.1:${started.port}/api/v1/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Did solar pass 2 TW in 2024?", depth: "standard", step: "all" })
      });

      assert.strictEqual(res.status, 200);
      const body = await res.json();
      assert.strictEqual(body.success, true);
      assert.strictEqual(body.data.researchAgent.sources.length, 1);
      // Verify invalid status was coerced to UNVERIFIED per strict contract
      assert.strictEqual(body.data.factCheckerAgent.claims[0].status, "UNVERIFIED");
      assert.strictEqual(body.data.conflictAnalystAgent.consensusRating, "HIGH_CONSENSUS");
      assert.strictEqual(body.data.reportGeneratorAgent.dossierTitle, "Solar 2024 Assessment");
      assert.strictEqual(body.data.finalDossier.isDemo, false);
    } finally {
      if (appServer) appServer.close();
      global.fetch = origFetch;
      if (origTavily !== undefined) process.env.TAVILY_API_KEY = origTavily;
      else delete process.env.TAVILY_API_KEY;
      if (origGemini !== undefined) process.env.GEMINI_API_KEY = origGemini;
      else delete process.env.GEMINI_API_KEY;
    }
  });

  console.log("\n=================================================");
  console.log(`  AI COMPATIBILITY RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) process.exit(1);
}

runCompatibilityTests();
