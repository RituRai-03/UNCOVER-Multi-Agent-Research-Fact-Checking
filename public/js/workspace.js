/**
 * UNCOVER - Research Workspace Controller
 * Compact timeline driving 4 agents with elapsed timer, Cancel AbortController,
 * empty-result handling, partial-result preservation, and Light/Dark theme.
 */

import { MultiAgentOrchestrator } from './orchestrator.js';
import { StorageService } from './storage.js';
import { DEMO_DATASETS, getDemoDatasetById, findDemoDatasetByQuery } from './demoData.js';
import { showToast } from './main.js';
import { initThemeToggle } from './theme.js';

let orchestrator;
let autoRedirectTimer = null;
let elapsedInterval = null;
let pipelineStartMs = 0;
let activeAbortController = null;

// DOM References
let inquiryQueryEl;
let modeBadgeEl;
let pipelineStatusBadgeEl;
let progressFillEl;
let currentPhaseLabelEl;
let progressPercentLabelEl;
let noticeContainer;
let livePreviewBox;
let dossierBanner;
let viewReportBtn;
let redirectCountdownMsg;
let elapsedTimerBadge;
let cancelPipelineBtn;

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initElements();
  initCollapsibleLogs();
  initOrchestrator();
  loadAndStartPipeline();
});

function initElements() {
  inquiryQueryEl = document.getElementById('inquiryQueryText');
  modeBadgeEl = document.getElementById('modeBadge');
  pipelineStatusBadgeEl = document.getElementById('pipelineStatusBadge');
  progressFillEl = document.getElementById('workspaceProgressFill');
  currentPhaseLabelEl = document.getElementById('currentPhaseLabel');
  progressPercentLabelEl = document.getElementById('progressPercentLabel');
  noticeContainer = document.getElementById('workspaceNoticeContainer');
  livePreviewBox = document.getElementById('livePreviewBox');
  dossierBanner = document.getElementById('dossierReadyBanner');
  viewReportBtn = document.getElementById('viewReportBtn');
  redirectCountdownMsg = document.getElementById('redirectCountdownMsg');
  elapsedTimerBadge = document.getElementById('elapsedTimerBadge');
  cancelPipelineBtn = document.getElementById('cancelPipelineBtn');

  if (cancelPipelineBtn) {
    cancelPipelineBtn.addEventListener('click', () => {
      if (activeAbortController) {
        activeAbortController.abort();
      }
      stopElapsedTimer();
      cancelPipelineBtn.style.display = 'none';
    });
  }
}

function startElapsedTimer() {
  stopElapsedTimer();
  pipelineStartMs = Date.now();
  if (elapsedTimerBadge) elapsedTimerBadge.textContent = '0.0s';
  elapsedInterval = setInterval(() => {
    if (elapsedTimerBadge) {
      const sec = ((Date.now() - pipelineStartMs) / 1000).toFixed(1);
      elapsedTimerBadge.textContent = `${sec}s`;
    }
  }, 200);
}

function stopElapsedTimer() {
  if (elapsedInterval) {
    clearInterval(elapsedInterval);
    elapsedInterval = null;
  }
}

function initCollapsibleLogs() {
  document.querySelectorAll('.activity-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle');
      const box = document.getElementById(targetId);
      const textSpan = btn.querySelector('.toggle-text');
      const arrowSpan = btn.querySelector('.toggle-arrow');
      if (!box) return;

      const isHidden = box.style.display === 'none';
      box.style.display = isHidden ? 'block' : 'none';
      if (textSpan) textSpan.textContent = isHidden ? 'Hide logs' : 'Logs';
      if (arrowSpan) arrowSpan.innerHTML = isHidden ? '&utrif;' : '&dtrif;';
    });
  });
}

