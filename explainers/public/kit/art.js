// Deterministic SVG card art seeded by a string (usually the explainer slug).
// Runs on the server for first paint and in the browser if needed. Colours
// come from CSS custom properties so the art follows the theme.

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 320;
const H = 180;
const r1 = (n) => Math.round(n * 10) / 10;
const cat = (i) => `var(--cat-${(i % 6) + 1})`;

function network(rand, uid) {
  const cols = 5;
  const rows = 3;
  const pts = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (rand() < 0.22) continue;
      pts.push({
        x: r1(40 + x * 60 + (rand() - 0.5) * 34),
        y: r1(40 + y * 50 + (rand() - 0.5) * 26),
        c: Math.floor(rand() * 6),
        hot: rand() < 0.25,
      });
    }
  }
  const lines = [];
  pts.forEach((p, i) => {
    const near = pts
      .map((q, j) => ({ j, d: (p.x - q.x) ** 2 + (p.y - q.y) ** 2 }))
      .filter((n) => n.j > i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    near.forEach(({ j }) => {
      const q = pts[j];
      const hot = p.hot && q.hot;
      lines.push(`<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" style="stroke:${hot ? 'var(--accent)' : 'var(--art-line)'};stroke-width:${hot ? 2 : 1.2}" />`);
    });
  });
  const dots = pts.map((p) => {
    const r = p.hot ? 9 : 6;
    const fill = p.hot ? 'var(--accent)' : cat(p.c);
    const halo = p.hot ? `<circle cx="${p.x}" cy="${p.y}" r="${r + 9}" style="fill:url(#g${uid})" />` : '';
    return `${halo}<circle cx="${p.x}" cy="${p.y}" r="${r}" style="fill:${fill};stroke:var(--art-bg);stroke-width:2.5" />`;
  });
  return `<g class="art-layer">${lines.join('')}${dots.join('')}</g>`;
}

function orbits(rand, uid) {
  const cx = r1(110 + rand() * 100);
  const cy = r1(80 + rand() * 30);
  const tilt = r1(-20 + rand() * 40);
  const rings = [];
  for (let i = 0; i < 4; i += 1) {
    const rx = 36 + i * 30;
    const ry = rx * 0.42;
    rings.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${r1(ry)}" style="fill:none;stroke:var(--art-line);stroke-width:1.2" />`);
    const n = 1 + Math.floor(rand() * 2);
    for (let k = 0; k < n; k += 1) {
      const a = rand() * Math.PI * 2;
      const x = r1(cx + Math.cos(a) * rx);
      const y = r1(cy + Math.sin(a) * ry);
      const hot = i === 1 && k === 0;
      rings.push(`<circle cx="${x}" cy="${y}" r="${hot ? 7 : 5}" style="fill:${hot ? 'var(--accent)' : cat(i + k + 1)};stroke:var(--art-bg);stroke-width:2.5" />`);
    }
  }
  const core = `<circle cx="${cx}" cy="${cy}" r="34" style="fill:url(#g${uid})" /><circle cx="${cx}" cy="${cy}" r="14" style="fill:var(--accent)" />`;
  return `<g class="art-layer" transform="rotate(${tilt} ${cx} ${cy})">${rings.join('')}${core}</g>`;
}

function blocks(rand, uid) {
  const tile = (x, y, h, color, hot) => {
    const w = 34;
    const d = 18;
    const top = `${x},${y - h} ${x + w},${y - h - d} ${x + 2 * w},${y - h} ${x + w},${y - h + d}`;
    const left = `${x},${y - h} ${x + w},${y - h + d} ${x + w},${y + d} ${x},${y}`;
    const right = `${x + w},${y - h + d} ${x + 2 * w},${y - h} ${x + 2 * w},${y} ${x + w},${y + d}`;
    return `<g>${hot ? `<ellipse cx="${x + w}" cy="${y + 4}" rx="56" ry="22" style="fill:url(#g${uid})" />` : ''}`
      + `<polygon points="${right}" style="fill:${color};opacity:.55" />`
      + `<polygon points="${left}" style="fill:${color};opacity:.78" />`
      + `<polygon points="${top}" style="fill:${color}" /></g>`;
  };
  const out = [];
  const hotIndex = Math.floor(rand() * 5);
  for (let i = 0; i < 5; i += 1) {
    const x = 24 + i * 52 + (i % 2) * 6;
    const y = 120 + (i % 2 === 0 ? 10 : -14);
    const h = r1(14 + rand() * 46);
    const hot = i === hotIndex;
    out.push(tile(x, y, h, hot ? 'var(--accent)' : cat(i + Math.floor(rand() * 6)), hot));
  }
  return `<g class="art-layer">${out.join('')}</g>`;
}

const MOTIFS = [network, orbits, blocks];

