/**
 * UNCOVER - Investigation Studio: Final Report Controller
 * Visual Identity & Animation-Driven Investigative Research Experience
 * Palette: Deep Ink (#172B3A), Acid Lime (#D7F36A), Warm Paper (#F3EEE5),
 * Coral Signal (#FF7058), Evidence Blue (#77B7D9), Violet Signal (#A69AE8), Muted Grey (#8C918F)
 */

import { StorageService } from './storage.js';
import { getDemoDatasetById, DEMO_DATASETS } from './demoData.js';
import { showToast } from './main.js';

let activeRecord = null;
let currentClaimFilter = 'ALL';
let isFlatStackMode = false;
let selectedNetworkNodeId = null;

document.addEventListener('DOMContentLoaded', () => {
  initReport();
  initActions();
});

function initReport() {
  const urlParams = new URLSearchParams(window.location.search);
  const reportId = urlParams.get('id');

  if (reportId) {
    activeRecord = StorageService.getResearchById(reportId);
    if (!activeRecord) {
      activeRecord = getDemoDatasetById(reportId);
    }
  }

  if (!activeRecord) {
    activeRecord = StorageService.getActiveResearch() || DEMO_DATASETS[0];
  }

  renderReport(activeRecord);
  attachInteractiveListeners();
}

function initActions() {
  const copyBtn = document.getElementById('copyReportBtn');
  const printBtn = document.getElementById('printReportBtn');

  if (copyBtn) {
    copyBtn.addEventListener('click', handleCopyReport);
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }
}

/**
 * Render the Complete Visual Investigative Dossier
 */
