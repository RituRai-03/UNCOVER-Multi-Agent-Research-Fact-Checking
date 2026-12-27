/**
 * UNCOVER - Report Data Normalizer
 * Maps both MongoDB ResearchReport documents and live/demo pipeline outputs
 * into a unified structure without fabricating scores, dates, or conflicts.
 */

export const CLAIM_STATUS_META = {
  VERIFIED: {
    key: 'VERIFIED',
    label: 'Supported',
    pillClass: 'status-verified'
  },
  PARTIALLY_VERIFIED: {
    key: 'PARTIALLY_VERIFIED',
    label: 'Partially supported',
    pillClass: 'status-partial'
  },
  DISPUTED: {
    key: 'DISPUTED',
    label: 'Contradicted',
    pillClass: 'status-disputed'
  },
  UNVERIFIED: {
    key: 'UNVERIFIED',
    label: 'Insufficient evidence',
    pillClass: 'status-unverified'
  }
};

export function normalizeClaimStatus(rawStatus) {
  const clean = String(rawStatus || 'UNVERIFIED').toUpperCase().replace(/\s+/g, '_');
  if (CLAIM_STATUS_META[clean]) return clean;
  if (clean.includes('PARTIAL')) return 'PARTIALLY_VERIFIED';
  if (clean === 'SUPPORTED') return 'VERIFIED';
  if (clean === 'CONTRADICTED') return 'DISPUTED';
  return 'UNVERIFIED';
}

export function normalizeReportRecord(raw) {
  if (!raw) return null;

  // Case 1: MongoDB ResearchReport schema
  if (raw.reportMetadata || Array.isArray(raw.claims)) {
    const claims = (raw.claims || []).map((c, idx) => ({
      id: c.id || `clm_${idx + 1}`,
      statement: c.statement || '',
      status: normalizeClaimStatus(c.status),
      confidenceScore: typeof c.confidenceScore === 'number' ? c.confidenceScore : null,
      rationale: c.rationale || '',
      supportingSources: Array.isArray(c.supportingSources) ? c.supportingSources : [],
      contradictingSources: Array.isArray(c.contradictingSources) ? c.contradictingSources : [],
      evidenceQuotes: Array.isArray(c.evidenceQuotes) ? c.evidenceQuotes : []
    }));

    const sources = Array.isArray(raw.sources) ? raw.sources : [];
    const conflicts = Array.isArray(raw.conflicts) ? raw.conflicts : [];
    const compiledStats = raw.reportMetadata?.compiledStats || computeClaimCounts(claims, sources, conflicts);

    return {
      id: raw._id || raw.id || null,
      historyId: raw.historyId || null,
      isDemo: Boolean(raw.isDemo),
      title: raw.title || raw.query,
      query: raw.query,
      category: raw.category || 'Live Investigation',
      status: raw.status || 'COMPLETED',
      createdAt: raw.createdAt || null,
      depth: raw.reportMetadata?.depth || 'standard',
      aiModel: raw.reportMetadata?.aiModel || null,
      executionTimeMs: raw.reportMetadata?.executionTimeMs || null,
      executiveSummary: raw.executiveSummary || '',
      keyFindings: Array.isArray(raw.keyFindings) ? raw.keyFindings : [],
      claims,
      sources,
      conflicts,
      topicImages: Array.isArray(raw.topicImages) ? raw.topicImages : [],
      limitations: Array.isArray(raw.limitations) ? raw.limitations : [],
      conclusion: raw.conclusion || '',
      consensusRating: raw.consensusRating || null,
      partialWarning: raw.partialWarning || null,
      stats: compiledStats
    };
  }

  // Case 2: Live/Demo Multi-Agent Pipeline Dossier
  const reportGen = raw.reportGeneratorAgent || {};
  const factCheck = raw.factCheckerAgent || {};
  const conflictAn = raw.conflictAnalystAgent || {};
  const researchAg = raw.researchAgent || {};

  const claims = (factCheck.claims || []).map((c, idx) => ({
    id: c.id || `clm_${idx + 1}`,
    statement: c.statement || '',
    status: normalizeClaimStatus(c.status),
    confidenceScore: typeof c.confidenceScore === 'number' ? c.confidenceScore : null,
    rationale: c.rationale || '',
    supportingSources: Array.isArray(c.supportingSources) ? c.supportingSources : [],
    contradictingSources: Array.isArray(c.contradictingSources) ? c.contradictingSources : [],
    evidenceQuotes: Array.isArray(c.evidenceQuotes) ? c.evidenceQuotes : []
  }));

  const sources = researchAg.sources || reportGen.sources || [];
  const conflicts = conflictAn.conflicts || reportGen.conflicts || [];
  const stats = raw.stats || reportGen.compiledStats || computeClaimCounts(claims, sources, conflicts);

  return {
    id: raw.persistence?.reportId || raw.id || null,
    historyId: raw.persistence?.historyId || null,
    isDemo: Boolean(raw.isDemo),
    disclaimer: raw.disclaimer || null,
    title: raw.title || reportGen.dossierTitle || raw.query,
    query: raw.query,
    category: raw.category || (raw.isDemo ? 'Demo Benchmark' : 'Live Investigation'),
    status: reportGen.partialWarning ? 'PARTIAL' : 'COMPLETED',
    createdAt: raw.createdAt || reportGen.generatedAt || null,
    depth: researchAg.depthLevel || 'standard',
    aiModel: null,
    executionTimeMs: raw.executionTimeMs || null,
    executiveSummary: reportGen.executiveSummary || '',
    keyFindings: Array.isArray(reportGen.keyFindings) ? reportGen.keyFindings : [],
    claims,
    sources,
    conflicts,
    topicImages: raw.topicImages || researchAg.topicImages || reportGen.topicImages || [],
    limitations: Array.isArray(reportGen.limitations) ? reportGen.limitations : [],
    conclusion: reportGen.conclusion || '',
    consensusRating: conflictAn.consensusRating || null,
    partialWarning: reportGen.partialWarning || null,
    stats
  };
}

