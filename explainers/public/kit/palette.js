import { BASE, explainerPath } from './base.js';

const ICON_DOC = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
const ICON_STEP = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
const ICON_SEARCH = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

let dialog;
let input;
let list;
let items = [];
let shown = [];
let active = 0;
let loading;

function el(tag, attrs = {}, html) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function currentSlug() {
  if (!location.pathname.startsWith(`${BASE}e/`)) return null;
  const slug = location.pathname.slice(BASE.length + 2).split('/')[0];
  return slug ? decodeURIComponent(slug) : null;
}

async function load() {
  loading ??= fetch(`${BASE}api/explainers.json`, { headers: { accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : []))
    .then((data) => {
      items = data.flatMap((ex) => [
        { kind: 'explainer', title: ex.title, sub: ex.summary, href: explainerPath(ex.slug), slug: ex.slug },
        ...ex.steps.map((s, i) => ({
          kind: 'step', title: s.title, sub: `${String(i + 1).padStart(2, '0')} · ${ex.title}`, href: `${explainerPath(ex.slug)}#${encodeURIComponent(s.id)}`, slug: ex.slug, step: s.id,
        })),
      ]);
    })
    .catch(() => { items = []; });
  return loading;
}

function score(text, q) {
  const t = text.toLowerCase();
  const i = t.indexOf(q);
  if (i >= 0) return 100 - i + (i === 0 ? 50 : 0);
  let ti = 0;
  for (const ch of q) {
    ti = t.indexOf(ch, ti);
    if (ti < 0) return -1;
    ti += 1;
  }
  return 10;
}

function highlight(node, text, q) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) { node.textContent = text; return; }
  node.append(text.slice(0, i));
  const mark = document.createElement('mark');
  mark.textContent = text.slice(i, i + q.length);
  node.append(mark, text.slice(i + q.length));
}

function render() {
  const q = input.value.trim().toLowerCase();
  const ranked = q
    ? items.map((it) => ({ it, s: Math.max(score(it.title, q), score(it.sub, q) - 20) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.it)
    : items.filter((it) => it.kind === 'explainer').concat(items.filter((it) => it.kind === 'step' && it.slug === currentSlug()));
  shown = ranked.slice(0, 40);
  active = Math.min(active, Math.max(0, shown.length - 1));
  list.replaceChildren();
  if (!shown.length) {
    list.append(el('li', { class: 'palette-empty' }, q ? 'No matches' : 'No explainers yet'));
    input.removeAttribute('aria-activedescendant');
    return;
  }
  let lastKind;
  shown.forEach((it, i) => {
    if (it.kind !== lastKind) {
      list.append(el('li', { class: 'palette-group', role: 'presentation' }, it.kind === 'explainer' ? 'Explainers' : 'Steps'));
      lastKind = it.kind;
    }
    const li = el('li', { class: `palette-item${i === active ? ' is-active' : ''}`, role: 'option', id: `pi-${i}`, 'aria-selected': String(i === active) });
    const a = el('a', { href: it.href, tabindex: '-1' }, it.kind === 'explainer' ? ICON_DOC : ICON_STEP);
    const title = el('span', { class: 'pi-title' });
    highlight(title, it.title, q);
    const sub = el('span', { class: 'pi-sub' });
    sub.textContent = it.sub;
    a.append(title, sub);
    a.addEventListener('click', (e) => { e.preventDefault(); go(it); });
    a.addEventListener('mousemove', () => { if (active !== i) { active = i; paintActive(); } });
    li.append(a);
    list.append(li);
  });
  paintActive();
}

function paintActive() {
  list.querySelectorAll('.palette-item').forEach((li) => {
    const on = li.id === `pi-${active}`;
    li.classList.toggle('is-active', on);
    li.setAttribute('aria-selected', String(on));
    if (on) li.scrollIntoView({ block: 'nearest' });
  });
  input.setAttribute('aria-activedescendant', `pi-${active}`);
}

function go(it) {
  dialog.close();
  if (it.kind === 'step' && it.slug === currentSlug()) {
    window.dispatchEvent(new CustomEvent('ek:goto', { detail: { id: it.step } }));
    return;
  }
  location.href = it.href;
}

function build() {
  dialog = el('dialog', { class: 'dialog palette', 'aria-label': 'Search explainers' });
  const row = el('div', { class: 'palette-input-row' }, ICON_SEARCH);
  input = el('input', {
    class: 'palette-input', type: 'text', placeholder: 'Search explainers and steps…', 'aria-label': 'Search',
    role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palette-list', autocomplete: 'off', spellcheck: 'false',
  });
  row.append(input);
  list = el('ul', { class: 'palette-list', id: 'palette-list', role: 'listbox' });
  const foot = el('div', { class: 'palette-foot' }, '<span><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd> move</span><span><kbd class="kbd">↵</kbd> open</span><span><kbd class="kbd">esc</kbd> close</span>');
  dialog.append(row, list, foot);
  document.body.append(dialog);

  input.addEventListener('input', () => { active = 0; render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, shown.length - 1); paintActive(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); paintActive(); }
    if (e.key === 'Enter' && shown[active]) { e.preventDefault(); go(shown[active]); }
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

export async function openPalette() {
  if (!dialog) build();
  input.value = '';
  active = 0;
  dialog.showModal();
  input.focus();
  await load();
  render();
}

export function initPalette() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="palette"]')) openPalette();
  });
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog?.open) dialog.close(); else openPalette();
    } else if (e.key === '/' && !typing && !dialog?.open) {
      e.preventDefault();
      openPalette();
    }
  });
  // Warm the index when the browser is idle so the first open is instant.
  (window.requestIdleCallback || setTimeout)(() => load(), { timeout: 2000 });
}