function initOrchestrator() {
  orchestrator = new MultiAgentOrchestrator();

  orchestrator.on('state_change', (summary) => {
    updateProgressUI(summary);
  });

  orchestrator.on('agent_start', ({ agentId, task }) => {
    setAgentRowState(agentId, 'running', 'RUNNING', task || 'Processing...');
  });

  orchestrator.on('agent_progress', ({ agentId, message }) => {
    appendAgentLog(agentId, message);
    updateAgentMessage(agentId, message);
  });

  orchestrator.on('agent_complete', ({ agentId, output }) => {
    setAgentRowState(agentId, 'completed', 'COMPLETED', `Finished (${((Date.now() - pipelineStartMs) / 1000).toFixed(1)}s)`);
    renderStagePreview(agentId, output);
  });

  orchestrator.on('empty_results', ({ query, reason }) => {
    stopElapsedTimer();
    if (cancelPipelineBtn) cancelPipelineBtn.style.display = 'none';
    if (pipelineStatusBadgeEl) {
      pipelineStatusBadgeEl.textContent = 'NO RESULTS';
      pipelineStatusBadgeEl.className = 'badge badge-status-partially';
    }
    if (currentPhaseLabelEl) currentPhaseLabelEl.textContent = 'Search returned 0 sources.';
    if (progressPercentLabelEl) progressPercentLabelEl.textContent = '0%';
    if (progressFillEl) progressFillEl.style.width = '100%';
    setAgentRowState('agent_research', 'completed', 'NO SOURCES', reason);

    if (noticeContainer) {
      noticeContainer.innerHTML = `
        <div class="card" style="margin-bottom: var(--space-5); border-left: 6px solid var(--color-warm-yellow);">
          <div class="badge badge-status-partially" style="margin-bottom: 8px;">EMPTY SEARCH RESULTS</div>
          <h3 style="margin-bottom: 6px; font-size: var(--text-lg);">No sources matched your query</h3>
          <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
            ${escapeHtml(reason)} Try shorter keywords, fewer constraints, or check spelling.
          </p>
          <div class="flex items-center gap-3" style="flex-wrap: wrap;">
            <a href="index.html" class="btn btn-primary btn-sm">Refine Query</a>
            <button type="button" class="btn btn-secondary btn-sm" id="retryLiveBtn">Retry Search</button>
          </div>
        </div>
      `;
      const retryBtn = document.getElementById('retryLiveBtn');
      if (retryBtn) retryBtn.addEventListener('click', () => loadAndStartPipeline(true));
    }
  });

  orchestrator.on('pipeline_complete', (finalDossier) => {
    stopElapsedTimer();
    if (cancelPipelineBtn) cancelPipelineBtn.style.display = 'none';

    StorageService.saveResearch(finalDossier);
    StorageService.setActiveResearch(finalDossier);

    if (pipelineStatusBadgeEl) {
      pipelineStatusBadgeEl.textContent = 'COMPLETED';
      pipelineStatusBadgeEl.className = 'badge badge-status-verified';
    }
    if (progressFillEl) progressFillEl.style.width = '100%';
    if (progressPercentLabelEl) progressPercentLabelEl.textContent = '100%';
    if (currentPhaseLabelEl) currentPhaseLabelEl.textContent = 'Report ready.';

    revealDossierBanner(finalDossier);
    showToast('Research report complete', 'info', 2500);
  });

  orchestrator.on('error', ({ message, agentId }) => {
    stopElapsedTimer();
    if (cancelPipelineBtn) cancelPipelineBtn.style.display = 'none';

    if (agentId) {
      setAgentRowState(agentId, 'failed', 'FAILED', message);
    }
    if (pipelineStatusBadgeEl) {
      pipelineStatusBadgeEl.textContent = 'HALTED';
      pipelineStatusBadgeEl.className = 'badge badge-status-disputed';
    }
  });
}

function renderStagePreview(agentId, output) {
  if (!livePreviewBox || !output) return;

  if (agentId === 'agent_research' && Array.isArray(output.sources) && output.sources.length > 0) {
    livePreviewBox.style.display = 'flex';
    const domains = output.sources.slice(0, 5).map(s => `<span class="preview-source-chip">${escapeHtml(s.publisher || s.title)}</span>`).join('');
    livePreviewBox.innerHTML = `
      <div class="text-mono" style="font-size: 11px; font-weight: 700;">LIVE PREVIEW &bull; ${output.sources.length} SOURCES &middot; ${(output.extractedClaims || []).length} CLAIMS</div>
      <div class="preview-chips-row">${domains}</div>
    `;
  } else if (agentId === 'agent_factchecker' && output.stats) {
    livePreviewBox.style.display = 'flex';
    const st = output.stats;
    const prevChips = livePreviewBox.querySelector('.preview-chips-row')?.outerHTML || '';
    livePreviewBox.innerHTML = `
      <div class="text-mono" style="font-size: 11px; font-weight: 700;">
        VERIFICATION PREVIEW &bull; ${st.verified} Verified &middot; ${st.partiallyVerified} Partial &middot; ${st.disputed} Disputed
      </div>
      ${prevChips}
    `;
  }
}

