/**
 * UNCOVER - Homepage Controller
 * Handles inquiry submission, depth selection, char counter, demo mode toggle,
 * example topics, and Light/Dark theme switcher.
 */

import { StorageService } from './storage.js';
import { initThemeToggle } from './theme.js';

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initSearch();
  initDemoToggle();
  initExamplePills();
  initNavStartFocus();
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
      if (textSpan) textSpan.textContent = 'Starting...';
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
      label.textContent = isDemo ? 'Demo' : 'Live';
    }
  }
}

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
    setTimeout(() => input.focus(), 160);
  });
}
