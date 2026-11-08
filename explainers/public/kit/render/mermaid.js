import { hex } from '../colors.js';
import { effectiveTheme } from '../theme.js';

let mermaidPromise;
let renderCount = 0;

function loadMermaid() {
  mermaidPromise ??= import('mermaid').then((m) => m.default);
  return mermaidPromise;
}

const mixHex = (color, pct, base = 'var(--bg-elev)') => hex(`color-mix(in oklch, ${color} ${pct}%, ${base})`);

function themeVariables() {
  const text = hex('--text');
  const accent = hex('--accent');
  const bg = hex('--bg-elev');
  const primary = mixHex('var(--accent)', 14);
  return {
    darkMode: effectiveTheme() === 'dark',
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif',
    fontSize: '15px',
    background: bg,
    textColor: text,
    titleColor: text,
    primaryColor: primary,
    primaryTextColor: text,
    primaryBorderColor: accent,
    mainBkg: primary,
    nodeBorder: accent,
    nodeTextColor: text,
    secondaryColor: mixHex('var(--cat-1)', 14),
    secondaryBorderColor: hex('--cat-1'),
    secondaryTextColor: text,
    tertiaryColor: hex('--surface-2'),
    tertiaryBorderColor: hex('--border-strong'),
    tertiaryTextColor: text,
    lineColor: hex('--text-subtle'),
    clusterBkg: hex('--bg-sunken'),
    clusterBorder: hex('--border-strong'),
    edgeLabelBackground: bg,
    actorBkg: primary,
    actorBorder: accent,
    actorTextColor: text,
    actorLineColor: hex('--border-strong'),
    signalColor: hex('--text-muted'),
    signalTextColor: text,
    labelBoxBkgColor: hex('--surface-2'),
    labelBoxBorderColor: hex('--border-strong'),
    labelTextColor: text,
    loopTextColor: text,
    noteBkgColor: mixHex('var(--cat-5)', 18),
    noteTextColor: text,
    noteBorderColor: hex('--cat-5'),
    activationBkgColor: hex('--surface-2'),
    activationBorderColor: accent,
    sequenceNumberColor: hex('--on-accent'),
    cScale0: primary,
    pie1: hex('--cat-1'), pie2: hex('--cat-2'), pie3: hex('--cat-3'), pie4: hex('--cat-4'), pie5: hex('--cat-5'), pie6: hex('--cat-6'),
  };
}

const THEME_CSS = `
  .node rect, .node polygon, .cluster rect { rx: 10px; ry: 10px; }
  .node .label, .nodeLabel { font-weight: 520; }
  .edgeLabel, .edgeLabel p { font-family: 'Geist Mono', ui-monospace, monospace; font-size: 12px; }
  .actor { rx: 10px; ry: 10px; }
  .messageText { font-family: 'Geist Mono', ui-monospace, monospace; font-size: 12.5px; }
  .flowchart-link, .messageLine0, .messageLine1 { stroke-width: 1.6px; }
  .note { rx: 8px; ry: 8px; }
`;

async function configure() {
  const mermaid = await loadMermaid();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: themeVariables(),
    themeCSS: THEME_CSS,
    flowchart: { curve: 'basis', padding: 14, nodeSpacing: 42, rankSpacing: 54, htmlLabels: true },
    sequence: { mirrorActors: false, actorMargin: 56, boxMargin: 8, messageMargin: 36, useMaxWidth: true },
  });
  return mermaid;
}

function fitSvg(svg) {
  const vb = svg.viewBox?.baseVal;
  svg.removeAttribute('height');
  svg.setAttribute('width', '100%');
  svg.style.width = '100%';
  svg.style.height = '100%';
  if (vb && vb.width && vb.height) {
    svg.style.maxWidth = `${Math.round(vb.width * 1.3)}px`;
    svg.style.maxHeight = `${Math.round(vb.height * 1.3)}px`;
  }
}

const quote = (s) => `"${String(s).replace(/"/g, '#quot;')}"`;

export function sceneToMermaid(scene, stage, substitute = (s) => s) {
  const focus = new Set(stage?.focus ?? []);
  const hot = new Set(stage?.highlight ?? []);
  const nid = (id) => `n_${id.replace(/-/g, '_')}`;
  const lines = ['flowchart LR'];
  for (const n of scene.nodes) {
    const label = substitute(n.label) + (n.sublabel ? `<br/><small>${substitute(n.sublabel)}</small>` : '');
    const shape = n.shape === 'cylinder' ? [`[(`, `)]`] : n.shape === 'sphere' ? ['((', '))'] : n.shape === 'pill' ? ['([', '])'] : ['[', ']'];
    lines.push(`  ${nid(n.id)}${shape[0]}${quote(label)}${shape[1]}`);
  }
  for (const e of scene.edges ?? []) {
    const [a, b] = Array.isArray(e) ? e : [e.from, e.to];
    const label = !Array.isArray(e) && e.label ? `|${quote(substitute(e.label))}|` : '';
    lines.push(`  ${nid(a)} -->${label} ${nid(b)}`);
  }
  const accent = hex('--accent');
  const onAccent = hex('--on-accent');
  const dimFill = hex('--bg-sunken');
  const dimText = hex('--text-subtle');
  lines.push(`  classDef hot fill:${accent},stroke:${accent},color:${onAccent}`);
  lines.push(`  classDef dim fill:${dimFill},stroke:${hex('--border')},color:${dimText}`);
  const hotIds = scene.nodes.filter((n) => hot.has(n.id)).map((n) => nid(n.id));
  const dimIds = focus.size ? scene.nodes.filter((n) => !focus.has(n.id) && !hot.has(n.id)).map((n) => nid(n.id)) : [];
  if (hotIds.length) lines.push(`  class ${hotIds.join(',')} hot`);
  if (dimIds.length) lines.push(`  class ${dimIds.join(',')} dim`);
  return lines.join('\n');
}

export function createDiagramRenderer({ host }) {
  const cache = new Map();
  let currentSrc = null;
  let currentKey = null;
  let ticket = 0;

  async function renderSvg(src) {
    const key = `${effectiveTheme()}::${src}`;
    if (cache.has(key)) return { key, svg: cache.get(key) };
    const mermaid = await loadMermaid();
    renderCount += 1;
    const id = `ek-mmd-${renderCount}`;
    try {
      const { svg } = await mermaid.render(id, src);
      cache.set(key, svg);
      return { key, svg };
    } catch (err) {
      document.getElementById(id)?.remove();
      document.getElementById(`d${id}`)?.remove();
      const message = String(err?.message || err).split('\n').slice(0, 4).join('\n');
      return { key, error: message };
    }
  }

  async function show(src) {
    currentSrc = src;
    const mine = ++ticket;
    if (!src) {
      host.replaceChildren();
      currentKey = null;
      return;
    }
    const { key, svg, error } = await renderSvg(src);
    if (mine !== ticket || key === currentKey) return;
    currentKey = key;
    const frame = document.createElement('div');
    frame.className = 'diagram-frame';
    if (error) {
      const box = document.createElement('pre');
      box.className = 'diagram-empty';
      box.textContent = `Diagram could not be drawn:\n${error}`;
      frame.append(box);
    } else {
      frame.innerHTML = svg;
      const el = frame.querySelector('svg');
      if (el) fitSvg(el);
    }
    host.replaceChildren(frame);
  }

  return {
    async init() {
      await configure();
    },
    show,
    async refreshTheme() {
      await configure();
      currentKey = null;
      if (currentSrc) await show(currentSrc);
    },
    currentSvg() {
      return host.querySelector('svg');
    },
  };
}