// Topic glyphs on a 24-unit grid, drawn as strokes. Name one with `icon` on an
// explainer or page to show it in the card art.
export const GLYPHS = {
  membership: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8.5" cy="10.8" r="2.2"/><path d="M5.3 16.2c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.2 10h4.6M14.2 13.6h3.2"/>',
  transform: '<rect x="2.5" y="3.5" width="6.5" height="5.5" rx="1.3"/><rect x="2.5" y="15" width="6.5" height="5.5" rx="1.3"/><rect x="15" y="9.25" width="6.5" height="5.5" rx="1.3"/><path d="M9 6.25h1.8a2.2 2.2 0 0 1 2.2 2.2V9.8a2.2 2.2 0 0 0 2 2.2M9 17.75h1.8a2.2 2.2 0 0 0 2.2-2.2V14.2a2.2 2.2 0 0 1 2-2.2"/>',
  preferences: '<rect x="3" y="4.5" width="18" height="6" rx="3"/><circle cx="18" cy="7.5" r="1.7"/><rect x="3" y="13.5" width="18" height="6" rx="3"/><circle cx="6" cy="16.5" r="1.7"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.6 7 8.4 6 8.4-6"/>',
  identity: '<circle cx="8.2" cy="8" r="3"/><circle cx="15.8" cy="8" r="3"/><path d="M2.8 19c.8-2.9 2.9-4.4 5.4-4.4 1.4 0 2.7.5 3.8 1.4 1.1-.9 2.4-1.4 3.8-1.4 2.5 0 4.6 1.5 5.4 4.4"/>',
  mapping: '<rect x="2.5" y="4" width="6" height="16" rx="1.5"/><rect x="15.5" y="4" width="6" height="16" rx="1.5"/><path d="M8.5 8.5h6.5M13 6.5l2 2-2 2M8.5 15.5h6.5M13 13.5l2 2-2 2"/>',
  segment: '<path d="M3.5 5h17l-6.5 7.5v6.3l-4 1.7v-8z"/>',
  database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
  contact: '<path d="M6.5 3.5h2.8l1.6 4-2 1.6a10.5 10.5 0 0 0 5 5l1.6-2 4 1.6v2.8a2 2 0 0 1-2 2A15 15 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20.5 20.5-5.3-5.3"/><circle cx="10.5" cy="8.8" r="1.8"/><path d="M7.6 13.6c.6-1.3 1.7-2 2.9-2s2.3.7 2.9 2"/>',
  engagement: '<rect x="2.5" y="4" width="12" height="9" rx="1.5"/><path d="m3.1 5 5.9 4.5L13.9 5M13.5 20.5v-3M17 20.5v-6M20.5 20.5v-9"/>',
  compare: '<rect x="2.5" y="3.5" width="8" height="17" rx="1.5"/><rect x="13.5" y="3.5" width="8" height="17" rx="1.5"/><path d="M5 8h3M5 11.5h3M5 15h3M16 8h3M16 11.5h1.5M16 15h3"/>',
  fields: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14.5h18M9.5 9v11"/>',
  agent: '<path d="M11 3.5l1.8 4.7 4.7 1.8-4.7 1.8L11 16.5l-1.8-4.7L4.5 10l4.7-1.8z"/><path d="M18 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  household: '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
};

function topic(rand, uid, icon) {
  const cx = 160;
  const cy = 90;
  const sats = [0, 1, 2].map((i) => {
    const a = rand() * Math.PI * 2;
    return `<circle cx="${r1(cx + Math.cos(a) * (92 + i * 14))}" cy="${r1(cy + Math.sin(a) * (40 + i * 6))}" r="${4 + i}" style="fill:${cat(i + Math.floor(rand() * 6))};stroke:var(--art-bg);stroke-width:2.5" />`;
  });
  const rings = [92, 120].map((rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${r1(rx * 0.44)}" style="fill:none;stroke:var(--art-line);stroke-width:1.2" />`);
  return `<g class="art-layer">${rings.join('')}${sats.join('')}`
    + `<circle cx="${cx}" cy="${cy}" r="62" style="fill:url(#g${uid})" />`
    + `<rect x="${cx - 40}" y="${cy - 40}" width="80" height="80" rx="20" style="fill:var(--art-bg);stroke:var(--art-line);stroke-width:1.5" />`
    + `<g transform="translate(${cx - 26.4} ${cy - 26.4}) scale(2.2)" style="fill:none;stroke:var(--accent);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round">${GLYPHS[icon]}</g></g>`;
}

export function cardArt(seed, { label = '', icon = '' } = {}) {
  const h = hash(seed);
  const rand = rng(h);
  const uid = h.toString(36);
  const motif = GLYPHS[icon] ? (r, u) => topic(r, u, icon) : MOTIFS[h % MOTIFS.length];
  const gx = r1(20 + rand() * 60);
  const gy = r1(10 + rand() * 50);
  const a11y = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ${a11y} xmlns="http://www.w3.org/2000/svg">`
    + `<defs><radialGradient id="g${uid}"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.45" /><stop offset="1" style="stop-color:var(--accent);stop-opacity:0" /></radialGradient>`
    + `<radialGradient id="b${uid}" cx="${gx}%" cy="${gy}%" r="85%"><stop offset="0" style="stop-color:var(--art-glow)" /><stop offset="1" style="stop-color:var(--art-bg)" /></radialGradient>`
    + `<pattern id="p${uid}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" style="fill:var(--art-line)" /></pattern></defs>`
    + `<rect width="${W}" height="${H}" style="fill:url(#b${uid})" />`
    + `<rect width="${W}" height="${H}" style="fill:url(#p${uid});opacity:.5" />`
    + motif(rand, uid)
    + '</svg>';
}