async function loadAndStartPipeline(bypassCache = false) {
  const urlParams = new URLSearchParams(window.location.search);
  const queryParam = urlParams.get('query');
  const demoIdParam = urlParams.get('demoId');
  const depthParam = urlParams.get('depth') || 'standard';
  const isDemo = urlParams.get('demo') === 'true' || urlParams.get('demo') === '1';

  const query = queryParam ? decodeURIComponent(queryParam).trim() : '';

  if (noticeContainer) noticeContainer.innerHTML = '';
  if (livePreviewBox) livePreviewBox.style.display = 'none';
  if (dossierBanner) dossierBanner.style.display = 'none';
  resetAllRows();

  if (!query && !demoIdParam) {
    if (cancelPipelineBtn) cancelPipelineBtn.style.display = 'none';
    if (noticeContainer) {
      noticeContainer.innerHTML = `
        <div class="card" style="margin-bottom: var(--space-5); text-align: center; padding: var(--space-8);">
          <h3 style="margin-bottom: var(--space-2);">No Research Inquiry Entered</h3>
          <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
            Enter a claim or research question on the homepage to start an investigation.
          </p>
          <a href="index.html" class="btn btn-primary btn-sm">Go to Search</a>
        </div>
      `;
    }
    return;
  }

  // LIVE MODE
  if (!isDemo) {
    if (inquiryQueryEl) inquiryQueryEl.textContent = `"${query}"`;
    if (modeBadgeEl) {
      modeBadgeEl.textContent = 'LIVE RESEARCH';
      modeBadgeEl.className = 'badge badge-brown';
    }

    activeAbortController = new AbortController();
    if (cancelPipelineBtn) cancelPipelineBtn.style.display = 'inline-flex';
    startElapsedTimer();

    try {
      await orchestrator.runInvestigation({
        query,
        depth: depthParam,
        isDemo: false,
        sampleData: null,
        signal: activeAbortController.signal,
        bypassCache
      });
    } catch (err) {
      handleLiveError(err, query);
    } finally {
      activeAbortController = null;
    }
    return;
  }

  // DEMO MODE
  let sampleData = null;
  if (demoIdParam) {
    sampleData = getDemoDatasetById(demoIdParam);
  } else if (query) {
    sampleData = findDemoDatasetByQuery(query);
  } else {
    sampleData = DEMO_DATASETS[0];
  }

  if (!sampleData && query) {
    if (inquiryQueryEl) inquiryQueryEl.textContent = `"${query}"`;
    if (modeBadgeEl) {
      modeBadgeEl.textContent = 'DEMO MODE';
      modeBadgeEl.className = 'badge badge-blue';
    }
    renderDemoSelectorNotice(query);
    return;
  }

  if (inquiryQueryEl) inquiryQueryEl.textContent = `"${sampleData.query}"`;
  if (modeBadgeEl) {
    modeBadgeEl.textContent = 'DEMO DATASET';
    modeBadgeEl.className = 'badge badge-blue';
  }
  startElapsedTimer();

  try {
    await orchestrator.runInvestigation({
      query: sampleData.query,
      depth: depthParam,
      isDemo: true,
      sampleData
    });
  } catch (err) {
    console.error('[Workspace] Demo error:', err);
    stopElapsedTimer();
  }
}

