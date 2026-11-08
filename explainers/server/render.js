import { escapeHtml as e, jsonForScript } from './html.js';
import { icons } from './icons.js';
import { cardArt } from '../public/kit/art.js';

const pad = (n) => String(n).padStart(2, '0');
const art = (ex, base) => (ex.cover
  ? `<img class="art" src="${e(base)}assets/${e(ex.cover)}" alt="" decoding="async">`
  : cardArt(ex.slug, { label: '', icon: ex.icon }));
const explainerHref = (base, slug) => `${e(base)}e/${e(slug)}/`;

function monogram(name) {
  const letters = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return `<span class="brand-mark" aria-hidden="true">${e(letters || 'E')}</span>`;
}

function brandLink(config, base) {
  const { name, logo } = config.brand;
  const logoSrc = logo.startsWith('/') ? `${base}${logo.slice(1)}` : logo;
  const mark = logo ? `<img class="brand-logo" src="${e(logoSrc)}" alt="" width="28" height="28">` : monogram(name);
  return `<a class="brand" href="${e(base)}">${mark}<span class="brand-name">${e(name)}</span></a>`;
}

function head({ title, description, config, assets, nonce, base, page, embed = false, preloadThree = false }) {
  const b = e(base);
  const importMap = { imports: { three: assets.three, 'three/addons/': assets.threeAddons, mermaid: assets.mermaid } };
  return `<!doctype html>
<html lang="en" data-page="${page}"${embed ? ' data-embed' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
<meta name="color-scheme" content="light dark">
<meta name="ek-base" content="${b}">
<link rel="icon" href="${b}kit/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${b}fonts/geist/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${b}fonts/geist-mono/geist-mono-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${b}kit/tokens.css">
<link rel="stylesheet" href="${b}kit/theme.css">
<link rel="stylesheet" href="${b}kit/layout.css">
<style>:root{--accent-src:${config.brand.accent}}</style>
<script nonce="${nonce}">try{var t=localStorage.getItem('ek-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(_){}</script>
<script type="importmap" nonce="${nonce}">${jsonForScript(importMap)}</script>
${preloadThree ? `<link rel="modulepreload" href="${e(assets.three)}" crossorigin>` : ''}
</head>`;
}

function topbar({ config, base, staticSite = false, explainer = null }) {
  const crumb = explainer
    ? `<span class="crumb-sep" aria-hidden="true">/</span><span class="crumb" title="${e(explainer.title)}">${e(explainer.title)}</span>`
    : '';
  const variants = explainer?.variants ? variantPicker(config, explainer) : '';
  const embedBtn = explainer && !staticSite
    ? `<button class="icon-btn" type="button" data-action="embed" aria-label="Copy embed link" title="Copy embed link">${icons.embed}</button>`
    : '';
  return `<header class="topbar">
  <div class="topbar-inner">
    <nav class="topbar-left" aria-label="Breadcrumb">${brandLink(config, base)}${crumb}</nav>
    <div class="topbar-right">
      ${variants}
      <button class="search-btn" type="button" data-action="palette" aria-label="Search explainers" aria-keyshortcuts="Meta+K Control+K">
        ${icons.search}<span class="search-label">Search</span><kbd class="kbd">⌘K</kbd>
      </button>
      ${embedBtn}
      <button class="icon-btn theme-btn" type="button" data-action="theme" aria-label="Theme: system" title="Theme">
        <span class="theme-icon" data-for="system">${icons.monitor}</span><span class="theme-icon" data-for="light">${icons.sun}</span><span class="theme-icon" data-for="dark">${icons.moon}</span>
      </button>
    </div>
  </div>
</header>`;
}

function variantPicker(config, explainer) {
  const ids = Object.keys(explainer.variants);
  if (ids.length < 2) return '';
  const labelFor = (id) => config.variants.find((v) => v.id === id)?.label ?? id;
  const options = ids
    .map((id) => `<option value="${e(id)}"${id === explainer.defaultVariant ? ' selected' : ''}>${e(labelFor(id))}</option>`)
    .join('');
  return `<label class="variant-picker"><span class="sr-only">Example story</span><select data-variant-select>${options}</select></label>`;
}