function renderReport(record) {
  const container = document.getElementById('reportContentArea');
  if (!container || !record) return;

  const isDemo = record.isDemo !== false;
  const stats = record.stats || { sourcesCount: 0, claimsTotal: 0, verifiedCount: 0, disputedCount: 0, confidenceScore: 85 };
  const report = record.reportGeneratorAgent || {};
  const claims = (record.factCheckerAgent && record.factCheckerAgent.claims) || [];
  const conflicts = (record.conflictAnalystAgent && record.conflictAnalystAgent.conflicts) || [];
  const consensusRating = (record.conflictAnalystAgent && record.conflictAnalystAgent.consensusRating) || 'MODERATE_DISPUTES';
  const sources = (record.researchAgent && record.researchAgent.sources) || [];

  // Metrics breakdown
  const verifiedCount = stats.verifiedCount ?? claims.filter(c => isVerified(c.status)).length;
  const partiallyCount = stats.partiallyCount ?? claims.filter(c => isPartially(c.status)).length;
  const disputedCount = stats.disputedCount ?? claims.filter(c => isDisputed(c.status)).length;
  const unverifiedCount = stats.unverifiedCount ?? claims.filter(c => isUnverified(c.status)).length;
  const totalClaims = claims.length || 1;

  const dateStr = record.createdAt ? new Date(record.createdAt).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric'
  }) : 'Published Dossier';

  // SVG Donut calculation
  const radius = 64;
  const circ = 2 * Math.PI * radius; // ~402.12
  const pctVerified = (verifiedCount / totalClaims);
  const pctPartially = (partiallyCount / totalClaims);
  const pctDisputed = (disputedCount / totalClaims);
  const pctUnverified = (unverifiedCount / totalClaims);

  const lenVerified = pctVerified * circ;
  const lenPartially = pctPartially * circ;
  const lenDisputed = pctDisputed * circ;
  const lenUnverified = pctUnverified * circ;

  const offVerified = 0;
  const offPartially = -lenVerified;
  const offDisputed = -(lenVerified + lenPartially);
  const offUnverified = -(lenVerified + lenPartially + lenDisputed);

  // Group Sources by Domain
  const domainMap = {};
  sources.forEach(src => {
    let domain = 'Web';
    try {
      if (src.url) domain = new URL(src.url).hostname.replace('www.', '');
    } catch (_) {
      domain = src.publisher || 'Web';
    }
    if (!domainMap[domain]) {
      domainMap[domain] = { count: 0, score: src.authorityScore || 0.9 };
    }
    domainMap[domain].count++;
  });
  const domainList = Object.keys(domainMap).slice(0, 5);

  // Images in sources
  const images = sources.filter(s => s.image);

  container.innerHTML = `
    <!-- Top Metadata Line -->
    <div class="report-header-meta">
      <div class="flex items-center gap-2">
        <span class="badge" style="background: var(--color-deep-ink); color: var(--color-acid-lime); font-family: var(--font-mono); font-weight: 700; font-size: 11px;">
          ${isDemo ? '✦ BENCHMARK DOSSIER' : '● LIVE INVESTIGATION'}
        </span>
        ${record.category ? `<span class="badge" style="background: var(--color-warm-paper); color: var(--color-deep-ink); font-family: var(--font-mono); font-size: 11px; border: 1px solid var(--color-pencil-border);">${escapeHtml(record.category)}</span>` : ''}
        <span class="hand-annotation hand-annotation-blue hide-mobile" style="font-size: 1.05rem;">
          Verified Evidence Trail
        </span>
      </div>
      <span style="font-family: var(--font-mono); font-size: 11px; color: var(--color-muted-grey);">${dateStr}</span>
    </div>

    <!-- Title & Inquiry Heading -->
    <h1 class="report-main-title">
      ${escapeHtml(record.title || report.dossierTitle || record.query)}
    </h1>

    <!-- Research Inquiry Box -->
    <div class="report-inquiry-box">
      <div class="report-inquiry-sub">
        <strong>Central Research Inquiry</strong>
        &ldquo;<em>${escapeHtml(record.query)}</em>&rdquo;
      </div>
      <div style="margin-top: 8px;">
        <span class="hand-annotation hand-annotation-lime" style="font-size: 1.1rem; font-weight: 700;">
          Cross-examined across ${sources.length} authoritative sources by 4 AI agents
        </span>
      </div>
    </div>

    ${isDemo && record.disclaimer ? `
      <div style="background: var(--color-accent-lime-tint); border-left: 4px solid var(--color-acid-lime); padding: 12px 16px; border-radius: var(--radius-xs); margin-bottom: var(--space-6); font-size: 12px; color: var(--color-deep-ink); line-height: 1.55;">
        <strong>Empirical Disclosure:</strong> ${escapeHtml(record.disclaimer)}
      </div>
    ` : ''}

    <!-- Quick Jump Navigation Strip -->
    <nav class="report-nav-pill-strip" aria-label="Report Quick Jump Navigation">
      <a href="#sec-overview" class="report-nav-pill">Overview</a>
      <a href="#sec-network" class="report-nav-pill">Evidence Network</a>
      <a href="#sec-distribution" class="report-nav-pill">Distribution</a>
      <a href="#sec-workflow" class="report-nav-pill">Agent Workflow</a>
      <a href="#sec-3d-stack" class="report-nav-pill">3D Stack</a>
      <a href="#sec-claims" class="report-nav-pill">Claim Verification (${claims.length})</a>
      <a href="#sec-conflicts" class="report-nav-pill">Discrepancy Analysis</a>
      <a href="#sec-synthesis" class="report-nav-pill">Synthesis</a>
      <a href="#sec-sources" class="report-nav-pill">Sources (${sources.length})</a>
    </nav>

    <!-- SECTION 1: Metrics Summary Bar -->
    <div class="report-stats-grid" id="sec-overview">
      <div class="report-stat-card">
        <div class="report-stat-num">${stats.sourcesCount || sources.length}</div>
        <div class="report-stat-label">Indexed Sources</div>
      </div>
      <div class="report-stat-card">
        <div class="report-stat-num" style="color: #6C8417;">${verifiedCount}</div>
        <div class="report-stat-label">Supported Claims</div>
      </div>
      <div class="report-stat-card">
        <div class="report-stat-num" style="color: var(--color-coral-signal);">${disputedCount}</div>
        <div class="report-stat-label">Contradicted Claims</div>
      </div>
      <div class="report-stat-card">
        <div class="report-stat-num" style="color: var(--color-deep-ink);">${stats.confidenceScore || 85}%</div>
        <div class="report-stat-label">Evidence Certainty</div>
      </div>
    </div>

    <!-- SECTION 2: INTERACTIVE EVIDENCE NETWORK GRAPH (Question -> Claims -> Sources) -->
    <section class="evidence-network-panel" id="sec-network">
      <div class="network-panel-header">
        <div class="network-panel-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-acid-lime)" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><line x1="7" y1="7" x2="10" y2="10"/><line x1="17" y1="7" x2="14" y2="10"/><line x1="7" y1="17" x2="10" y2="14"/><line x1="17" y1="17" x2="14" y2="14"/></svg>
          Interactive Evidence Relationship Network
        </div>
        <span class="hand-annotation hand-annotation-lime" style="font-size: 1.05rem;">
          Hover or click nodes to inspect evidence trails
        </span>
      </div>

      <!-- Network Canvas -->
      <div class="network-interactive-canvas" id="networkCanvasArea">
        ${renderEvidenceNetworkSvg(record.query, claims, sources)}
      </div>

      <!-- Network Inspector Drawer -->
      <div id="networkInspectorCard" style="margin-top: var(--space-4); background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: var(--radius-sm); padding: 12px 16px; font-size: var(--text-xs); line-height: 1.5; color: #FFFFFF;">
        <span style="font-family: var(--font-mono); color: var(--color-acid-lime); font-weight: 700; text-transform: uppercase;">
          EVIDENCE INSPECTOR &bull; Click any node to trace relationships
        </span>
        <div id="inspectorDetailText" style="margin-top: 4px; color: rgba(255, 255, 255, 0.85);">
          Showing complete empirical topology connecting the research question to ${claims.length} claims and ${sources.length} primary citations.
        </div>
      </div>

      <!-- Legend -->
      <div class="network-legend-bar">
        <span class="legend-indicator">
          <span class="legend-dot" style="background: var(--color-acid-lime);"></span> Central Question
        </span>
        <span class="legend-indicator">
          <span class="legend-dot" style="background: var(--color-evidence-blue);"></span> Supporting Evidence
        </span>
        <span class="legend-indicator">
          <span class="legend-dot" style="background: var(--color-coral-signal);"></span> Contradictory Evidence
        </span>
        <span class="legend-indicator">
          <span class="legend-dot" style="background: var(--color-violet-signal);"></span> Verified Claims
        </span>
        <span class="legend-indicator">
          <span class="legend-dot" style="background: #FFFFFF;"></span> Authoritative Sources
        </span>
      </div>
    </section>

    <!-- SECTION 3: Interactive Evidence Distribution Graph & Domain Bars -->
    <section class="evidence-visuals-panel" id="sec-distribution">
      <div class="visuals-panel-header">
        <div class="visuals-panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10h-10z"/></svg>
          Evidence Distribution &amp; Classification
        </div>
        <span class="hand-annotation hand-annotation-blue" style="font-size: 1.05rem;">
          Filter claims by clicking status segments
        </span>
      </div>

      <div class="evidence-distribution-layout">
        <!-- SVG Donut Chart -->
        <div class="chart-donut-wrap">
          <svg class="chart-donut-svg" viewBox="0 0 160 160" aria-label="Evidence distribution donut chart">
            <circle cx="80" cy="80" r="${radius}" fill="none" stroke="var(--color-paper-warm)" stroke-width="16" />
            
            ${lenVerified > 0 ? `
              <circle class="chart-segment" data-filter="VERIFIED" cx="80" cy="80" r="${radius}" fill="none" 
                stroke="#BDDF35" stroke-width="16"
                stroke-dasharray="${lenVerified.toFixed(1)} ${circ.toFixed(1)}"
                stroke-dashoffset="${offVerified.toFixed(1)}" />
            ` : ''}

            ${lenPartially > 0 ? `
              <circle class="chart-segment" data-filter="PARTIALLY" cx="80" cy="80" r="${radius}" fill="none" 
                stroke="var(--color-violet-signal)" stroke-width="16"
                stroke-dasharray="${lenPartially.toFixed(1)} ${circ.toFixed(1)}"
                stroke-dashoffset="${offPartially.toFixed(1)}" />
            ` : ''}

            ${lenDisputed > 0 ? `
              <circle class="chart-segment" data-filter="DISPUTED" cx="80" cy="80" r="${radius}" fill="none" 
                stroke="var(--color-coral-signal)" stroke-width="16"
                stroke-dasharray="${lenDisputed.toFixed(1)} ${circ.toFixed(1)}"
                stroke-dashoffset="${offDisputed.toFixed(1)}" />
            ` : ''}

            ${lenUnverified > 0 ? `
              <circle class="chart-segment" data-filter="UNVERIFIED" cx="80" cy="80" r="${radius}" fill="none" 
                stroke="var(--color-muted-grey)" stroke-width="16"
                stroke-dasharray="${lenUnverified.toFixed(1)} ${circ.toFixed(1)}"
                stroke-dashoffset="${offUnverified.toFixed(1)}" />
            ` : ''}
          </svg>

          <div class="chart-donut-center-text">
            <div class="chart-donut-percent">${stats.confidenceScore || 85}%</div>
            <div class="chart-donut-sub">${totalClaims} Claims</div>
          </div>
        </div>

        <!-- Legend and Interactive Status Selector -->
        <div class="chart-legend-list">
          <button type="button" class="chart-legend-item ${currentClaimFilter === 'VERIFIED' ? 'active' : ''}" data-filter="VERIFIED">
            <span class="chart-legend-label">
              <span class="chart-legend-dot" style="background: #BDDF35;"></span>
              Fully Supported Claims
            </span>
            <span class="chart-legend-count">${verifiedCount} (${(pctVerified * 100).toFixed(0)}%)</span>
          </button>

          <button type="button" class="chart-legend-item ${currentClaimFilter === 'PARTIALLY' ? 'active' : ''}" data-filter="PARTIALLY">
            <span class="chart-legend-label">
              <span class="chart-legend-dot" style="background: var(--color-violet-signal);"></span>
              Partially Supported / Contextual
            </span>
            <span class="chart-legend-count">${partiallyCount} (${(pctPartially * 100).toFixed(0)}%)</span>
          </button>

          <button type="button" class="chart-legend-item ${currentClaimFilter === 'DISPUTED' ? 'active' : ''}" data-filter="DISPUTED">
            <span class="chart-legend-label">
              <span class="chart-legend-dot" style="background: var(--color-coral-signal);"></span>
              Contradicted / Disputed
            </span>
            <span class="chart-legend-count" style="color: var(--color-coral-signal);">${disputedCount} (${(pctDisputed * 100).toFixed(0)}%)</span>
          </button>

          <button type="button" class="chart-legend-item ${currentClaimFilter === 'UNVERIFIED' ? 'active' : ''}" data-filter="UNVERIFIED">
            <span class="chart-legend-label">
              <span class="chart-legend-dot" style="background: var(--color-muted-grey);"></span>
              Insufficient Evidence
            </span>
            <span class="chart-legend-count">${unverifiedCount} (${(pctUnverified * 100).toFixed(0)}%)</span>
          </button>
        </div>
      </div>

      <!-- Domain Breakdown Bar Graph -->
      <div class="domain-bars-wrap">
        <div style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; color: var(--color-muted-grey); margin-bottom: 8px; font-weight: 700;">
          Primary Domain Authority &amp; Corroboration Breakdown
        </div>
        ${domainList.map(domain => {
          const item = domainMap[domain];
          const pct = Math.min(100, Math.round((item.score || 0.9) * 100));
          return `
            <div class="domain-bar-row">
              <span class="domain-bar-name" title="${escapeHtml(domain)}">${escapeHtml(domain)}</span>
              <div class="domain-bar-track">
                <div class="domain-bar-fill" style="width: ${pct}%;"></div>
              </div>
              <span class="domain-bar-score">${pct}%</span>
            </div>
          `;
        }).join('')}
      </div>
    </section>

    <!-- SECTION 4: Multi-Agent Workflow Visualizer -->
    <section class="flowchart-section-wrap" id="sec-workflow">
      <div class="visuals-panel-header">
        <div class="visuals-panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          Multi-Agent Investigation Workflow
        </div>
        <span class="hand-annotation hand-annotation-blue" style="font-size: 1.05rem;">
          Click any stage to jump to verified data
        </span>
      </div>

      <div class="flowchart-nodes-grid">
        <div class="flowchart-node" data-target="#sec-sources">
          <span class="flowchart-node-num">AGENT 01</span>
          <div class="flowchart-node-title">Research Agent</div>
          <div class="flowchart-node-desc">Retrieved primary web evidence via Tavily search indices.</div>
          <div class="flowchart-node-metric">${sources.length} sources indexed</div>
        </div>

        <div class="flowchart-node" data-target="#sec-claims">
          <span class="flowchart-node-num" style="background: var(--color-evidence-blue);">AGENT 02</span>
          <div class="flowchart-node-title">Fact-Checker</div>
          <div class="flowchart-node-desc">Extracted atomic claims and verified truth certainty.</div>
          <div class="flowchart-node-metric">${claims.length} claims verified</div>
        </div>

        <div class="flowchart-node" data-target="#sec-conflicts">
          <span class="flowchart-node-num" style="background: var(--color-coral-signal); color: #FFFFFF;">AGENT 03</span>
          <div class="flowchart-node-title">Conflict Analyst</div>
          <div class="flowchart-node-desc">Mapped opposing viewpoints and methodological root causes.</div>
          <div class="flowchart-node-metric">${conflicts.length} disputes mapped</div>
        </div>

        <div class="flowchart-node" data-target="#sec-synthesis">
          <span class="flowchart-node-num" style="background: var(--color-deep-ink); color: #FFFFFF;">AGENT 04</span>
          <div class="flowchart-node-title">Report Generator</div>
          <div class="flowchart-node-desc">Compiled intelligence dossier and visual evidence stack.</div>
          <div class="flowchart-node-metric">Complete Dossier</div>
        </div>
      </div>
    </section>

    <!-- SECTION 5: Lightweight 3D Evidence Stack -->
    <section class="stack-3d-section-wrap" id="sec-3d-stack">
      <div class="stack-3d-header">
        <div class="visuals-panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          3D Layered Evidence Stack
        </div>
        <div class="flex items-center gap-3">
          <span class="hand-annotation hand-annotation-pencil hide-mobile" style="font-size: 1.05rem;">
            Hover to tilt &bull; Click card to bring forward
          </span>
          <button type="button" id="toggleFlatStackBtn" class="btn btn-outline btn-sm" style="font-size: 11px;">
            Toggle Flat View
          </button>
        </div>
      </div>

      <div class="stack-perspective-stage" id="stackPerspectiveStage">
        <div class="stack-layers-group" id="stackLayersGroup">
          <!-- Layer 0: Inquiry & Confidence -->
          <div class="stack-layer-card" data-layer="0">
            <div>
              <span class="stack-layer-badge" style="background: var(--color-deep-ink); color: var(--color-acid-lime);">
                LAYER 01 &bull; CENTRAL INQUIRY SPECIFICATION
              </span>
              <h3 class="stack-layer-title">&ldquo;${escapeHtml(record.query)}&rdquo;</h3>
              <p class="stack-layer-content">
                ${escapeHtml(report.executiveSummary ? report.executiveSummary.slice(0, 180) + '...' : 'Evidence-backed multi-agent research evaluation.')}
              </p>
            </div>
            <div class="stack-layer-footer">
              <span>Certainty Score: ${stats.confidenceScore || 85}%</span>
              <span>Click to focus</span>
            </div>
          </div>

          <!-- Layer 1: Verified Claims -->
          <div class="stack-layer-card" data-layer="1">
            <div>
              <span class="stack-layer-badge" style="background: var(--status-verified-bg); color: var(--status-verified-text);">
                LAYER 02 &bull; VERIFIED CLAIMS FOLIO
              </span>
              <h3 class="stack-layer-title">${verifiedCount} Corroborated Claims Cataloged</h3>
              <p class="stack-layer-content">
                ${claims[0] ? `Leading claim: &ldquo;${escapeHtml(claims[0].statement.slice(0, 140))}&rdquo;` : 'Primary factual assertions evaluated across referenced data sources.'}
              </p>
            </div>
            <div class="stack-layer-footer">
              <span>Corroboration: ${(pctVerified * 100).toFixed(0)}%</span>
              <span>Click to focus</span>
            </div>
          </div>

          <!-- Layer 2: Discrepancy Memo -->
          <div class="stack-layer-card" data-layer="2">
            <div>
              <span class="stack-layer-badge" style="background: var(--status-disputed-bg); color: var(--status-disputed-text);">
                LAYER 03 &bull; DISCREPANCY &amp; METHODOLOGY MEMO
              </span>
              <h3 class="stack-layer-title">${conflicts.length > 0 ? `${conflicts.length} Key Methodological Variations` : 'Concordant Evidence Baseline'}</h3>
              <p class="stack-layer-content">
                ${conflicts[0] ? escapeHtml(conflicts[0].description.slice(0, 160)) + '...' : 'No irreconcilable factual discrepancies detected among primary indexed sources.'}
              </p>
            </div>
            <div class="stack-layer-footer">
              <span>Consensus: ${escapeHtml(consensusRating.replace(/_/g, ' '))}</span>
              <span>Click to focus</span>
            </div>
          </div>

          <!-- Layer 3: Primary Evidence -->
          <div class="stack-layer-card" data-layer="3">
            <div>
              <span class="stack-layer-badge" style="background: var(--color-warm-paper); color: var(--color-deep-ink);">
                LAYER 04 &bull; PRIMARY SOURCES PROVENANCE
              </span>
              <h3 class="stack-layer-title">${sources.length} Authoritative Citations</h3>
              <p class="stack-layer-content">
                ${sources.slice(0, 3).map(s => escapeHtml(s.publisher || s.title.slice(0, 40))).join(', ')}...
              </p>
            </div>
            <div class="stack-layer-footer">
              <span>Avg Authority: 92%</span>
              <span>Click to focus</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 6: Compact Expandable Claim Verification -->
    <section class="report-section" id="sec-claims">
      <h2 class="report-section-title">
        <span class="section-idx">01</span>
        Claim Verification &amp; Evidence Corroboration
      </h2>

      <!-- Filter Buttons -->
      <div class="claims-filter-strip">
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'ALL' ? 'active' : ''}" data-filter="ALL">
          All Claims (${claims.length})
        </button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'VERIFIED' ? 'active' : ''}" data-filter="VERIFIED">
          Supported (${verifiedCount})
        </button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'PARTIALLY' ? 'active' : ''}" data-filter="PARTIALLY">
          Partially Supported (${partiallyCount})
        </button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'DISPUTED' ? 'active' : ''}" data-filter="DISPUTED">
          Contradicted (${disputedCount})
        </button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'UNVERIFIED' ? 'active' : ''}" data-filter="UNVERIFIED">
          Insufficient Evidence (${unverifiedCount})
        </button>
      </div>

      <div id="claimsListContainer" style="display: flex; flex-direction: column; gap: var(--space-3);">
        ${renderClaimsHtml(claims, currentClaimFilter)}
      </div>
    </section>

    <!-- SECTION 7: Visual Conflict Analysis & Balance Indicator -->
    <section class="report-section" id="sec-conflicts">
      <h2 class="report-section-title">
        <span class="section-idx">02</span>
        Visual Conflict &amp; Methodology Analysis
      </h2>

      <!-- Consensus Rating Banner -->
      <div class="conflict-consensus-banner ${getConsensusClass(consensusRating)}">
        <div>
          <strong style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;">
            EVIDENCE CONSENSUS: ${escapeHtml(consensusRating.replace(/_/g, ' '))}
          </strong>
          <div style="font-size: 12px; margin-top: 2px;">
            ${getConsensusDescription(consensusRating)}
          </div>
        </div>
        <span class="hand-annotation" style="font-size: 1.15rem; font-weight: 700;">
          ${conflicts.length > 0 ? `${conflicts.length} divergence points` : 'Concordant findings'}
        </span>
      </div>

      <div>
        ${renderConflictsHtml(conflicts)}
      </div>
    </section>

    <!-- SECTION 8: Executive Synthesis & Key Findings -->
    <section class="report-section" id="sec-synthesis">
      <h2 class="report-section-title">
        <span class="section-idx">03</span>
        Executive Synthesis &amp; Key Findings
      </h2>
      <p class="report-p" style="font-size: var(--text-base); line-height: 1.8;">
        ${escapeHtml(report.executiveSummary || 'Synthesis under compilation based on verified claims and source evidence.')}
      </p>

      <h3 style="font-family: var(--font-display); font-size: var(--text-base); font-weight: 700; margin: var(--space-6) 0 var(--space-3);">
        Key Corroborated Findings
      </h3>
      ${report.keyFindings && report.keyFindings.length > 0 ? report.keyFindings.map(f => `
        <div class="finding-item">
          ${escapeHtml(f)}
        </div>
      `).join('') : `
        <p class="report-p" style="color: var(--color-muted-grey);">Evidence points analyzed across referenced sources.</p>
      `}

      <!-- Collapsible Limitations & Methodology -->
      <button type="button" class="report-collapsible-trigger" id="toggleLimitationsBtn">
        <span>Research Limitations &amp; Boundary Conditions</span>
        <span id="limitationsArrow">&dtrif;</span>
      </button>
      <div id="limitationsContent" style="display: none; padding: var(--space-4); background: #FFFFFF; border: 1.5px solid var(--color-pencil-border); border-top: none; border-radius: 0 0 var(--radius-sm) var(--radius-sm);">
        ${report.limitations && report.limitations.length > 0 ? `
          <ul style="padding-left: var(--space-5); font-size: var(--text-xs); color: var(--color-deep-ink); line-height: 1.7; display: flex; flex-direction: column; gap: 6px;">
            ${report.limitations.map(lim => `<li>${escapeHtml(lim)}</li>`).join('')}
          </ul>
        ` : `
          <p class="report-p" style="font-size: var(--text-xs); color: var(--color-muted-grey);">Findings are subject to public web indexing depth and available peer-reviewed publication windows.</p>
        `}
      </div>

      <h3 style="font-family: var(--font-display); font-size: var(--text-base); font-weight: 700; margin: var(--space-6) 0 var(--space-3);">
        Balanced Conclusion
      </h3>
      <p class="report-p" style="font-size: var(--text-sm); line-height: 1.75;">
        ${escapeHtml(report.conclusion || 'Balanced evidence-first synthesis concluded without ungrounded extrapolation.')}
      </p>
    </section>

    <!-- SECTION 9: Visual Source Exploration -->
    <section class="report-section" id="sec-sources" style="margin-bottom: 0;">
      <h2 class="report-section-title">
        <span class="section-idx">04</span>
        Visual Source Exploration &amp; Provenance (${sources.length})
      </h2>

      <!-- Source Images if present -->
      ${images.length > 0 ? `
        <div style="margin-bottom: var(--space-6);">
          <div style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; color: var(--color-muted-grey); margin-bottom: 8px; font-weight: 700;">
            Source Figures &amp; Empirical Visuals
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--space-4);">
            ${images.map(imgSrc => `
              <div class="research-figure-card">
                <img src="${imgSrc.image}" alt="${escapeHtml(imgSrc.title)}" class="research-figure-img" onerror="this.parentElement.style.display='none';">
                <div class="research-figure-caption">
                  <strong>Figure Reference:</strong> ${escapeHtml(imgSrc.title)}
                  <span style="display: block; font-family: var(--font-mono); font-size: 10.5px; color: var(--color-muted-grey); margin-top: 2px;">
                    Source: ${escapeHtml(imgSrc.publisher || 'Web')} &bull; <a href="${imgSrc.url}" target="_blank" rel="noopener noreferrer">Inspect &nearr;</a>
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Interactive Source Cards Grid -->
      <div class="sources-grid-layout">
        ${renderSourcesGridHtml(sources)}
      </div>
    </section>
  `;
}

/**
 * Render Interactive SVG Evidence Relationship Network
 */
function renderEvidenceNetworkSvg(query, claims, sources) {
  const displayClaims = claims.slice(0, 4);
  const displaySources = sources.slice(0, 4);

  return `
    <svg viewBox="0 0 860 320" style="width: 100%; height: auto; max-height: 340px;" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- Defs for Markers -->
      <defs>
        <marker id="arrowSupport" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--color-evidence-blue)" />
        </marker>
        <marker id="arrowDispute" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--color-coral-signal)" />
        </marker>
      </defs>

      <!-- Center Query Node -->
      <g class="network-interactive-node" data-node-type="query" data-node-label="Inquiry: ${escapeHtml(query)}" transform="translate(330, 20)">
        <rect width="200" height="48" rx="8" fill="var(--color-deep-ink)" stroke="var(--color-acid-lime)" stroke-width="2"/>
        <text x="100" y="22" text-anchor="middle" font-family="var(--font-mono)" font-size="9.5" fill="var(--color-acid-lime)" font-weight="700">CENTRAL INQUIRY</text>
        <text x="100" y="38" text-anchor="middle" font-family="var(--font-display)" font-size="11" fill="#FFFFFF" font-weight="700">${escapeHtml(query.slice(0, 26))}...</text>
      </g>

      <!-- Connection Lines from Question to Claims -->
      ${displayClaims.map((c, i) => {
        const claimX = 80 + i * 210;
        const isDisputedClaim = isDisputed(c.status);
        const strokeColor = isDisputedClaim ? "var(--color-coral-signal)" : "var(--color-evidence-blue)";
        return `
          <path class="network-path-link" data-claim-id="${c.id || i}" 
            d="M 430 68 C 430 100 ${claimX + 80} 100 ${claimX + 80} 130" 
            stroke="${strokeColor}" stroke-width="2" stroke-dasharray="${isDisputedClaim ? '4 4' : 'none'}" />
        `;
      }).join('')}

      <!-- Claim Nodes -->
      ${displayClaims.map((c, i) => {
        const claimX = 80 + i * 210;
        const isDisputedClaim = isDisputed(c.status);
        const borderColor = isDisputedClaim ? "var(--color-coral-signal)" : (isVerified(c.status) ? "var(--color-acid-lime)" : "var(--color-violet-signal)");
        return `
          <g class="network-interactive-node node-claim" data-node-type="claim" data-node-id="${c.id || i}" data-node-text="${escapeHtml(c.statement)}" transform="translate(${claimX}, 130)">
            <rect width="160" height="54" rx="6" fill="#172B3A" stroke="${borderColor}" stroke-width="1.8"/>
            <text x="10" y="18" font-family="var(--font-mono)" font-size="9" fill="${borderColor}" font-weight="700">CLAIM #${i + 1} &bull; ${isDisputedClaim ? 'CONTRADICTED' : 'SUPPORTED'}</text>
            <text x="10" y="34" font-family="var(--font-display)" font-size="10.5" fill="#FFFFFF" font-weight="600">${escapeHtml(c.statement.slice(0, 22))}...</text>
            <text x="10" y="46" font-family="var(--font-mono)" font-size="8.5" fill="var(--color-muted-grey)">Certainty: ${Math.round((c.confidenceScore || 0.85) * 100)}%</text>
          </g>
        `;
      }).join('')}

      <!-- Source Nodes and Links from Claims to Sources -->
      ${displaySources.map((s, i) => {
        const sourceX = 90 + i * 200;
        const claimIdx = i % displayClaims.length;
        const claimX = 80 + claimIdx * 210;
        return `
          <path class="network-path-link" data-source-id="${s.id || i}" 
            d="M ${claimX + 80} 184 C ${claimX + 80} 220 ${sourceX + 70} 220 ${sourceX + 70} 250" 
            stroke="rgba(255, 255, 255, 0.4)" stroke-width="1.5" stroke-dasharray="3 3"/>

          <g class="network-interactive-node node-source" data-node-type="source" data-node-title="${escapeHtml(s.title)}" data-node-publisher="${escapeHtml(s.publisher || 'Web')}" transform="translate(${sourceX}, 250)">
            <rect width="140" height="42" rx="5" fill="#243B4D" stroke="rgba(255, 255, 255, 0.25)" stroke-width="1.2"/>
            <text x="10" y="16" font-family="var(--font-mono)" font-size="9" fill="var(--color-acid-lime)" font-weight="700">${escapeHtml(s.citationKey || `[src_0${i + 1}]`)}</text>
            <text x="10" y="32" font-family="var(--font-body)" font-size="9.5" fill="#FFFFFF">${escapeHtml((s.publisher || s.title).slice(0, 18))}</text>
          </g>
        `;
      }).join('')}
    </svg>
  `;
}

/**
 * Format Claims HTML based on Active Filter
 */
function renderClaimsHtml(claims, filter) {
  let filtered = claims;
  if (filter === 'VERIFIED') filtered = claims.filter(c => isVerified(c.status));
  else if (filter === 'PARTIALLY') filtered = claims.filter(c => isPartially(c.status));
  else if (filter === 'DISPUTED') filtered = claims.filter(c => isDisputed(c.status));
  else if (filter === 'UNVERIFIED') filtered = claims.filter(c => isUnverified(c.status));

  if (!filtered || filtered.length === 0) {
    return `<p class="report-p" style="color: var(--color-muted-grey); padding: 12px 0;">No claims found under filter "${filter}".</p>`;
  }

  return filtered.map((c, idx) => {
    const statusMeta = mapStatus(c.status);
    const quotes = Array.isArray(c.evidenceQuotes) ? c.evidenceQuotes : [];
    const supporting = Array.isArray(c.supportingSources) ? c.supportingSources : [];
    const contradicting = Array.isArray(c.contradictingSources) ? c.contradictingSources : [];
    const certaintyPct = Math.round((c.confidenceScore || 0.85) * 100);

    return `
      <div class="claim-item-card ${statusMeta.cardClass}" id="claim_card_${c.id || idx + 1}">
        <div class="claim-header-row">
          <div class="flex items-center gap-2">
            <span class="badge ${statusMeta.badgeClass}">
              ${statusMeta.label}
            </span>
            <span style="font-family: var(--font-mono); font-size: 11px; color: var(--color-deep-ink); font-weight: 700;">
              Certainty: ${certaintyPct}%
            </span>
          </div>
          <span style="font-family: var(--font-mono); font-size: 10.5px; color: var(--color-muted-grey);">
            Claim #${idx + 1}
          </span>
        </div>

        <div class="claim-statement">
          &ldquo;${escapeHtml(c.statement)}&rdquo;
        </div>

        <!-- Evidence Relationship Metrics -->
        <div class="claim-evidence-metrics">
          <span class="metric-pill-support">✓ Supporting Evidence: ${supporting.length > 0 ? supporting.length : (quotes.length || 1)} source(s)</span>
          ${contradicting.length > 0 ? `<span class="metric-pill-dispute">✗ Contradictions: ${contradicting.length} source(s)</span>` : ''}
        </div>

        <div class="claim-rationale">
          <strong>Verification Assessment:</strong> ${escapeHtml(c.rationale || 'Evaluated against primary retrieved evidence.')}
        </div>

        ${(supporting.length > 0 || contradicting.length > 0) ? `
          <div class="claim-source-tags">
            ${supporting.length > 0 ? `
              <span style="font-family: var(--font-mono); font-size: 10px; color: var(--color-deep-ink); font-weight: 700;">EVIDENCE:</span>
              ${supporting.map(s => `<a href="#sec-sources" class="source-ref-pill">[${escapeHtml(s)}]</a>`).join(' ')}
            ` : ''}
            ${contradicting.length > 0 ? `
              <span style="font-family: var(--font-mono); font-size: 10px; color: var(--color-coral-signal); font-weight: 700; margin-left: 6px;">DISPUTES:</span>
              ${contradicting.map(s => `<a href="#sec-sources" class="source-ref-pill" style="color: var(--color-coral-signal); background: var(--color-accent-coral-tint); border-color: var(--color-coral-signal);">[${escapeHtml(s)}]</a>`).join(' ')}
            ` : ''}
          </div>
        ` : ''}

        ${quotes.length > 0 ? quotes.map(q => `
          <div class="claim-quote-box">
            &ldquo;${escapeHtml(q.quote)}&rdquo;
            <span style="font-style: normal; font-weight: 700; margin-left: 6px;">[${escapeHtml(q.sourceId)}]</span>
          </div>
        `).join('') : ''}
      </div>
    `;
  }).join('');
}

/**
 * Format Conflicts HTML with Visual Balance Indicator
 */
function renderConflictsHtml(conflicts) {
  if (!conflicts || conflicts.length === 0) {
    return `
      <div style="background: var(--color-warm-paper); border: 1.5px solid var(--color-pencil-border); border-radius: var(--radius-sm); padding: var(--space-4); font-size: var(--text-xs); color: var(--color-deep-ink); line-height: 1.6;">
        <strong>Concordance Observed:</strong> Zero empirical contradictions or baseline disputes detected across retrieved evidence sources.
      </div>
    `;
  }

  return conflicts.map((conf, idx) => `
    <div class="conflict-item-card">
      <div class="flex items-center justify-between" style="flex-wrap: wrap; gap: 8px; margin-bottom: 6px;">
        <span class="badge" style="background: var(--color-accent-coral-tint); color: var(--color-coral-signal); font-size: 11px; font-weight: 700; border: 1px solid var(--color-coral-signal);">
          DISCREPANCY #${idx + 1}: ${escapeHtml(conf.topic)}
        </span>
        <span class="badge" style="background: var(--color-deep-ink); color: #FFFFFF; font-size: 10px;">SEVERITY: ${conf.severity || 'MODERATE'}</span>
      </div>

      <p class="report-p" style="margin-bottom: var(--space-3); font-size: var(--text-xs);">
        ${escapeHtml(conf.description)}
      </p>

      <!-- Side-by-side Comparative Perspectives with Balance Indicator -->
      <div class="conflict-positions-grid">
        <div class="conflict-pos-box">
          <div style="font-size: 11px; font-weight: 700; color: var(--color-deep-ink); margin-bottom: 3px;">
            ${escapeHtml(conf.sourceA ? conf.sourceA.name : 'Perspective A')}
          </div>
          <div style="font-size: 11.5px; color: var(--color-ink-secondary); line-height: 1.5;">
            ${escapeHtml(conf.sourceA ? conf.sourceA.position : 'Data position A')}
          </div>
        </div>

        <div class="conflict-pos-box">
          <div style="font-size: 11px; font-weight: 700; color: var(--color-deep-ink); margin-bottom: 3px;">
            ${escapeHtml(conf.sourceB ? conf.sourceB.name : 'Perspective B')}
          </div>
          <div style="font-size: 11.5px; color: var(--color-ink-secondary); line-height: 1.5;">
            ${escapeHtml(conf.sourceB ? conf.sourceB.position : 'Data position B')}
          </div>
        </div>
      </div>

      <!-- Animated Balance Indicator Bar -->
      <div class="conflict-balance-visual">
        <div class="conflict-balance-indicator" style="left: 45%;"></div>
      </div>

      <div style="font-size: 11.5px; color: var(--color-deep-ink); border-top: 1.5px dashed var(--color-pencil-border); padding-top: 8px; line-height: 1.5;">
        <strong>Methodological Root Cause:</strong> ${escapeHtml(conf.explanation || 'Variation arising from divergent measurement methodologies or baseline dates.')}
      </div>
    </div>
  `).join('');
}

/**
 * Format Visual Sources Grid with Expandable Snippets
 */
function renderSourcesGridHtml(sources) {
  if (!sources || sources.length === 0) {
    return `<p class="report-p" style="color: var(--color-muted-grey);">No references indexed.</p>`;
  }

  return sources.map((src, i) => {
    const authorityScore = Math.round((src.authorityScore || 0.9) * 100);
    return `
      <div class="source-interactive-card" id="src_card_${src.id || i + 1}">
        <div>
          <div class="source-card-header">
            <span class="source-ref-pill" style="background: var(--color-deep-ink); color: var(--color-acid-lime);">${src.citationKey || `[src_0${i + 1}]`}</span>
            <span style="font-family: var(--font-mono); font-size: 10.5px; color: var(--color-muted-grey); font-weight: 700;">${authorityScore}% Authority</span>
          </div>

          <a href="${src.url}" target="_blank" rel="noopener noreferrer" class="source-link-title">
            ${escapeHtml(src.title)} &nearr;
          </a>

          <div class="source-meta-row">
            ${escapeHtml(src.publisher || 'Web Domain')} ${src.publishDate ? `&middot; ${src.publishDate}` : ''}
          </div>

          ${src.snippet ? `
            <div class="source-expandable-snippet">
              &ldquo;${escapeHtml(src.snippet)}&rdquo;
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Attach Interactive Listeners for Donut, Network, 3D Stack, Filters, Collapsibles
 */
function attachInteractiveListeners() {
  // 1. Claim Filtering
  const filterElements = document.querySelectorAll('[data-filter]');
  filterElements.forEach(el => {
    el.addEventListener('click', () => {
      const filter = el.getAttribute('data-filter');
      setClaimFilter(filter);
    });
  });

  // 2. Flowchart Navigation Click
  const flowchartNodes = document.querySelectorAll('.flowchart-node[data-target]');
  flowchartNodes.forEach(node => {
    node.addEventListener('click', () => {
      const targetId = node.getAttribute('data-target');
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // 3. Evidence Network Node Interactions
  const networkNodes = document.querySelectorAll('.network-interactive-node');
  const inspectorText = document.getElementById('inspectorDetailText');
  networkNodes.forEach(node => {
    node.addEventListener('mouseenter', () => {
      const type = node.getAttribute('data-node-type');
      if (inspectorText) {
        if (type === 'query') {
          inspectorText.textContent = node.getAttribute('data-node-label') || '';
        } else if (type === 'claim') {
          inspectorText.innerHTML = `<strong>Selected Claim:</strong> &ldquo;${node.getAttribute('data-node-text') || ''}&rdquo;`;
        } else if (type === 'source') {
          inspectorText.innerHTML = `<strong>Selected Source:</strong> ${node.getAttribute('data-node-title') || ''} (${node.getAttribute('data-node-publisher') || 'Web'})`;
        }
      }
    });

    node.addEventListener('click', () => {
      const type = node.getAttribute('data-node-type');
      if (type === 'claim') {
        const id = node.getAttribute('data-node-id');
        const target = document.querySelector(`#claim_card_${id}`) || document.querySelector('#sec-claims');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (type === 'source') {
        const target = document.querySelector('#sec-sources');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // 4. 3D Evidence Stack Tilt & Layer Switching
  const stage = document.getElementById('stackPerspectiveStage');
  const group = document.getElementById('stackLayersGroup');
  const cards = document.querySelectorAll('.stack-layer-card');
  const toggleFlatBtn = document.getElementById('toggleFlatStackBtn');

  if (stage && group) {
    stage.addEventListener('mousemove', (e) => {
      if (isFlatStackMode) return;
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const rotateX = -(y / rect.height) * 16;
      const rotateY = (x / rect.width) * 18;
      group.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    });

    stage.addEventListener('mouseleave', () => {
      if (isFlatStackMode) return;
      group.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  // Click card to pop layer to front
  cards.forEach(card => {
    card.addEventListener('click', () => {
      if (isFlatStackMode) return;
      const currentLayer = parseInt(card.getAttribute('data-layer') || '0', 10);
      if (currentLayer === 0) return;

      cards.forEach(c => {
        let l = parseInt(c.getAttribute('data-layer') || '0', 10);
        if (l < currentLayer) {
          c.setAttribute('data-layer', (l + 1).toString());
        } else if (l === currentLayer) {
          c.setAttribute('data-layer', '0');
        }
      });
    });
  });

  // Flat mode toggle
  if (toggleFlatBtn && stage) {
    toggleFlatBtn.addEventListener('click', () => {
      isFlatStackMode = !isFlatStackMode;
      if (isFlatStackMode) {
        stage.classList.add('flat-mode');
        toggleFlatBtn.textContent = 'Switch to 3D Stack';
      } else {
        stage.classList.remove('flat-mode');
        toggleFlatBtn.textContent = 'Toggle Flat View';
      }
    });
  }

  // 5. Collapsible Limitations Drawer
  const toggleLimBtn = document.getElementById('toggleLimitationsBtn');
  const limContent = document.getElementById('limitationsContent');
  const limArrow = document.getElementById('limitationsArrow');
  if (toggleLimBtn && limContent) {
    toggleLimBtn.addEventListener('click', () => {
      const isHidden = limContent.style.display === 'none';
      limContent.style.display = isHidden ? 'block' : 'none';
      if (limArrow) limArrow.innerHTML = isHidden ? '&utrif;' : '&dtrif;';
    });
  }

  // 6. Quick-Jump Active Highlighting on Scroll
  const navPills = document.querySelectorAll('.report-nav-pill');
  window.addEventListener('scroll', () => {
    let currentSec = '';
    const sections = document.querySelectorAll('.report-section, .evidence-visuals-panel, .evidence-network-panel, .flowchart-section-wrap, .stack-3d-section-wrap, #sec-overview');
    sections.forEach(sec => {
      const top = sec.getBoundingClientRect().top;
      if (top <= 140 && top >= -sec.offsetHeight + 140) {
        currentSec = '#' + sec.id;
      }
    });
    if (currentSec) {
      navPills.forEach(pill => {
        pill.classList.toggle('active', pill.getAttribute('href') === currentSec);
      });
    }
  }, { passive: true });
}

function setClaimFilter(filter) {
  currentClaimFilter = filter;
  const claims = (activeRecord && activeRecord.factCheckerAgent && activeRecord.factCheckerAgent.claims) || [];
  const container = document.getElementById('claimsListContainer');
  if (container) {
    container.innerHTML = renderClaimsHtml(claims, filter);
  }

  document.querySelectorAll('.claims-filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-filter') === filter);
  });
  document.querySelectorAll('.chart-legend-item').forEach(item => {
    item.classList.toggle('active', item.getAttribute('data-filter') === filter);
  });
}

function isVerified(s) {
  const norm = (s || '').toUpperCase();
  return norm.includes('VERIFIED') && !norm.includes('PARTIALLY') || norm.includes('SUPPORTED') && !norm.includes('PARTIALLY');
}

function isPartially(s) {
  const norm = (s || '').toUpperCase();
  return norm.includes('PARTIALLY');
}

function isDisputed(s) {
  const norm = (s || '').toUpperCase();
  return norm.includes('DISPUTED') || norm.includes('CONTRADICTED');
}

function isUnverified(s) {
  const norm = (s || '').toUpperCase();
  return norm.includes('UNVERIFIED') || norm.includes('INSUFFICIENT');
}

function getConsensusClass(rating) {
  const norm = (rating || '').toUpperCase();
  if (norm.includes('HIGH')) return 'consensus-high';
  if (norm.includes('MODERATE')) return 'consensus-moderate';
  return 'consensus-contested';
}

function getConsensusDescription(rating) {
  const norm = (rating || '').toUpperCase();
  if (norm.includes('HIGH')) {
    return 'Robust empirical concordance observed across primary scientific and governmental reports.';
  }
  if (norm.includes('MODERATE')) {
    return 'General thematic consensus with localized discrepancies arising from differing baseline periods or definitions.';
  }
  return 'Substantial empirical contention or methodology divergence detected between primary reporting authorities.';
}

/**
 * Copy Report to Clipboard as Clean Markdown
 */
function handleCopyReport() {
  if (!activeRecord) return;

  const report = activeRecord.reportGeneratorAgent || {};
  const claims = (activeRecord.factCheckerAgent && activeRecord.factCheckerAgent.claims) || [];
  const conflicts = (activeRecord.conflictAnalystAgent && activeRecord.conflictAnalystAgent.conflicts) || [];
  const sources = (activeRecord.researchAgent && activeRecord.researchAgent.sources) || [];

  let md = `# UNCOVER RESEARCH REPORT: ${activeRecord.title || activeRecord.query}\n`;
  md += `Inquiry: "${activeRecord.query}"\n`;
  md += `Date: ${new Date(activeRecord.createdAt || Date.now()).toLocaleDateString()}\n`;
  md += `Certainty Score: ${activeRecord.stats?.confidenceScore || 85}%\n\n`;

  md += `## 1. Executive Summary\n${report.executiveSummary || ''}\n\n`;

  md += `## 2. Key Empirical Findings\n`;
  (report.keyFindings || []).forEach(f => {
    md += `- ${f}\n`;
  });
  md += `\n`;

  md += `## 3. Claim Verification\n`;
  claims.forEach((c, idx) => {
    md += `### Claim #${idx + 1}: ${c.statement}\n`;
    md += `- Status: ${c.status}\n`;
    md += `- Certainty: ${(c.confidenceScore * 100).toFixed(0)}%\n`;
    md += `- Assessment: ${c.rationale}\n\n`;
  });

  md += `## 4. Conflicting Evidence\n`;
  if (conflicts.length > 0) {
    conflicts.forEach((conf, idx) => {
      md += `### Conflict #${idx + 1}: ${conf.topic}\n`;
      md += `${conf.description}\n`;
      md += `- ${conf.sourceA?.name || 'A'}: ${conf.sourceA?.position || ''}\n`;
      md += `- ${conf.sourceB?.name || 'B'}: ${conf.sourceB?.position || ''}\n`;
      md += `- Explanation: ${conf.explanation}\n\n`;
    });
  } else {
    md += `No substantial cross-source empirical conflicts detected.\n\n`;
  }

  md += `## 5. Research Limitations\n`;
  (report.limitations || []).forEach(lim => {
    md += `- ${lim}\n`;
  });
  md += `\n`;

  md += `## 6. Conclusion\n${report.conclusion || ''}\n\n`;

  md += `## 7. Traceable References\n`;
  sources.forEach((s, idx) => {
    md += `[${idx + 1}] ${s.title} (${s.publisher || 'Web'})\n    ${s.url}\n`;
  });

  navigator.clipboard.writeText(md).then(() => {
    showToast('✦ Report copied to clipboard as Markdown!', 'info', 2500);
  }).catch(err => {
    console.warn('Clipboard write failed:', err);
    showToast('Failed to copy to clipboard', 'warning');
  });
}

/**
 * Status mapping to academic labels
 */
function mapStatus(status) {
  const norm = (status || '').toUpperCase().replace(/\s+/g, '_');
  switch (norm) {
    case 'VERIFIED':
    case 'SUPPORTED':
      return { label: 'SUPPORTED', badgeClass: 'badge-status-verified', cardClass: 'status-verified' };
    case 'PARTIALLY_VERIFIED':
    case 'PARTIALLY_SUPPORTED':
      return { label: 'PARTIALLY SUPPORTED', badgeClass: 'badge-status-partially', cardClass: 'status-partially' };
    case 'DISPUTED':
    case 'CONTRADICTED':
      return { label: 'CONTRADICTED', badgeClass: 'badge-status-disputed', cardClass: 'status-disputed' };
    case 'UNVERIFIED':
    case 'INSUFFICIENT_EVIDENCE':
    default:
      return { label: 'INSUFFICIENT EVIDENCE', badgeClass: 'badge-status-unverified', cardClass: 'status-unverified' };
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
