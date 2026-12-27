/**
 * UNCOVER - Google Gemini API Integration (Server)
 * Preserves structured reasoning prompts, 4-status enforcement, retries, and JSON recovery.
 */

const { getConfig } = require("../config/env");

/**
 * Parse JSON cleanly even if wrapped in prose or markdown fences
 */
function parseGeminiJson(rawText) {
  const cleaned = String(rawText || "").replace(/```json\n?|\n?```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (firstErr) {
    const startIdx = cleaned.indexOf("{");
    const endIdx = cleaned.lastIndexOf("}");
    if (startIdx >= 0 && endIdx > startIdx) {
      const slice = cleaned.slice(startIdx, endIdx + 1);
      return JSON.parse(slice);
    }
    throw firstErr;
  }
}

/**
 * Call Gemini API with structured JSON output enforcement & transient retry
 */
async function callGemini(userPrompt, systemInstruction, options = {}) {
  const cfg = getConfig();
  const {
    apiKey,
    model = cfg.ai.model,
    temperature = cfg.ai.temperature || 0.2,
    timeoutMs = cfg.ai.timeoutMs || 24000,
    maxAttempts = 3,
    signal: externalSignal = null
  } = options;

  if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
    const error = new Error("Gemini API key is missing or not configured.");
    error.code = "MISSING_GEMINI_KEY";
    error.status = 500;
    throw error;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }]
      }
    ],
    generationConfig: {
      temperature,
      responseMimeType: "application/json"
    }
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (externalSignal && externalSignal.aborted) {
      const cancelErr = new Error("AI request cancelled by client.");
      cancelErr.code = "REQUEST_CANCELLED";
      cancelErr.status = 499;
      throw cancelErr;
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          errorData = { message: errorText };
        }

        const errMessage = errorData.error ? errorData.error.message : response.statusText;
        const err = new Error(`Gemini API error (${response.status}): ${errMessage}`);
        err.status = response.status;

        if (response.status === 400 && errMessage.includes("API key not valid")) {
          err.code = "INVALID_GEMINI_KEY";
          throw err;
        } else if (response.status === 429) {
          err.code = "GEMINI_RATE_LIMITED";
        } else if (response.status === 503) {
          err.code = "GEMINI_UNAVAILABLE";
        }

        const isTransient =
          response.status === 429 ||
          response.status === 502 ||
          response.status === 503 ||
          response.status === 504;

        if (isTransient && attempt < maxAttempts) {
          lastError = err;
          const backoffMs = 650 * attempt + Math.floor(Math.random() * 250);
          await new Promise((r) => setTimeout(r, backoffMs));
          continue;
        }

        throw err;
      }

      const data = await response.json();
      const candidate = data.candidates && data.candidates[0];
      if (!candidate) {
        const finishReason = data.promptFeedback ? JSON.stringify(data.promptFeedback) : "No candidate returned";
        throw new Error(`Gemini returned empty candidate. Feedback: ${finishReason}`);
      }

      if (candidate.finishReason === "SAFETY") {
        const safetyErr = new Error("Gemini request was blocked by safety filters.");
        safetyErr.code = "GEMINI_SAFETY_BLOCKED";
        throw safetyErr;
      }

      const rawText =
        candidate.content &&
        candidate.content.parts &&
        candidate.content.parts[0] &&
        candidate.content.parts[0].text;

      if (!rawText) {
        throw new Error("Gemini returned empty content text.");
      }

      try {
        return parseGeminiJson(rawText);
      } catch (parseErr) {
        const pErr = new Error(`Invalid JSON returned by Gemini: ${parseErr.message}`);
        pErr.code = "GEMINI_INVALID_JSON";
        if (attempt < maxAttempts) {
          lastError = pErr;
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        throw pErr;
      }
    } catch (error) {
      clearTimeout(timeoutId);
      if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);

      if (externalSignal && externalSignal.aborted) {
        const cancelErr = new Error("AI request cancelled by client.");
        cancelErr.code = "REQUEST_CANCELLED";
        cancelErr.status = 499;
        throw cancelErr;
      }

      if (error.name === "AbortError") {
        const timeoutErr = new Error(`Gemini API request timed out after ${Math.round(timeoutMs / 1000)} seconds.`);
        timeoutErr.code = "GEMINI_TIMEOUT";
        lastError = timeoutErr;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }
        throw timeoutErr;
      }

      if (attempt < maxAttempts && !error.code) {
        lastError = error;
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw error;
    }
  }

  throw lastError || new Error("Gemini request failed.");
}

