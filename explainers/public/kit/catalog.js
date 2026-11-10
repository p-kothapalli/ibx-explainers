// The site catalog: every explainer and HTML page, grouped for the
// "All explainers" menu and the home page. Shared by the server (render.js)
// and the browser (menu.js), so it must not touch the DOM.

export const DEFAULT_GROUP = 'Explainers';

export const LEVELS = {
  101: { label: 'Introductory', color: '#1f6b3a' },
  201: { label: 'Intermediate', color: '#0b5cab' },
  301: { label: 'Advanced', color: '#5a1ba9' },
};

// Each reaches 4.5:1 as text on the light page background.
export const PAGE_COLORS = ['#0b5cab', '#a63f0a', '#1f6b3a', '#8b2a78', '#5a1ba9', '#0b6a7d', '#80530a', '#3b4a63'];

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export function colorFor(key) {
  let hash = 0;
  for (const ch of String(key)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PAGE_COLORS[hash % PAGE_COLORS.length];
}

export function catalogEntry({ key, title, href, group, level, color, order }) {
  return {
    title,
    href,
    group: group || DEFAULT_GROUP,
    level: LEVELS[level] ? String(level) : '',
    color: color || colorFor(key),
    order: order ?? 1000,
  };
}

export function sortCatalog(entries) {
  return [...entries].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

// Groups appear in the order of their first entry; entries keep catalog order.
export function groupCatalog(entries) {
  const groups = new Map();
  for (const entry of sortCatalog(entries)) {
    if (!groups.has(entry.group)) groups.set(entry.group, []);
    groups.get(entry.group).push(entry);
  }
  return [...groups].map(([label, items]) => ({ label, items }));
}

export function levelChipHtml(level) {
  const info = LEVELS[level];
  if (!info) return '';
  return `<span class="level-chip" style="--lc:${info.color}" title="${level} · ${info.label}">${level}</span>`;
}

export function menuPanelHtml(entries, { base = '/', currentHref = '' } = {}) {
  return groupCatalog(entries)
    .map(({ label, items }, index) => {
      const labelId = `menu-group-${index}`;
      const links = items
        .map((entry) => {
          const current = entry.href === currentHref ? ' aria-current="page"' : '';
          return `<li><a href="${esc(base + entry.href)}"${current}><i style="--dot:${esc(entry.color)}" aria-hidden="true"></i><span>${esc(entry.title)}</span>${levelChipHtml(entry.level)}</a></li>`;
        })
        .join('');
      return `<div class="menu-group"><p class="menu-label" id="${labelId}">${esc(label)}</p><ul role="list" aria-labelledby="${labelId}">${links}</ul></div>`;
    })
    .join('');
}
