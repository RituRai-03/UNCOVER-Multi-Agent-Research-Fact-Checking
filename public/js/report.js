/**
 * UNCOVER - Concise Visual Report Controller (Light & Dark Mode)
 * Sections:
 * A. Research Overview
 * B. Key Findings (+ Topic Visual Evidence / SVG Network Diagram)
 * C. Claim Verification
 * D. Supporting Evidence (+ Source Authority Chart)
 * E. Conflicting Evidence
 * F. Final Conclusion & Limitations
 * G. Sources
 */

import { StorageService } from './storage.js';
import { getDemoDatasetById, DEMO_DATASETS } from './demoData.js';
import { showToast } from './main.js';
import { initThemeToggle } from './theme.js';

let activeRecord = null;
let currentClaimFilter = 'ALL';

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initReport();
  initActions();
});

function initReport() {
  const urlParams = new URLSearchParams(window.location.search);
  const reportId = urlParams.get('id');

  if (reportId) {
    activeRecord = StorageService.getResearchById(reportId) || getDemoDatasetById(reportId);
  }
  if (!activeRecord) {
    activeRecord = StorageService.getActiveResearch() || DEMO_DATASETS[0];
  }

  renderReport(activeRecord);
  attachListeners();
}

function initActions() {
  const copyBtn = document.getElementById('copyReportBtn');
  const printBtn = document.getElementById('printReportBtn');

  if (copyBtn) copyBtn.addEventListener('click', handleCopyReport);
  if (printBtn) printBtn.addEventListener('click', () => window.print());
}