/**
 * AGENT 1 HELPER: Extract testable factual claims from retrieved sources
 */
async function extractClaimsWithGemini(query, sources, options) {
  const systemInstruction = `You are the Research Agent for UNCOVER.
Read the real web sources and extract 3 to 5 discrete, testable factual claims regarding the research question.
Never invent claims not grounded in the snippets.
Return ONLY valid JSON:
{
  "claims": [
    {
      "id": "clm_1",
      "statement": "Concise, testable factual assertion",
      "sourceReferences": ["src_1", "src_2"]
    }
  ]
}`;

  const sourcesContext = sources
    .map((s) => `ID: ${s.id} | Publisher: ${s.publisher} | Title: ${s.title}\nSnippet: ${(s.snippet || "").slice(0, 650)}`)
    .join("\n---\n");

  const prompt = `Research Question: "${query}"\n\nWeb Evidence:\n${sourcesContext}\n\nExtract 3 to 5 distinct factual claims.`;

  const parsed = await callGemini(prompt, systemInstruction, options);
  const claims = Array.isArray(parsed.claims) ? parsed.claims : [];

  return claims.map((c, i) => ({
    id: c.id || `clm_${i + 1}`,
    statement: (c.statement && c.statement.trim()) || "Unspecified assertion.",
    sourceReferences: Array.isArray(c.sourceReferences) ? c.sourceReferences : []
  }));
}

/**
 * AGENT 2 HELPER: Rigorously verify claims against collected sources
 */
async function verifyClaimsWithGemini(query, claims, sources, options) {
  const systemInstruction = `You are the Fact-Checker Agent for UNCOVER.
Evaluate each claim strictly against the collected source snippets.
Assign ONLY one of:
- "VERIFIED"
- "PARTIALLY_VERIFIED"
- "DISPUTED"
- "UNVERIFIED"
Keep rationales concise (1-2 sentences). Include exact supporting or refuting quotes when present.
Return ONLY valid JSON:
{
  "claims": [
    {
      "id": "clm_1",
      "statement": "...",
      "status": "VERIFIED" | "PARTIALLY_VERIFIED" | "DISPUTED" | "UNVERIFIED",
      "confidenceScore": 0.90,
      "rationale": "Concise evidence-grounded rationale.",
      "supportingSources": ["src_1"],
      "contradictingSources": [],
      "evidenceQuotes": [{ "sourceId": "src_1", "quote": "exact quote" }]
    }
  ]
}`;

  const sourcesText = sources.map((s) => `[${s.id}] (${s.publisher}): "${(s.snippet || "").slice(0, 650)}"`).join("\n");
  const claimsText = claims.map((c) => `${c.id}: ${c.statement}`).join("\n");

  const prompt = `Question: "${query}"\n\nEvidence:\n${sourcesText}\n\nClaims:\n${claimsText}`;

  const parsed = await callGemini(prompt, systemInstruction, options);
  const rawClaims = Array.isArray(parsed.claims) ? parsed.claims : [];
  const allowedStatuses = ["VERIFIED", "PARTIALLY_VERIFIED", "DISPUTED", "UNVERIFIED"];

  return rawClaims.map((rc, idx) => {
    let status = (rc.status && rc.status.toUpperCase().replace(/\s+/g, "_")) || "UNVERIFIED";
    if (!allowedStatuses.includes(status)) {
      status = "UNVERIFIED";
    }
    const conf = typeof rc.confidenceScore === "number" ? Math.min(Math.max(rc.confidenceScore, 0.4), 0.99) : 0.85;

    return {
      id: rc.id || `clm_${idx + 1}`,
      statement: rc.statement || claims[idx]?.statement || "Unspecified claim",
      status,
      confidenceScore: parseFloat(conf.toFixed(2)),
      rationale: rc.rationale || "Evaluated against retrieved source snippets.",
      supportingSources: Array.isArray(rc.supportingSources) ? rc.supportingSources : [],
      contradictingSources: Array.isArray(rc.contradictingSources) ? rc.contradictingSources : [],
      evidenceQuotes: Array.isArray(rc.evidenceQuotes) ? rc.evidenceQuotes : []
    };
  });
}

/**
 * AGENT 3 HELPER: Detect and explain cross-source conflicts
 */
