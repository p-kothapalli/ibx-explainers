// "All explainers" menu in the top bar: a disclosure button plus a panel of
// links. Server-rendered pages ship the panel filled; handwritten HTML pages
// ship it empty, so it is filled from api/catalog.json.
import { BASE } from './base.js';
import { levelChipHtml, menuPanelHtml } from './catalog.js';

const samePath = (a, b) => a.replace(/\/index\.html$/, '/') === b.replace(/\/index\.html$/, '/');

async function fillFromCatalog(panel) {
  let entries = [];
  try {
    const res = await fetch(`${BASE}api/catalog.json`, { headers: { accept: 'application/json' } });
    if (res.ok) entries = await res.json();
  } catch { /* the menu stays empty offline */ }
  const current = entries.find((entry) => samePath(new URL(BASE + entry.href, location.href).pathname, location.pathname));
  panel.innerHTML = menuPanelHtml(entries, { base: BASE, currentHref: current?.href });
  if (!current) return;
  document.documentElement.style.setProperty('--page', current.color);
  const slot = document.querySelector('[data-crumb-level]');
  if (slot) slot.outerHTML = levelChipHtml(current.level);
}

function setup(root) {
  const button = root.querySelector('.menu-btn');
  const panel = root.querySelector('.menu-panel');
  if (!button || !panel) return;
  if (!panel.children.length) fillFromCatalog(panel);

  const setOpen = (open) => {
    button.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
  };
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) (panel.querySelector('[aria-current="page"]') ?? panel.querySelector('a'))?.focus();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || panel.hidden) return;
    setOpen(false);
    button.focus();
  });
  root.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !root.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!root.contains(event.target)) setOpen(false);
  });
}

export function initMenu() {
  document.querySelectorAll('[data-explainer-menu]').forEach(setup);
}
