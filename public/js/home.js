/**
 * UNCOVER - Homepage Controller
 * Handles inquiry submission, depth selection, char counter, demo mode toggle,
 * recent local investigations archive, and scroll-reveal animations.
 */

import { StorageService } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
  initSearch();
  initDemoToggle();
  initExamplePills();
  initNavStartFocus();
  renderRecentInvestigations();
  initScrollReveals();
});

function initSearch() {
  const form = document.getElementById('scholarSearchForm');
  const input = document.getElementById('scholarSearchInput');
  const clearBtn = document.getElementById('scholarClearBtn');
  const errorBanner = document.getElementById('scholarErrorBanner');
  const submitBtn = document.getElementById('scholarSubmitBtn');
  const counterEl = document.getElementById('queryCounter');
  const depthSelect = document.getElementById('researchDepth');

  if (!form || !input) return;

  const updateCounterAndClear = () => {
    const len = input.value.length;
    if (counterEl) {
      counterEl.textContent = `${len} / 500`;
    }
    if (clearBtn) {
      clearBtn.style.display = input.value.trim().length > 0 ? 'flex' : 'none';
    }
  };

  updateCounterAndClear();

  input.addEventListener('input', () => {
    updateCounterAndClear();
    hideError();
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      input.focus();
      updateCounterAndClear();
      hideError();
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    executeSearch();
  });

  function executeSearch() {
    const rawQuery = input.value.trim();

    if (!rawQuery) {
      showError('Please enter a research topic, question, or claim to investigate.');
      input.focus();
      return;
    }

    if (rawQuery.length < 3) {
      showError('Research query must be at least 3 characters long.');
      input.focus();
      return;
    }

    if (rawQuery.length > 500) {
      showError('Research query cannot exceed 500 characters.');
      input.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('loading');
      const textSpan = submitBtn.querySelector('.btn-text');
      if (textSpan) textSpan.textContent = 'Dispatching...';
    }

    const demoCheckbox = document.getElementById('demoModeCheckbox');
    const isDemo = demoCheckbox ? demoCheckbox.checked : false;
    const depth = depthSelect ? depthSelect.value : 'standard';

    const encoded = encodeURIComponent(rawQuery);
    window.location.href = `workspace.html?query=${encoded}&demo=${isDemo}&depth=${encodeURIComponent(depth)}`;
  }

  function showError(msg) {
    if (errorBanner) {
      errorBanner.textContent = msg;
      errorBanner.style.display = 'block';
    }
  }

  function hideError() {
    if (errorBanner) {
      errorBanner.style.display = 'none';
      errorBanner.textContent = '';
    }
  }
}

/**
 * Demo Mode Toggle handling
 */
function initDemoToggle() {
  const checkbox = document.getElementById('demoModeCheckbox');
  const label = document.getElementById('demoModeLabel');
  if (!checkbox) return;

  const settings = StorageService.getSettings();
  checkbox.checked = settings.demoModeDefault === true;
  updateLabel(checkbox.checked);

  checkbox.addEventListener('change', () => {
    StorageService.saveSettings({ demoModeDefault: checkbox.checked });
    updateLabel(checkbox.checked);
  });

  function updateLabel(isDemo) {
    if (label) {
      label.textContent = isDemo ? 'Demo Mode' : 'Live Research';
      label.style.color = isDemo ? '#2949B8' : '#242522';
    }
  }
}

/**
 * Clickable Example Quest Pills
 */
function initExamplePills() {
  const pills = document.querySelectorAll('.scholar-example-pill');
  const input = document.getElementById('scholarSearchInput');
  const form = document.getElementById('scholarSearchForm');
  const clearBtn = document.getElementById('scholarClearBtn');
  const counterEl = document.getElementById('queryCounter');

  pills.forEach(pill => {
    pill.addEventListener('click', () => {
      const q = pill.getAttribute('data-query');
      if (!q || !input) return;

      input.value = q;
      if (counterEl) counterEl.textContent = `${q.length} / 500`;
      if (clearBtn) clearBtn.style.display = 'flex';
      input.focus();

      if (form) {
        form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
  });
}

function initNavStartFocus() {
  const navBtn = document.getElementById('navStartBtn');
  const input = document.getElementById('scholarSearchInput');
  if (!navBtn || !input) return;

  navBtn.addEventListener('click', () => {
    setTimeout(() => input.focus(), 180);
  });
}

/**
 * Render up to 3 recent saved investigations cleanly from LocalStorage
 */
function renderRecentInvestigations() {
  const listEl = document.getElementById('recentResearchList');
  if (!listEl) return;

  const history = StorageService.getHistory();
  if (!history || history.length === 0) return;

  const topThree = history.slice(0, 3);
  listEl.innerHTML = topThree.map(item => {
    const isDemo = item.isDemo !== false;
    const stats = item.stats || {};
    const title = item.title || item.query || 'Investigation Dossier';
    const verified = stats.verifiedCount ?? 0;
    const disputed = stats.disputedCount ?? 0;

    return `
      <a href="report.html?id=${encodeURIComponent(item.id)}" class="recent-dossier-card">
        <div class="recent-card-meta">
          <span class="badge ${isDemo ? 'badge-blue' : 'badge-brown'}" style="font-size: 10px;">
            ${isDemo ? 'DEMO' : 'LIVE'}
          </span>
          <span class="text-mono" style="font-size: 11px; color: var(--color-pencil-grey);">
            ${verified} Verified &middot; ${disputed} Disputed
          </span>
        </div>
        <h3 class="recent-card-title">${escapeHtml(title)}</h3>
        <span class="recent-card-cta">Open Dossier &rarr;</span>
      </a>
    `;
  }).join('');
}

function initScrollReveals() {
  const elements = document.querySelectorAll('.reveal-on-scroll');
  if (!elements.length) return;

  if (typeof IntersectionObserver === 'undefined') {
    elements.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  elements.forEach(el => observer.observe(el));
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