async function analyzeConflictsWithGemini(query, verifiedClaims, sources, options) {
  const systemInstruction = `You are the Conflict Analyst Agent for UNCOVER.
Identify genuine disagreements, differing statistics, timeframe mismatches, or methodological clashes across sources.
CRITICAL: Do NOT invent conflicts if sources agree; return an empty conflicts array when consensus holds.
Keep explanations concise.
Return ONLY valid JSON:
{
  "conflicts": [
    {
      "id": "conf_1",
      "topic": "Short topic",
      "severity": "LOW" | "MODERATE" | "HIGH",
      "description": "What specifically differs.",
      "sourceA": { "sourceId": "src_1", "name": "Publisher A", "position": "Concise position A" },
      "sourceB": { "sourceId": "src_2", "name": "Publisher B", "position": "Concise position B" },
      "explanation": "Why evidence diverges."
    }
  ],
  "consensusRating": "HIGH_CONSENSUS" | "MODERATE_DISPUTES" | "DEEPLY_CONTESTED"
}`;

  const sourcesSummary = sources.map((s) => `[${s.id}] ${s.publisher}: "${(s.snippet || "").slice(0, 450)}"`).join("\n");
  const claimsSummary = verifiedClaims.map((c) => `[${c.status}] ${c.statement}`).join("\n");

  const prompt = `Question: "${query}"\n\nSources:\n${sourcesSummary}\n\nClaims:\n${claimsSummary}`;

  const parsed = await callGemini(prompt, systemInstruction, options);
  const conflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];
  const validSeverities = ["LOW", "MODERATE", "HIGH"];

  const normalizedConflicts = conflicts.map((conf, idx) => ({
    id: conf.id || `conf_${idx + 1}`,
    topic: conf.topic || "Evidence Discrepancy",
    severity: validSeverities.includes(conf.severity) ? conf.severity : "MODERATE",
    description: conf.description || "Divergence noted across retrieved sources.",
    sourceA: conf.sourceA || { sourceId: "src_1", name: "Perspective A", position: "Supporting observation" },
    sourceB: conf.sourceB || { sourceId: "src_2", name: "Perspective B", position: "Contrasting observation" },
    explanation: conf.explanation || "Differences linked to scope, dates, or methodology."
  }));

  const consensusRating = parsed.consensusRating || (normalizedConflicts.length > 0 ? "MODERATE_DISPUTES" : "HIGH_CONSENSUS");

  return {
    conflicts: normalizedConflicts,
    consensusRating
  };
}

/**
 * AGENT 4 HELPER: Synthesize concise visual research paper dossier
 */
async function synthesizeReportWithGemini(query, researchData, factCheckerData, conflictData, options) {
  const systemInstruction = `You are the Report Generator Agent for UNCOVER.
Write a crisp, concise, bullet-driven research summary grounded strictly in the provided evidence.
Avoid long paragraphs or repetition.
Return ONLY valid JSON:
{
  "dossierTitle": "Concise Research Title",
  "executiveSummary": "2-3 crisp sentences summarizing the core verified takeaway.",
  "keyFindings": [
    "Short punchy bullet finding 1",
    "Short punchy bullet finding 2",
    "Short punchy bullet finding 3"
  ],
  "limitations": [
    "Short limitation 1",
    "Short limitation 2"
  ],
  "conclusion": "1-2 sentence direct, balanced conclusion."
}`;

  const prompt = `Question: "${query}"

Sources (${researchData.sources.length}):
${researchData.sources.map((s) => `- ${s.citationKey} ${s.title} (${s.publisher})`).join("\n")}

Claims:
${factCheckerData.claims.map((c) => `- [${c.status}] ${c.statement}`).join("\n")}

Conflicts (${(conflictData.conflicts || []).length}):
${(conflictData.conflicts || []).map((cf) => `- [${cf.severity}] ${cf.topic}: ${cf.explanation}`).join("\n")}`;

  const parsed = await callGemini(prompt, systemInstruction, options);

  return {
    dossierTitle: parsed.dossierTitle || `Investigation: ${query}`,
    executiveSummary: parsed.executiveSummary || "Synthesized from retrieved web evidence and multi-agent claim verification.",
    keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings.slice(0, 5) : [],
    limitations: Array.isArray(parsed.limitations)
      ? parsed.limitations.slice(0, 4)
      : ["Based on indexed web snippets returned during this search."],
    conclusion: parsed.conclusion || "Evidence verification complete."
  };
}

module.exports = {
  parseGeminiJson,
  callGemini,
  extractClaimsWithGemini,
  verifyClaimsWithGemini,
  analyzeConflictsWithGemini,
  synthesizeReportWithGemini
};
