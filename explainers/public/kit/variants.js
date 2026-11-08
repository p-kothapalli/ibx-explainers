const KEY = 'ek-variant';
const TOKEN = /\{\{\s*v\.([A-Za-z0-9_-]+)\s*\}\}/g;

export function initVariants({ variants, defaultVariant, onChange }) {
  if (!variants) {
    return { current: null, substitute: (text) => text };
  }
  const select = document.querySelector('[data-variant-select]');
  const fromUrl = new URLSearchParams(location.search).get('variant');
  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch { /* blocked storage */ }
  let current = [fromUrl, stored, defaultVariant].find((id) => id && variants[id]) ?? Object.keys(variants)[0];

  const substitute = (text) => (text ?? '').replace(TOKEN, (m, key) => variants[current]?.[key] ?? m);

  function apply(id, { animate = true } = {}) {
    current = id;
    document.querySelectorAll('.v[data-v]').forEach((node) => {
      const value = variants[id]?.[node.dataset.v];
      if (value === undefined || node.textContent === value) return;
      node.textContent = value;
      if (animate) {
        node.classList.remove('is-swapping');
        void node.offsetWidth;
        node.classList.add('is-swapping');
      }
    });
    if (select) select.value = id;
    try { localStorage.setItem(KEY, id); } catch { /* blocked storage */ }
    onChange?.(id);
  }

  select?.addEventListener('change', () => apply(select.value));
  if (current !== defaultVariant) apply(current, { animate: false });
  else if (select) select.value = current;

  return {
    get current() { return current; },
    substitute,
  };
}