function handleLiveError(err, query) {
  stopElapsedTimer();
  if (cancelPipelineBtn) cancelPipelineBtn.style.display = 'none';

  const isCancelled = err.code === 'REQUEST_CANCELLED';
  const isSecrets = err.code === 'MISSING_API_SECRETS';
  const partial = err.partialOutputs || null;

  if (pipelineStatusBadgeEl) {
    pipelineStatusBadgeEl.textContent = isCancelled ? 'CANCELLED' : (isSecrets ? 'API KEYS NEEDED' : 'HALTED');
    pipelineStatusBadgeEl.className = isSecrets ? 'badge badge-blue' : 'badge badge-status-disputed';
  }
  if (currentPhaseLabelEl) {
    currentPhaseLabelEl.textContent = isCancelled ? 'Investigation cancelled by user.' : (err.message || 'Pipeline halted.');
  }

  if (!noticeContainer) return;

  const partialBtnHtml = (partial && partial.researchOutput && partial.researchOutput.sources.length > 0)
    ? `<button type="button" id="openPartialBtn" class="btn btn-accent btn-sm">Inspect Partial Evidence (${partial.researchOutput.sources.length} Sources)</button>`
    : '';

  noticeContainer.innerHTML = `
    <div class="card" style="margin-bottom: var(--space-5); border-left: 6px solid var(--color-coral);">
      <div class="flex items-center justify-between" style="margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
        <span class="badge ${isSecrets ? 'badge-blue' : 'badge-status-disputed'}">${isCancelled ? 'CANCELLED' : (err.code || 'ERROR')}</span>
      </div>
      <h3 style="margin-bottom: 6px; font-size: var(--text-base);">
        ${isCancelled ? 'Research investigation cancelled.' : escapeHtml(err.message || 'Pipeline encountered an error.')}
      </h3>
      <p style="font-size: var(--text-xs); margin-bottom: var(--space-4);">
        ${isSecrets ? 'Configure TAVILY_API_KEY and GEMINI_API_KEY on the backend or switch to Demo Mode.' : 'You can retry the request, open partial gathered evidence if available, or run an offline Demo benchmark.'}
      </p>
      <div class="flex items-center gap-3" style="flex-wrap: wrap;">
        <button type="button" id="retryLiveBtn" class="btn btn-primary btn-sm">Retry Investigation</button>
        ${partialBtnHtml}
        <a href="workspace.html?query=${encodeURIComponent(query)}&demo=true" class="btn btn-secondary btn-sm">Try Demo Mode</a>
        <a href="index.html" class="btn btn-outline btn-sm">New Search</a>
      </div>
    </div>
  `;

  const retryBtn = document.getElementById('retryLiveBtn');
  if (retryBtn) retryBtn.addEventListener('click', () => loadAndStartPipeline(true));

  const partialBtn = document.getElementById('openPartialBtn');
  if (partialBtn && partial) {
    partialBtn.addEventListener('click', () => {
      const partialDossier = buildPartialDossier(query, partial);
      StorageService.saveResearch(partialDossier);
      StorageService.setActiveResearch(partialDossier);
      window.location.href = `report.html?id=${encodeURIComponent(partialDossier.id)}`;
    });
  }
}

function buildPartialDossier(query, partial) {
  const sources = partial.researchOutput.sources || [];
  const claims = (partial.factCheckerOutput && partial.factCheckerOutput.claims) ||
    (partial.researchOutput.extractedClaims || []).map(c => ({
      ...c,
      status: 'UNVERIFIED',
      confidenceScore: 0.5,
      rationale: 'Preserved from Stage 1 before downstream interruption.'
    }));

  const verified = claims.filter(c => c.status === 'VERIFIED');
  const partiallyVerified = claims.filter(c => c.status === 'PARTIALLY_VERIFIED');
  const disputed = claims.filter(c => c.status === 'DISPUTED');
  const unverified = claims.filter(c => !['VERIFIED', 'PARTIALLY_VERIFIED', 'DISPUTED'].includes(c.status));

  return {
    id: 'partial_' + Date.now(),
    isDemo: false,
    demoLabel: 'PARTIAL LIVE RESULTS',
    title: `Partial Investigation: ${query}`,
    query,
    category: 'Live Partial Recovery',
    createdAt: new Date().toISOString(),
    topicImages: partial.researchOutput.topicImages || [],
    stats: {
      sourcesCount: sources.length,
      claimsTotal: claims.length,
      verifiedCount: verified.length,
      partiallyCount: partiallyVerified.length,
      disputedCount: disputed.length,
      unverifiedCount: unverified.length,
      conflictsCount: 0,
      confidenceScore: (partial.factCheckerOutput && partial.factCheckerOutput.stats && partial.factCheckerOutput.stats.overallConfidence) || 0
    },
    researchAgent: partial.researchOutput,
    factCheckerAgent: { claims },
    conflictAnalystAgent: { conflicts: [], consensusRating: 'MODERATE_DISPUTES' },
    reportGeneratorAgent: {
      dossierTitle: `Partial Investigation: ${query}`,
      executiveSummary: `Partial results preserved from ${sources.length} retrieved sources after a downstream interruption.`,
      keyFindings: claims.slice(0, 4).map(c => c.statement),
      limitations: ['Investigation interrupted before final synthesis; showing only real retrieved sources and claims.'],
      conclusion: 'Review the retrieved sources and claims below, or retry for full analysis.'
    }
  };
}