function footer(config) {
  const credit = config.brand.credit ? `<span>${e(config.brand.credit)}</span>` : '';
  return `<footer class="site-footer"><div class="footer-inner">
  <span class="footer-brand">${e(config.brand.name)}</span>${credit}
  <span class="footer-hint"><kbd class="kbd">⌘K</kbd> to search · <kbd class="kbd">J</kbd>/<kbd class="kbd">K</kbd> to step</span>
</div></footer>`;
}

function badge(visual) {
  return visual === 'scene'
    ? `<span class="badge">${icons.cube}3D</span>`
    : `<span class="badge">${icons.diagram}Diagram</span>`;
}

function card(ex, { headingLevel = 3, base }) {
  const h = `h${headingLevel}`;
  const visual = ex.scene ? 'scene' : 'diagram';
  return `<a class="card" href="${explainerHref(base, ex.slug)}">
  <div class="card-art" style="view-transition-name:art-${e(ex.slug)}">${art(ex, base)}</div>
  <div class="card-body">
    ${ex.eyebrow ? `<span class="eyebrow">${e(ex.eyebrow)}</span>` : ''}
    <${h} class="card-title">${e(ex.title)}</${h}>
    <p class="card-summary">${e(ex.summary)}</p>
    <div class="card-meta">${badge(visual)}<span>${ex.steps.length} steps</span><span aria-hidden="true">·</span><span>${ex.readingMinutes} min</span></div>
  </div>
  <span class="card-arrow" aria-hidden="true">${icons.arrowRight}</span>
</a>`;
}

export function renderHome({ config, assets, list, nonce, base, staticSite }) {
  const totalSteps = list.reduce((n, ex) => n + ex.steps.length, 0);
  const first = list[0];
  const featured = config.pages.filter((p) => p.place === 'explainer');
  const standalone = config.pages.filter((p) => p.place !== 'explainer');
  const cards = list.length || featured.length
    ? `<ul class="card-grid" role="list">${list.map((ex) => `<li>${card(ex, { base })}</li>`).join('')}${featured.map((p) => `<li>${pageCard(p, base)}</li>`).join('')}</ul>`
    : `<div class="empty"><p>No explainers yet.</p><p>Run <code>npm run new -- "My first explainer"</code> to create one in <code>content/explainers/</code>.</p></div>`;
  return `${head({ title: config.brand.name, description: config.brand.tagline, config, assets, nonce, base, page: 'home' })}
<body>
<a class="skip-link" href="#main">Skip to content</a>
${topbar({ config, base, staticSite })}
<main id="main">
  <section class="hero">
    <div class="hero-mesh" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="hero-grid" aria-hidden="true"></div>
    <div class="hero-inner">
      <span class="eyebrow">${e(config.home.eyebrow)}</span>
      <h1 class="display">${e(config.home.title)}</h1>
      <p class="lead">${e(config.home.subtitle)}</p>
      <div class="hero-actions">
        ${first ? `<a class="btn btn-primary" href="${explainerHref(base, first.slug)}">Start with “${e(first.title)}”${icons.arrowRight}</a>` : ''}
        <button class="btn btn-ghost" type="button" data-action="palette">${icons.search}Find a topic<kbd class="kbd">⌘K</kbd></button>
      </div>
      <dl class="hero-stats">
        <div><dt>Explainers</dt><dd>${list.length + featured.length}</dd></div>
        <div><dt>Steps</dt><dd>${totalSteps}</dd></div>
        <div><dt>Minutes to read all</dt><dd>${list.reduce((n, ex) => n + ex.readingMinutes, 0)}</dd></div>
      </dl>
    </div>
  </section>
  <section class="section" aria-labelledby="all-title">
    <div class="section-head"><h2 id="all-title" class="section-title">All explainers</h2><p class="section-sub">${e(config.brand.tagline)}</p></div>
    ${cards}
  </section>
  ${pagesSection(standalone, base)}
</main>
${footer(config)}
<script type="module" src="${e(base)}kit/site.js"></script>
</body></html>`;
}

