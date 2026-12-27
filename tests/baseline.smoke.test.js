/**
 * UNCOVER - Phase 1 Migration Baseline Smoke Test
 * Verifies legacy application integrity, security exclusions (.gitignore),
 * deployment configuration validity, and backend/frontend module contracts
 * without modifying legacy public/ or functions/ files.
 */

import assert from "assert";
import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

async function runBaselineSmokeTests() {
  console.log("=================================================");
  console.log("  RUNNING UNCOVER PHASE 1 BASELINE SMOKE TESTS");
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

  await test("Legacy public/ and functions/ directories and critical files exist untouched", async () => {
    const requiredPaths = [
      "public/index.html",
      "public/workspace.html",
      "public/report.html",
      "public/history.html",
      "public/js/orchestrator.js",
      "public/js/apiClient.js",
      "public/js/demoData.js",
      "functions/index.js",
      "functions/server.js",
      "functions/config.js",
      "functions/services/pipeline.js",
      "functions/services/gemini.js",
      "functions/services/tavily.js"
    ];

    for (const rel of requiredPaths) {
      assert.ok(fs.existsSync(path.resolve(rel)), `Missing required baseline file: ${rel}`);
    }
  });

  await test("Deployment configs (vercel.json & firebase.json) remain valid JSON", async () => {
    const vercel = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
    const firebase = JSON.parse(fs.readFileSync("firebase.json", "utf8"));
    assert.ok(Array.isArray(vercel.rewrites), "vercel.json must contain rewrites array");
    assert.ok(firebase.hosting && firebase.functions, "firebase.json must preserve hosting and functions");
  });

  await test(".gitignore excludes env secrets and MERN build artifacts", async () => {
    const gi = fs.readFileSync(".gitignore", "utf8");
    const requiredRules = [
      ".env",
      "functions/.env",
      "server/.env",
      "client/.env",
      "server/node_modules/",
      "client/node_modules/",
      "client/dist/"
    ];
    for (const rule of requiredRules) {
      assert.ok(gi.includes(rule), `.gitignore missing required rule: ${rule}`);
    }
  });

  await test("Backend pipeline, Tavily, and Gemini modules export required contracts", async () => {
    const pipeline = require("../functions/services/pipeline.js");
    const tavily = require("../functions/services/tavily.js");
    const gemini = require("../functions/services/gemini.js");

    assert.strictEqual(typeof pipeline.executeLivePipeline, "function");
    assert.strictEqual(typeof tavily.searchTavily, "function");
    assert.strictEqual(typeof gemini.callGemini, "function");
    assert.strictEqual(typeof gemini.extractClaimsWithGemini, "function");
    assert.strictEqual(typeof gemini.verifyClaimsWithGemini, "function");
    assert.strictEqual(typeof gemini.analyzeConflictsWithGemini, "function");
    assert.strictEqual(typeof gemini.synthesizeReportWithGemini, "function");
  });

  await test("Frontend 4 agent modules and MultiAgentOrchestrator export expected classes", async () => {
    const { MultiAgentOrchestrator } = await import("../public/js/orchestrator.js");
    const { ResearchAgent } = await import("../public/js/agents/ResearchAgent.js");
    const { FactCheckerAgent } = await import("../public/js/agents/FactCheckerAgent.js");
    const { ConflictAnalystAgent } = await import("../public/js/agents/ConflictAnalystAgent.js");
    const { ReportGeneratorAgent } = await import("../public/js/agents/ReportGeneratorAgent.js");

    const orch = new MultiAgentOrchestrator();
    assert.ok(orch.agents.research instanceof ResearchAgent);
    assert.ok(orch.agents.factChecker instanceof FactCheckerAgent);
    assert.ok(orch.agents.conflictAnalyst instanceof ConflictAnalystAgent);
    assert.ok(orch.agents.reportGenerator instanceof ReportGeneratorAgent);
  });

  console.log("\n=================================================");
  console.log(`  BASELINE TEST RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runBaselineSmokeTests();