function computeClaimCounts(claims, sources, conflicts) {
  return {
    sourcesCount: sources.length,
    claimsTotal: claims.length,
    verifiedCount: claims.filter((c) => c.status === 'VERIFIED').length,
    partiallyCount: claims.filter((c) => c.status === 'PARTIALLY_VERIFIED').length,
    disputedCount: claims.filter((c) => c.status === 'DISPUTED').length,
    unverifiedCount: claims.filter((c) => c.status === 'UNVERIFIED').length,
    conflictsCount: conflicts.length,
    confidenceScore: null
  };
}

export function buildReportMarkdown(report) {
  if (!report) return '';
  const lines = [
    `# ${report.title}`,
    `**Query:** ${report.query}`,
    report.createdAt ? `**Generated:** ${new Date(report.createdAt).toLocaleString()}` : '',
    '',
    '## Executive Summary',
    report.executiveSummary || 'Unavailable.',
    '',
    '## Key Findings',
    ...(report.keyFindings || []).map((f) => `- ${f}`),
    '',
    '## Claim Verification',
    ...(report.claims || []).map(
      (c, i) => `${i + 1}. **[${CLAIM_STATUS_META[c.status]?.label || c.status}]** ${c.statement}\n   - ${c.rationale}`
    ),
    '',
    '## Conclusion',
    report.conclusion || 'Unavailable.',
    '',
    '## Limitations',
    ...(report.limitations || []).map((l) => `- ${l}`),
    '',
    '## Sources',
    ...(report.sources || []).map((s, i) => `${s.citationKey || `[${i + 1}]`} ${s.title} (${s.publisher}) — ${s.url}`)
  ];
  return lines.filter((line) => line !== undefined).join('\n');
}