function pageCard(p, base) {
  return `<a class="card" href="${e(base)}pages/${e(p.file)}">
  <div class="card-art">${p.cover
    ? `<img class="art" src="${e(base)}assets/${e(p.cover)}" alt="" decoding="async">`
    : cardArt(p.file, { label: '', icon: p.icon })}</div>
  <div class="card-body">
    ${p.eyebrow ? `<span class="eyebrow">${e(p.eyebrow)}</span>` : ''}
    <h3 class="card-title">${e(p.title)}</h3>
    ${p.summary ? `<p class="card-summary">${e(p.summary)}</p>` : ''}
    <div class="card-meta"><span class="badge">${p.place === 'explainer' ? `${icons.diagram}Animated` : `${icons.doc}Page`}</span></div>
  </div>
  <span class="card-arrow" aria-hidden="true">${icons.arrowRight}</span>
</a>`;
}

function pagesSection(pages, base) {
  if (!pages.length) return '';
  const items = pages.map((p) => `<li>${pageCard(p, base)}</li>`).join('');
  return `<section class="section" aria-labelledby="pages-title">
    <div class="section-head"><h2 id="pages-title" class="section-title">More pages</h2><p class="section-sub">Standalone write-ups and diagrams.</p></div>
    <ul class="card-grid" role="list">${items}</ul>
  </section>`;
}

function stepItem(step, total) {
  return `<li class="step" id="step-${e(step.id)}" data-step="${e(step.id)}" data-index="${step.index}">
  <article class="step-card">
    <div class="step-meta"><span class="step-num">${pad(step.index + 1)}</span><span class="step-of">of ${pad(total)}</span></div>
    <h2 class="step-title">${step.titleHtml}</h2>
    <div class="prose">${step.html}</div>
  </article>
</li>`;
}

function sourcesSection(ex) {
  if (!ex.sources.length) return '';
  const items = ex.sources.map((s) => `<li><a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(s.label)}${icons.external}</a>${s.checked ? `<span class="source-date">checked ${e(s.checked)}</span>` : ''}</li>`).join('');
  return `<section class="sources section-narrow" aria-labelledby="sources-title"><h2 id="sources-title" class="small-title">Sources</h2><ul role="list">${items}</ul></section>`;
}