function renderReport(record) {
  const container = document.getElementById('reportContentArea');
  if (!container || !record) return;

  const isDemo = record.isDemo !== false;
  const stats = record.stats || {};
  const report = record.reportGeneratorAgent || {};
  const claims = (record.factCheckerAgent && record.factCheckerAgent.claims) || [];
  const conflicts = (record.conflictAnalystAgent && record.conflictAnalystAgent.conflicts) || [];
  const sources = (record.researchAgent && record.researchAgent.sources) || report.sources || [];
  const topicImages = record.topicImages || record.researchAgent?.topicImages || report.topicImages || [];

  const verifiedCount = stats.verifiedCount ?? claims.filter(c => isVerified(c.status)).length;
  const partiallyCount = stats.partiallyCount ?? claims.filter(c => isPartially(c.status)).length;
  const disputedCount = stats.disputedCount ?? claims.filter(c => isDisputed(c.status)).length;
  const unverifiedCount = stats.unverifiedCount ?? claims.filter(c => isUnverified(c.status)).length;
  const totalClaims = claims.length || 1;

  // SVG Donut Arc Lengths
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const lenVerified = (verifiedCount / totalClaims) * circ;
  const lenPartially = (partiallyCount / totalClaims) * circ;
  const lenDisputed = (disputedCount / totalClaims) * circ;
  const lenUnverified = (unverifiedCount / totalClaims) * circ;

  const dateStr = record.createdAt ? new Date(record.createdAt).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric'
  }) : 'Published';

  const keyFindings = (report.keyFindings && report.keyFindings.length > 0)
    ? report.keyFindings.slice(0, 5)
    : claims.slice(0, 4).map(c => c.statement);

  const supportingQuotes = collectSupportingEvidence(claims, sources);
  const limitations = Array.isArray(report.limitations) ? report.limitations : [];

  container.innerHTML = `
    <div class="report-header-meta">
      <div class="flex items-center gap-2">
        <span class="badge ${isDemo ? 'badge-blue' : 'badge-brown'}">
          ${isDemo ? 'DEMO BENCHMARK' : (record.demoLabel || 'LIVE RESEARCH')}
        </span>
        ${record.category ? `<span class="badge" style="background: var(--bg-surface-2); color: var(--text-primary);">${escapeHtml(record.category)}</span>` : ''}
      </div>
      <span class="text-mono" style="font-size: 11px; color: var(--text-muted);">${dateStr}</span>
    </div>

    <h1 class="report-main-title">${escapeHtml(record.title || report.dossierTitle || record.query)}</h1>

    <div class="report-inquiry-box">
      <div class="text-mono" style="font-size: 10.5px; font-weight: 700; color: var(--accent-blue); margin-bottom: 4px;">RESEARCH TOPIC</div>
      <div style="font-weight: 600; color: var(--text-primary);">"${escapeHtml(record.query)}"</div>
    </div>

    ${report.partialWarning ? `
      <div class="badge badge-status-partially" style="display: flex; width: 100%; justify-content: flex-start; padding: 10px 14px; margin-bottom: var(--space-5);">
        Partial synthesis notice: ${escapeHtml(report.partialWarning)}
      </div>
    ` : ''}

    <nav class="report-nav-pill-strip" aria-label="Report Sections">
      <a href="#sec-overview" class="report-nav-pill">A. Overview</a>
      <a href="#sec-findings" class="report-nav-pill">B. Key Findings</a>
      <a href="#sec-claims" class="report-nav-pill">C. Claims (${claims.length})</a>
      <a href="#sec-evidence" class="report-nav-pill">D. Supporting Evidence</a>
      <a href="#sec-conflicts" class="report-nav-pill">E. Conflicts (${conflicts.length})</a>
      <a href="#sec-conclusion" class="report-nav-pill">F. Conclusion</a>
      <a href="#sec-sources" class="report-nav-pill">G. Sources (${sources.length})</a>
    </nav>

    <!-- A. RESEARCH OVERVIEW -->
    <section class="dossier-section" id="sec-overview">
      <div class="dossier-section-head">
        <span class="section-letter-chip">A</span>
        <h2 class="dossier-section-title">Research Overview</h2>
      </div>

      <div class="overview-visual-grid">
        <div>
          <p class="report-summary-text">${escapeHtml(report.executiveSummary || 'Evidence compiled from retrieved web sources.')}</p>
          <div class="report-stats-grid">
            <div class="report-stat-card">
              <div class="report-stat-num">${sources.length}</div>
              <div class="report-stat-label">Sources</div>
            </div>
            <div class="report-stat-card">
              <div class="report-stat-num" style="color: var(--status-verified-accent);">${verifiedCount}</div>
              <div class="report-stat-label">Verified</div>
            </div>
            <div class="report-stat-card">
              <div class="report-stat-num" style="color: var(--status-disputed-accent);">${disputedCount}</div>
              <div class="report-stat-label">Disputed</div>
            </div>
            <div class="report-stat-card">
              <div class="report-stat-num">${stats.confidenceScore ?? 0}%</div>
              <div class="report-stat-label">Certainty</div>
            </div>
          </div>
        </div>

        <div class="donut-overview-card">
          <div class="chart-donut-wrap">
            <svg class="chart-donut-svg" viewBox="0 0 130 130" aria-label="Claim verification distribution">
              <circle cx="65" cy="65" r="${radius}" fill="none" stroke="var(--bg-surface)" stroke-width="14" />
              ${lenVerified > 0 ? `<circle class="chart-segment" data-filter="VERIFIED" cx="65" cy="65" r="${radius}" fill="none" stroke="#B9DCC4" stroke-width="14" stroke-dasharray="${lenVerified.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="0" />` : ''}
              ${lenPartially > 0 ? `<circle class="chart-segment" data-filter="PARTIALLY" cx="65" cy="65" r="${radius}" fill="none" stroke="#FFD66B" stroke-width="14" stroke-dasharray="${lenPartially.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-lenVerified).toFixed(1)}" />` : ''}
              ${lenDisputed > 0 ? `<circle class="chart-segment" data-filter="DISPUTED" cx="65" cy="65" r="${radius}" fill="none" stroke="#FF927D" stroke-width="14" stroke-dasharray="${lenDisputed.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-(lenVerified + lenPartially)).toFixed(1)}" />` : ''}
              ${lenUnverified > 0 ? `<circle class="chart-segment" data-filter="UNVERIFIED" cx="65" cy="65" r="${radius}" fill="none" stroke="#C8B5F0" stroke-width="14" stroke-dasharray="${lenUnverified.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-(lenVerified + lenPartially + lenDisputed)).toFixed(1)}" />` : ''}
            </svg>
            <div class="chart-donut-center">
              <span class="chart-donut-percent">${claims.length}</span>
              <span class="chart-donut-sub">Claims</span>
            </div>
          </div>
          <div class="text-mono" style="font-size: 10.5px; color: var(--text-secondary); text-align: center;">
            Click a chart ring or pill below to filter claims
          </div>
        </div>
      </div>
    </section>

    <!-- B. KEY FINDINGS & VISUAL EVIDENCE -->
    <section class="dossier-section" id="sec-findings">
      <div class="dossier-section-head">
        <span class="section-letter-chip" style="background: var(--color-mint);">B</span>
        <h2 class="dossier-section-title">Key Findings &amp; Visual Evidence</h2>
      </div>

      <div class="findings-visual-grid">
        <ul class="findings-bullet-list">
          ${keyFindings.map((item, idx) => `
            <li>
              <span class="finding-index-pill">0${idx + 1}</span>
              <span>${escapeHtml(item)}</span>
            </li>
          `).join('')}
        </ul>

        <div class="visual-evidence-panel">
          ${renderVisualEvidenceBlock(record.query, topicImages, claims, sources)}
        </div>
      </div>
    </section>

    <!-- C. CLAIM VERIFICATION -->
    <section class="dossier-section" id="sec-claims">
      <div class="dossier-section-head">
        <span class="section-letter-chip" style="background: var(--color-sky-blue);">C</span>
        <h2 class="dossier-section-title">Claim Verification</h2>
      </div>

      <div class="claims-filter-strip">
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'ALL' ? 'active' : ''}" data-filter="ALL">All (${claims.length})</button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'VERIFIED' ? 'active' : ''}" data-filter="VERIFIED">Verified (${verifiedCount})</button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'PARTIALLY' ? 'active' : ''}" data-filter="PARTIALLY">Partially (${partiallyCount})</button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'DISPUTED' ? 'active' : ''}" data-filter="DISPUTED">Disputed (${disputedCount})</button>
        <button type="button" class="claims-filter-btn ${currentClaimFilter === 'UNVERIFIED' ? 'active' : ''}" data-filter="UNVERIFIED">Unsupported (${unverifiedCount})</button>
      </div>

      <div id="claimsListContainer">
        ${renderClaimsHtml(claims, currentClaimFilter, sources)}
      </div>
    </section>

    <!-- D. SUPPORTING EVIDENCE -->
    <section class="dossier-section" id="sec-evidence">
      <div class="dossier-section-head">
        <span class="section-letter-chip" style="background: var(--color-lavender);">D</span>
        <h2 class="dossier-section-title">Supporting Evidence</h2>
      </div>

      ${supportingQuotes.length > 0 ? `
        <div class="evidence-quotes-grid">
          ${supportingQuotes.slice(0, 4).map(ev => `
            <div class="evidence-quote-card">
              <div class="evidence-quote-body">&ldquo;${escapeHtml(ev.quote)}&rdquo;</div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-mono" style="font-size: 11px; color: var(--text-muted);">${escapeHtml(ev.publisher)}</span>
                ${ev.url ? `<a href="${escapeHtml(ev.url)}" target="_blank" rel="noopener noreferrer" class="text-mono" style="font-size: 11px; font-weight: 700;">Source &rarr;</a>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      ` : '<p class="report-summary-text">Direct supporting evidence is linked inside each verified claim and the source directory below.</p>'}

      ${sources.length > 0 ? renderSourceAuthorityChart(sources) : ''}
    </section>

    <!-- E. CONFLICTING EVIDENCE -->
    <section class="dossier-section" id="sec-conflicts">
      <div class="dossier-section-head">
        <span class="section-letter-chip" style="background: var(--color-coral);">E</span>
        <h2 class="dossier-section-title">Conflicting Evidence</h2>
      </div>
      ${renderConflictsHtml(conflicts)}
    </section>

    <!-- F. FINAL CONCLUSION & LIMITATIONS -->
    <section class="dossier-section" id="sec-conclusion">
      <div class="dossier-section-head">
        <span class="section-letter-chip">F</span>
        <h2 class="dossier-section-title">Final Conclusion</h2>
      </div>
      <div class="conclusion-box">
        <p style="font-weight: 600; color: var(--text-primary); margin-bottom: ${limitations.length ? '10px' : '0'};">
          ${escapeHtml(report.conclusion || 'Synthesis based on the retrieved evidence above.')}
        </p>
        ${limitations.length > 0 ? `
          <div class="text-mono" style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Key Limitations</div>
          <ul class="limitations-list">
            ${limitations.map(lim => `<li>${escapeHtml(lim)}</li>`).join('')}
          </ul>
        ` : ''}
      </div>
    </section>

    <!-- G. SOURCES -->
    <section class="dossier-section" id="sec-sources" style="margin-bottom: 0;">
      <div class="dossier-section-head">
        <span class="section-letter-chip" style="background: var(--color-sky-blue);">G</span>
        <h2 class="dossier-section-title">Sources (${sources.length})</h2>
      </div>
      ${renderSourcesGrid(sources)}
    </section>
  `;
}

function renderVisualEvidenceBlock(query, topicImages, claims, sources) {
  const validImages = (topicImages || []).filter(img => img && img.url && img.url.startsWith('http')).slice(0, 2);

  if (validImages.length > 0) {
    return `
      <div class="text-mono" style="font-size: 10.5px; font-weight: 700; margin-bottom: 8px; color: var(--text-muted);">RETRIEVED TOPIC VISUALS</div>
      <div class="topic-images-grid">
        ${validImages.map(img => `
          <figure class="topic-image-figure">
            <img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.description || query)}" loading="lazy" onerror="this.closest('figure').style.display='none'">
            <figcaption class="topic-image-caption">${escapeHtml((img.description || query).slice(0, 80))}</figcaption>
          </figure>
        `).join('')}
      </div>
    `;
  }

  // Clean data-driven SVG Evidence Map diagram when no source images are returned
  const claimNodes = claims.slice(0, 3);
  return `
    <div class="text-mono" style="font-size: 10.5px; font-weight: 700; margin-bottom: 8px; color: var(--text-muted);">EVIDENCE TOPOLOGY DIAGRAM</div>
    <svg viewBox="0 0 320 210" style="width: 100%; height: auto; display: block;" fill="none" aria-label="Evidence diagram connecting inquiry, claims, and sources">
      <rect x="60" y="10" width="200" height="36" rx="8" fill="#426BFF" stroke="#242522" stroke-width="2"/>
      <text x="160" y="32" text-anchor="middle" font-family="var(--font-display)" font-size="11" font-weight="700" fill="#FFFFFF">${escapeHtml(query.slice(0, 26))}...</text>
      ${claimNodes.map((c, i) => {
        const y = 76 + i * 44;
        const fill = isDisputed(c.status) ? '#FF927D' : (isVerified(c.status) ? '#B9DCC4' : '#FFD66B');
        return `
          <line x1="160" y1="46" x2="70" y2="${y + 15}" stroke="var(--border-strong)" stroke-width="1.5" stroke-dasharray="3 3"/>
          <rect x="14" y="${y}" width="292" height="32" rx="6" fill="${fill}" stroke="#242522" stroke-width="1.8"/>
          <text x="24" y="${y + 20}" font-family="var(--font-mono)" font-size="9.5" font-weight="700" fill="#242522">${escapeHtml(c.statement.slice(0, 42))}...</text>
        `;
      }).join('')}
      <text x="160" y="204" text-anchor="middle" font-family="var(--font-mono)" font-size="9" fill="var(--text-muted)">Grounded across ${sources.length} web citations</text>
    </svg>
  `;
}

function renderClaimsHtml(claims, filter, sources) {
  let filtered = claims;
  if (filter === 'VERIFIED') filtered = claims.filter(c => isVerified(c.status));
  else if (filter === 'PARTIALLY') filtered = claims.filter(c => isPartially(c.status));
  else if (filter === 'DISPUTED') filtered = claims.filter(c => isDisputed(c.status));
  else if (filter === 'UNVERIFIED') filtered = claims.filter(c => isUnverified(c.status));

  if (!filtered.length) {
    return `<p class="report-summary-text">No claims match filter "${escapeHtml(filter)}".</p>`;
  }

  return filtered.map((c, idx) => {
    const meta = mapStatus(c.status);
    const refIds = [...new Set([...(c.supportingSources || []), ...(c.contradictingSources || [])])];

    return `
      <div class="claim-item-card ${meta.cardClass}">
        <div class="claim-header-row">
          <span class="badge ${meta.badgeClass}">${meta.label}</span>
          <span class="text-mono" style="font-size: 11px; color: var(--text-muted);">Claim #${idx + 1}</span>
        </div>
        <div class="claim-statement">${escapeHtml(c.statement)}</div>
        ${c.rationale ? `<div class="claim-rationale">${escapeHtml(c.rationale)}</div>` : ''}
        ${refIds.length > 0 ? `
          <div class="claim-source-tags">
            ${refIds.map(sid => {
              const src = sources.find(s => s.id === sid);
              const label = src ? `${src.citationKey || sid} ${src.publisher}` : sid;
              return src && src.url
                ? `<a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="source-ref-pill">${escapeHtml(label)} &#8599;</a>`
                : `<span class="source-ref-pill">${escapeHtml(label)}</span>`;
            }).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function renderSourceAuthorityChart(sources) {
  return `
    <div class="domain-bars-box">
      <div class="text-mono" style="font-size: 11px; font-weight: 700; color: var(--text-muted);">SOURCE RELEVANCE DISTRIBUTION</div>
      ${sources.slice(0, 5).map(s => {
        const pct = Math.round((s.authorityScore || 0.8) * 100);
        return `
          <div class="domain-bar-row">
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(s.publisher || s.title)}</span>
            <div class="domain-bar-track"><div class="domain-bar-fill" style="width: ${pct}%;"></div></div>
            <span style="text-align: right; font-weight: 700;">${pct}%</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderConflictsHtml(conflicts) {
  if (!conflicts || conflicts.length === 0) {
    return `
      <div class="conflict-comparison-card">
        <span class="badge badge-status-verified" style="margin-bottom: 6px;">NO DIRECT CONTRADICTIONS</span>
        <p style="font-size: 0.92rem;">Retrieved sources are largely consistent on the primary empirical facts for this inquiry.</p>
      </div>
    `;
  }

  return conflicts.map(conf => `
    <div class="conflict-comparison-card">
      <div class="flex items-center justify-between gap-2" style="margin-bottom: 6px; flex-wrap: wrap;">
        <strong style="font-size: 1rem;">${escapeHtml(conf.topic)}</strong>
        <span class="badge badge-status-disputed">${escapeHtml(conf.severity || 'MODERATE')}</span>
      </div>
      <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 8px;">${escapeHtml(conf.description)}</p>
      <div class="conflict-two-cols">
        <div class="perspective-box perspective-a">
          <div class="text-mono" style="font-size: 10px; font-weight: 700; margin-bottom: 4px;">PERSPECTIVE A &middot; ${escapeHtml(conf.sourceA?.name || 'Source A')}</div>
          <div>${escapeHtml(conf.sourceA?.position || 'N/A')}</div>
        </div>
        <div class="perspective-box perspective-b">
          <div class="text-mono" style="font-size: 10px; font-weight: 700; margin-bottom: 4px;">PERSPECTIVE B &middot; ${escapeHtml(conf.sourceB?.name || 'Source B')}</div>
          <div>${escapeHtml(conf.sourceB?.position || 'N/A')}</div>
        </div>
      </div>
      <div style="font-size: 0.84rem; color: var(--text-secondary);">
        <strong>Uncertainty note:</strong> ${escapeHtml(conf.explanation)}
      </div>
    </div>
  `).join('');
}

