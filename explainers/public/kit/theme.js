const KEY = 'ek-theme';
const ORDER = ['system', 'light', 'dark'];
const root = document.documentElement;
const media = matchMedia('(prefers-color-scheme: dark)');

function stored() {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function effectiveTheme() {
  const pref = root.dataset.theme;
  if (pref === 'light' || pref === 'dark') return pref;
  return media.matches ? 'dark' : 'light';
}

function apply(pref) {
  if (pref === 'system') delete root.dataset.theme;
  else root.dataset.theme = pref;
  root.dataset.themePref = pref;
  try {
    if (pref === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, pref);
  } catch { /* storage may be blocked in iframes */ }
  document.querySelectorAll('[data-action="theme"]').forEach((btn) => {
    btn.setAttribute('aria-label', `Theme: ${pref}. Click to change.`);
  });
  window.dispatchEvent(new CustomEvent('ek:themechange', { detail: { theme: effectiveTheme() } }));
}

export function initTheme() {
  apply(stored());
  media.addEventListener('change', () => {
    if (stored() === 'system') apply('system');
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('[data-action="theme"]')) return;
    const next = ORDER[(ORDER.indexOf(stored()) + 1) % ORDER.length];
    const swap = () => apply(next);
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(swap);
    } else {
      swap();
    }
  });
}

export function onThemeChange(callback) {
  window.addEventListener('ek:themechange', (e) => callback(e.detail.theme));
}