export function renderExplainer({ config, assets, explainer: ex, next, nonce, base, staticSite, embed, initialStep }) {
  const total = ex.steps.length;
  const visual = ex.scene ? 'scene' : 'diagram';
  const start = ex.steps.find((s) => s.id === initialStep) ?? ex.steps[0];
  const data = {
    slug: ex.slug,
    title: ex.title,
    scene: ex.scene,
    variants: ex.variants,
    defaultVariant: ex.defaultVariant,
    initialStep: start.id,
    steps: ex.steps.map(({ id, title, stage, mermaid }) => ({ id, title, stage, mermaid })),
  };
  const dots = ex.steps
    .map((s) => `<button class="dot${s === start ? ' is-active' : ''}" type="button" data-goto="${e(s.id)}" aria-label="Step ${s.index + 1}: ${e(s.title)}"${s === start ? ' aria-current="step"' : ''}></button>`)
    .join('');

  const bar = embed
    ? `<header class="embed-bar"><h1 class="embed-title">${e(ex.title)}</h1><a class="embed-open" href="${explainerHref(base, ex.slug)}" target="_blank" rel="noopener">Open full page${icons.external}</a></header>`
    : topbar({ config, base, staticSite, explainer: ex });

  const intro = embed ? '' : `<section class="intro">
    <div class="intro-text">
      ${ex.eyebrow ? `<span class="eyebrow">${e(ex.eyebrow)}</span>` : ''}
      <h1 class="display">${e(ex.title)}</h1>
      <p class="lead">${e(ex.summary)}</p>
      <div class="intro-meta">
        ${badge(visual)}
        <span>${icons.steps}${total} steps</span>
        <span>${icons.clock}${ex.readingMinutes} min read</span>
        ${ex.updated ? `<span>Updated ${e(ex.updated)}</span>` : ''}
      </div>
      ${ex.introHtml ? `<div class="prose intro-prose">${ex.introHtml}</div>` : ''}
      <a class="btn btn-primary intro-start" href="#step-${e(ex.steps[0].id)}" data-goto="${e(ex.steps[0].id)}">Start the walkthrough${icons.arrowDown}</a>
    </div>
    <div class="intro-art" style="view-transition-name:art-${e(ex.slug)}">${art(ex, base)}</div>
  </section>`;

  const upNext = !embed && next ? `<section class="up-next section-narrow" aria-labelledby="next-title"><h2 id="next-title" class="small-title">Up next</h2>${card(next, { headingLevel: 3, base })}</section>` : '';

  return `${head({ title: `${ex.title} · ${config.brand.name}`, description: ex.summary, config, assets, nonce, base, page: 'explainer', embed, preloadThree: visual === 'scene' })}
<body>
<a class="skip-link" href="#steps">Skip to the steps</a>
<div class="progress" aria-hidden="true"><span></span></div>
${bar}
<main id="main" class="explainer" data-visual="${visual}">
  ${intro}
  <div class="story">
    <div class="story-grid">
      <div class="stage-shell">
        <div class="stage" id="stage" data-stage="loading">
          <div class="stage-skeleton" aria-hidden="true"><span></span><span></span><span></span></div>
          <div class="stage-canvas-host" aria-hidden="true"></div>
          <div class="stage-labels" aria-hidden="true"></div>
          <div class="stage-diagram" role="img" aria-label="Diagram for the current step"></div>
          <div class="stage-caption" aria-live="polite"><span class="stage-num">${pad(start.index + 1)}</span><span class="stage-title">${e(start.title)}</span></div>
          <div class="stage-tools">
            <button class="icon-btn icon-btn-glass" type="button" data-action="expand" aria-label="Expand diagram" title="Expand diagram">${icons.expand}</button>
          </div>
        </div>
        <nav class="deck-nav" aria-label="Steps">
          <button class="icon-btn" type="button" data-action="prev" aria-label="Previous step">${icons.arrowLeft}</button>
          <div class="dots">${dots}</div>
          <button class="icon-btn" type="button" data-action="next" aria-label="Next step">${icons.arrowRight}</button>
        </nav>
      </div>
      <ol class="steps" id="steps" role="list" tabindex="-1">
        ${ex.steps.map((s) => stepItem(s, total)).join('')}
      </ol>
    </div>
  </div>
  ${embed ? '' : sourcesSection(ex)}
  ${upNext}
</main>
${embed ? '' : footer(config)}
<script type="application/json" id="explainer-data">${jsonForScript(data)}</script>
<script type="module" src="${e(base)}kit/viewer.js"></script>
</body></html>`;
}

export function renderNotFound({ config, assets, nonce, base, staticSite }) {
  return `${head({ title: `Not found · ${config.brand.name}`, description: 'Page not found', config, assets, nonce, base, page: 'notfound' })}
<body>
${topbar({ config, base, staticSite })}
<main id="main" class="not-found">
  <span class="eyebrow">404</span>
  <h1 class="display">That page isn’t here</h1>
  <p class="lead">The explainer may have been renamed or removed.</p>
  <a class="btn btn-primary" href="${e(base)}">Back to all explainers${icons.arrowRight}</a>
</main>
<script type="module" src="${e(base)}kit/site.js"></script>
</body></html>`;
}
