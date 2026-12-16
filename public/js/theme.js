/**
 * UNCOVER - Global Theme Manager
 * Persists Light / Dark theme preference in LocalStorage, respects OS preference
 * when unset, prevents flashing via early head initialization, and wires UI toggles.
 */

export const THEME_STORAGE_KEY = 'uncover_theme_preference';

export function getPreferredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) {}
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', normalized);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', normalized === 'dark' ? '#171923' : '#F7F6F2');
    }
  }
  updateToggleButtons(normalized);
  return normalized;
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || getPreferredTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch (e) {}
  return applyTheme(next);
}

function updateToggleButtons(theme) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    btn.setAttribute('title', isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode');
    const labelEl = btn.querySelector('.theme-toggle-text');
    if (labelEl) labelEl.textContent = isDark ? 'Dark' : 'Light';
  });
}

export function initThemeToggle() {
  const current = applyTheme(getPreferredTheme());
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    if (btn.dataset.themeBound === 'true') return;
    btn.dataset.themeBound = 'true';
    btn.addEventListener('click', () => {
      toggleTheme();
    });
  });
  updateToggleButtons(current);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeToggle);
  } else {
    initThemeToggle();
  }
}