function renderSourcesGrid(sources) {
  if (!sources || sources.length === 0) {
    return '<p class="report-summary-text">No web sources available.</p>';
  }
  return `
    <div class="sources-clean-grid">
      ${sources.map((s, idx) => `
        <div class="source-clean-card">
          <div>
            <div class="source-clean-meta">${escapeHtml(s.citationKey || `[${idx + 1}]`)} &middot; ${escapeHtml(s.publisher || 'Web')}${s.publishDate ? ` &middot; ${escapeHtml(s.publishDate)}` : ''}</div>
            <div class="source-clean-title">${escapeHtml(s.title)}</div>
          </div>
          <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="text-mono" style="font-size: 11px; font-weight: 700;">
            Visit Source &#8599;
          </a>
        </div>
      `).join('')}
    </div>
  `;
}

function collectSupportingEvidence(claims, sources) {
  const list = [];
  claims.forEach(c => {
    if (Array.isArray(c.evidenceQuotes)) {
      c.evidenceQuotes.forEach(eq => {
        if (!eq || !eq.quote) return;
        const src = sources.find(s => s.id === eq.sourceId);
        list.push({
          quote: eq.quote,
          publisher: src ? src.publisher : (eq.sourceId || 'Source'),
          url: src ? src.url : null
        });
      });
    }
  });
  return list;
}