function renderDemoSelectorNotice(query) {
  if (!noticeContainer) return;
  noticeContainer.innerHTML = `
    <div class="card" style="margin-bottom: var(--space-5);">
      <span class="badge badge-blue" style="margin-bottom: 8px;">DEMO BENCHMARKS</span>
      <h3 style="margin-bottom: 4px; font-size: var(--text-base);">Choose a Verified Demonstration Topic</h3>
      <p style="font-size: var(--text-xs); margin-bottom: var(--space-4);">
        Demo Mode uses authentic pre-verified benchmarks. Select one below or turn off Demo Mode for live search on "<em>${escapeHtml(query)}</em>":
      </p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px;">
        <a href="workspace.html?demoId=demo_ai_education&demo=true" class="btn btn-secondary btn-sm">Generative AI in Education</a>
        <a href="workspace.html?demoId=demo_solar_capacity_2024&demo=true" class="btn btn-secondary btn-sm">Global Solar 2 TW Milestone</a>
        <a href="workspace.html?demoId=demo_social_media_attention&demo=true" class="btn btn-secondary btn-sm">Social Media &amp; Attention</a>
      </div>
    </div>
  `;
}

function updateProgressUI(summary) {
  const step = summary.currentStep || 0;
  const pct = Math.min(Math.round((step / 4) * 100), 100);

  if (progressFillEl) progressFillEl.style.width = `${Math.max(pct, 5)}%`;
  if (progressPercentLabelEl) progressPercentLabelEl.textContent = `${pct}%`;

  const honestStageLabels = [
    'Searching sources...',
    'Searching sources...',
    'Verifying claims...',
    'Analyzing evidence...',
    'Preparing report...'
  ];

  if (currentPhaseLabelEl) {
    currentPhaseLabelEl.textContent = honestStageLabels[step] || 'Preparing report...';
  }

  if (pipelineStatusBadgeEl && summary.pipelineStatus === 'RUNNING') {
    pipelineStatusBadgeEl.textContent = 'RUNNING';
    pipelineStatusBadgeEl.className = 'badge badge-blue';
  }
}

function setAgentRowState(agentId, stateClass, statusLabel, message) {
  const row = document.getElementById(`row_${agentId}`);
  const statusTag = document.getElementById(`status_${agentId}`);
  const msgEl = document.getElementById(`msg_${agentId}`);

  if (row) {
    row.classList.remove('state-pending', 'state-running', 'state-completed', 'state-failed');
    row.classList.add(`state-${stateClass}`);
  }
  if (statusTag) statusTag.textContent = statusLabel;
  if (msgEl && message) msgEl.textContent = message;
}

function updateAgentMessage(agentId, message) {
  const msgEl = document.getElementById(`msg_${agentId}`);
  if (msgEl && message) msgEl.textContent = message;
}

function appendAgentLog(agentId, message) {
  const logStream = document.getElementById(`logs_${agentId}`);
  if (!logStream) return;

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
  logStream.appendChild(entry);
  logStream.scrollTop = logStream.scrollHeight;
}

function resetAllRows() {
  ['agent_research', 'agent_factchecker', 'agent_conflict', 'agent_report'].forEach(id => {
    setAgentRowState(id, 'pending', 'PENDING', 'Waiting...');
    const logStream = document.getElementById(`logs_${id}`);
    if (logStream) logStream.innerHTML = '<div class="log-entry text-muted">Ready...</div>';
  });
}

function revealDossierBanner(dossier) {
  if (!dossierBanner) return;
  dossierBanner.style.display = 'block';
  dossierBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const reportUrl = `report.html?id=${encodeURIComponent(dossier.id)}`;
  if (viewReportBtn) viewReportBtn.href = reportUrl;

  let countdown = 1;
  if (redirectCountdownMsg) redirectCountdownMsg.textContent = 'Opening visual report...';

  autoRedirectTimer = setInterval(() => {
    countdown -= 1;
    if (countdown <= 0) {
      clearInterval(autoRedirectTimer);
      window.location.href = reportUrl;
    }
  }, 900);

  if (viewReportBtn) {
    viewReportBtn.addEventListener('click', () => clearInterval(autoRedirectTimer));
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>'"]/g,
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