function attachListeners() {
  const container = document.getElementById('reportContentArea');
  if (!container) return;

  container.addEventListener('click', (e) => {
    const filterEl = e.target.closest('[data-filter]');
    if (filterEl) {
      currentClaimFilter = filterEl.getAttribute('data-filter') || 'ALL';
      const claims = (activeRecord.factCheckerAgent && activeRecord.factCheckerAgent.claims) || [];
      const sources = (activeRecord.researchAgent && activeRecord.researchAgent.sources) || [];
      const claimsBox = document.getElementById('claimsListContainer');
      if (claimsBox) claimsBox.innerHTML = renderClaimsHtml(claims, currentClaimFilter, sources);
      document.querySelectorAll('.claims-filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-filter') === currentClaimFilter);
      });
    }
  });
}

async function handleCopyReport() {
  if (!activeRecord) return;
  const r = activeRecord.reportGeneratorAgent || {};
  const text = `UNCOVER REPORT: ${activeRecord.title || activeRecord.query}\n\nSUMMARY:\n${r.executiveSummary || ''}\n\nCONCLUSION:\n${r.conclusion || ''}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Report copied to clipboard', 'info');
  } catch (e) {
    showToast('Copy failed', 'warning');
  }
}

function isVerified(s) { return (s || '').toUpperCase() === 'VERIFIED'; }
function isPartially(s) { return (s || '').toUpperCase().includes('PARTIAL'); }
function isDisputed(s) { return (s || '').toUpperCase() === 'DISPUTED'; }
function isUnverified(s) { return !isVerified(s) && !isPartially(s) && !isDisputed(s); }

function mapStatus(s) {
  if (isVerified(s)) return { label: 'Verified', badgeClass: 'badge-status-verified', cardClass: 'status-verified' };
  if (isPartially(s)) return { label: 'Partially supported', badgeClass: 'badge-status-partially', cardClass: 'status-partially' };
  if (isDisputed(s)) return { label: 'Disputed', badgeClass: 'badge-status-disputed', cardClass: 'status-disputed' };
  return { label: 'Unsupported', badgeClass: 'badge-status-unverified', cardClass: 'status-unverified' };
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>'"]/g,
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
