#!/usr/bin/env node
// Draws the cover illustrations for content/pages/* into content/assets/covers/.
//   node content/covers/make-covers.mjs
// Each cover is a small scene that tells the page's story. Colours follow the
// reader's light/dark setting. Keep the important parts inside y 40-360 so the
// 16:9 card crop doesn't cut them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/covers');

const CAT_LIGHT = ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#7a5cc4'];
const CAT_DARK = ['#56b4e9', '#f08a4b', '#2fc59a', '#e19bc4', '#f2bb3d', '#a990e6'];
const cats = (list) => list.map((c, i) => `.f${i + 1}{fill:${c}}.s${i + 1}{stroke:${c}}`).join('');

const STYLE = `<style>
.bg{fill:#f5f6fa}.glow{stop-color:#dcdcfb}.dot{fill:#c9cdd8}
.chip{fill:#fff;stroke:#dfe2ea}.card{fill:#fff;stroke:#c9c8f6}.ink{fill:#1f2433}.muted{fill:#8a90a2}
.bar{fill:#e7e9f0}.wire{stroke:#c4c8d4}.accent{fill:#5b5bd6}.as{stroke:#5b5bd6}.soft{fill:#e6e6fc}
.yes{fill:#e3f5ee}.yesi{fill:#007a59}.no{fill:#fbe9e2}.noi{fill:#b34700}.halo{stop-color:#5b5bd6}.on{fill:#fff}
${cats(CAT_LIGHT)}
@media (prefers-color-scheme: dark){
.bg{fill:#141a2a}.glow{stop-color:#262c5c}.dot{fill:#2f3850}
.chip{fill:#1c2336;stroke:#2e3750}.card{fill:#1d2440;stroke:#4b4fb0}.ink{fill:#eef0f6}.muted{fill:#8d95ab}
.bar{fill:#2c3450}.wire{stroke:#3a4462}.accent{fill:#8b8cf6}.as{stroke:#8b8cf6}.soft{fill:#2b2f66}
.yes{fill:#133a33}.yesi{fill:#2fc59a}.no{fill:#3d2419}.noi{fill:#f08a4b}.halo{stop-color:#8b8cf6}.on{fill:#141a2a}
${cats(CAT_DARK)}}
text{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
</style>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/·/g, '&#183;').replace(/→/g, '&#8594;').replace(/≠/g, '&#8800;');

function frame(body, { glowX = 55, glowY = 45 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">${STYLE}
<defs>
<radialGradient id="bgGlow" cx="${glowX}%" cy="${glowY}%" r="70%"><stop offset="0" class="glow"/><stop offset="1" class="glow" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" class="halo" stop-opacity=".45"/><stop offset="1" class="halo" stop-opacity="0"/></radialGradient>
<pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.2" class="dot"/></pattern>
<marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1 9 5 1 9z" class="muted"/></marker>
<marker id="aha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1 9 5 1 9z" class="accent"/></marker>
</defs>
<rect width="640" height="400" class="bg"/><rect width="640" height="400" fill="url(#bgGlow)"/><rect width="640" height="400" fill="url(#dots)" opacity=".55"/>
${body}
</svg>
`;
}

const t = (x, y, s, { size = 12, cls = 'ink', weight = 400, anchor = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;
const box = (x, y, w, h, { cls = 'chip', rx = 12, extra = '' } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="${cls}" stroke-width="1.5" ${extra}/>`;
const wire = (d, { accent = false, arrow = false, dash = false, w = 2 } = {}) =>
  `<path d="${d}" fill="none" stroke-width="${w}" class="${accent ? 'as' : 'wire'}" stroke-linecap="round"${dash ? ' stroke-dasharray="5 5"' : ''}${arrow ? ` marker-end="url(#${accent ? 'aha' : 'ah'})"` : ''}/>`;
const bar = (x, y, w, cls = 'bar') => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" class="${cls}"/>`;
const dot = (x, y, r, cls) => `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;

function chip(x, y, w, label, c, sub) {
  const h = sub ? 52 : 40;
  return box(x, y, w, h, { rx: 11 }) + dot(x + 18, y + h / 2, 6, `f${c}`)
    + t(x + 32, y + (sub ? 22 : 25), label, { size: 12.5, weight: 600 })
    + (sub ? t(x + 32, y + 39, sub, { size: 10.5, cls: 'muted' }) : '');
}

function pill(x, y, w, label, kind = 'soft') {
  const ink = { yes: 'yesi', no: 'noi', soft: 'accent', bar: 'muted' }[kind];
  return box(x, y, w, 20, { cls: kind, rx: 10, extra: 'stroke="none"' }) + t(x + w / 2, y + 14, label, { size: 10.5, weight: 700, cls: ink, anchor: 'middle' });
}

function person(cx, cy, s = 1, cls = 'accent') {
  return `<g transform="translate(${cx} ${cy}) scale(${s})"><circle cx="0" cy="-7" r="6" class="${cls}"/><path d="M-11 12c1.5-7 5.5-10 11-10s9.5 3 11 10z" class="${cls}"/></g>`;
}

function hub(cx, cy, r, inner = '') {
  return `<circle cx="${cx}" cy="${cy}" r="${r * 2}" fill="url(#halo)"/>` + dot(cx, cy, r, 'accent') + inner;
}

function cylinder(cx, y, w, h, label, cls = 'card') {
  const rx = w / 2;
  return `<path d="M${cx - rx} ${y} v${h} a${rx} ${rx * 0.28} 0 0 0 ${w} 0 v-${h}" class="${cls}" stroke-width="1.5"/>`
    + `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${rx * 0.28}" class="${cls}" stroke-width="1.5"/>`
    + (label ? t(cx, y + h / 2 + 10, label, { size: 11.5, weight: 600, anchor: 'middle' }) : '');
}

function table(x, y, cols, rows, { colW = 56, rowH = 22, highlight = [] } = {}) {
  let s = box(x, y, cols * colW, (rows + 1) * rowH + 6, { rx: 10 });
  s += `<rect x="${x}" y="${y}" width="${cols * colW}" height="${rowH + 4}" rx="10" class="soft"/>`;
  for (let c = 0; c < cols; c += 1) s += bar(x + 10 + c * colW, y + 11, colW - 22, 'accent');
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const hot = highlight.some(([hr, hc]) => hr === r && hc === c);
      const cx = x + 6 + c * colW;
      const cy = y + rowH + 10 + r * rowH;
      if (hot) s += `<rect x="${cx}" y="${cy - 2}" width="${colW - 12}" height="16" rx="5" class="no"/>`;
      s += bar(cx + 4, cy + 3, (colW - 24) * (0.55 + ((r * 7 + c * 3) % 5) / 10), hot ? 'noi' : 'bar');
    }
  }
  return s;
}

const COVERS = {
  // Pipeline of the batch transform, with one node opened up.
  'populate-unified-individual-detailed': frame(
    chip(22, 92, 170, 'Identity links', 6, 'one group per person')
    + chip(22, 160, 170, 'Ind. Extension', 1, 'source rows')
    + chip(22, 228, 170, 'Roadside', 1, 'coverage')
    + wire('M192 118 C 216 118, 216 168, 236 168', { arrow: true })
    + wire('M192 186 L 236 186', { arrow: true })
    + wire('M192 254 C 216 254, 216 204, 236 204', { arrow: true })
    + box(240, 150, 104, 72, { cls: 'card', rx: 14 }) + t(292, 180, 'Join', { size: 12.5, weight: 700, anchor: 'middle' }) + t(292, 198, '+ filter', { size: 10.5, cls: 'muted', anchor: 'middle' })
    + wire('M344 186 L 382 186', { arrow: true, accent: true })
    + box(386, 150, 104, 72, { cls: 'card', rx: 14 }) + t(438, 180, 'Rank', { size: 12.5, weight: 700, anchor: 'middle' }) + t(438, 198, 'SF first', { size: 10.5, cls: 'muted', anchor: 'middle' })
    + wire('M490 186 L 520 186', { arrow: true, accent: true })
    + cylinder(566, 160, 76, 54, '') + t(566, 252, 'UIndividual_', { size: 10.5, cls: 'muted', anchor: 'middle' }) + t(566, 266, 'Extension__dlm', { size: 10.5, cls: 'muted', anchor: 'middle' })
    + box(330, 60, 166, 70, { rx: 12 }) + `<path d="M430 130 L 438 148 L 446 130" class="chip" stroke-width="1.5"/>`
    + t(344, 82, 'ROW_NUMBER() over', { size: 10.5, cls: 'muted' }) + t(344, 100, 'status, end date', { size: 11.5, weight: 600 }) + pill(344, 106, 64, 'rank 1', 'yes')
    + `<path d="M470 236 l0 24 6-6 7 12 4-2-7-12 9-1z" class="ink"/>`,
  ),

  // Two records, same timestamp, different answers.
  'preference-reconciliation-story': frame(
    box(60, 96, 196, 196, { rx: 16 }) + t(80, 126, 'Pref Center', { size: 12.5, weight: 700 }) + t(80, 146, '2026-03-14 10:42:07', { size: 10.5, cls: 'muted' })
    + t(80, 186, 'Mail', { size: 12 }) + pill(196, 172, 40, 'Y', 'yes')
    + t(80, 220, 'Phone', { size: 12 }) + pill(196, 206, 40, 'Y', 'yes')
    + t(80, 254, 'Text', { size: 12 }) + pill(196, 240, 40, 'N', 'no')
    + box(384, 96, 196, 196, { rx: 16 }) + t(404, 126, 'Pref Center', { size: 12.5, weight: 700 }) + t(404, 146, '2026-03-14 10:42:07', { size: 10.5, cls: 'muted' })
    + t(404, 186, 'Mail', { size: 12 }) + pill(520, 172, 40, 'N', 'no')
    + t(404, 220, 'Phone', { size: 12 }) + pill(520, 206, 40, 'Y', 'yes')
    + t(404, 254, 'Text', { size: 12 }) + pill(520, 240, 40, 'Y', 'yes')
    + `<path d="M150 140 h0" />`
    + hub(320, 194, 28, t(320, 206, '?', { size: 30, weight: 700, cls: 'on', anchor: 'middle' }))
    + wire('M256 194 L 288 194', { dash: true }) + wire('M352 194 L 384 194', { dash: true })
    + pill(250, 316, 140, 'same timestamp', 'no'),
  ),

  // Same program names, two different channels.
  'sfmc-prefs-vs-pref-center': frame(
    box(56, 70, 224, 260, { rx: 18 })
    + `<g transform="translate(140 96)"><rect x="0" y="0" width="56" height="40" rx="7" class="soft"/><path d="M4 6 28 24 52 6" fill="none" stroke-width="3" class="as"/></g>`
    + t(168, 166, 'Email', { size: 15, weight: 700, anchor: 'middle' }) + t(168, 186, 'SFMC pref sync', { size: 11, cls: 'muted', anchor: 'middle' })
    + pill(96, 208, 144, 'Travel', 'soft') + pill(96, 238, 144, 'Insurance', 'soft') + pill(96, 268, 144, 'Membership', 'soft')
    + box(360, 70, 224, 260, { rx: 18 })
    + `<g transform="translate(440 86)"><path d="M0 40 V18 a18 18 0 0 1 18 -18 h28 a18 18 0 0 1 18 18 V40 z" class="soft"/><path d="M18 0 a18 18 0 0 1 18 18 V40" fill="none" stroke-width="3" class="as"/><rect x="29" y="40" width="6" height="12" class="accent"/><path d="M50 22 V6 h10 v6 h-7" fill="none" stroke-width="3" class="s2"/></g>`
    + t(472, 166, 'Mail', { size: 15, weight: 700, anchor: 'middle' }) + t(472, 186, 'Pref Center · mail_*', { size: 11, cls: 'muted', anchor: 'middle' })
    + pill(400, 208, 144, 'Travel', 'bar') + pill(400, 238, 144, 'Insurance', 'bar') + pill(400, 268, 144, 'Membership', 'bar')
    + hub(320, 200, 24, t(320, 210, '≠', { size: 26, weight: 700, cls: 'on', anchor: 'middle' })),
  ),

  // Every line of business lands, maps and resolves to one profile.
  'mwg-data360-animated': frame(
    chip(26, 60, 140, 'Membership', 1) + chip(26, 112, 140, 'Insurance', 2) + chip(26, 164, 140, 'Travel', 3) + chip(26, 216, 140, 'Auto repair', 5) + chip(26, 268, 140, 'Smart home', 4)
    + ['80', '132', '184', '236', '288'].map((y) => wire(`M166 ${y} C 200 ${y}, 200 190, 230 190`)).join('')
    + `<clipPath id="lk"><rect x="232" y="150" width="96" height="80" rx="12"/></clipPath><rect x="232" y="150" width="96" height="80" rx="12" class="soft"/><path clip-path="url(#lk)" d="M232 205 q12 -8 24 0 t24 0 t24 0 t24 0 v25 h-96z" class="f1" opacity=".55"/>` + t(280, 172, 'Lake', { size: 12.5, weight: 700, anchor: 'middle' })
    + wire('M328 190 L 360 190', { arrow: true, accent: true })
    + box(364, 150, 96, 80, { cls: 'card', rx: 12 }) + [0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${376 + c * 26}" y="${162 + r * 20}" width="20" height="13" rx="3" class="${(r + c) % 3 === 0 ? 'accent' : 'bar'}"/>`).join('')).join('')
    + t(412, 248, 'one model', { size: 10.5, cls: 'muted', anchor: 'middle' })
    + wire('M460 190 L 492 190', { arrow: true, accent: true })
    + hub(548, 190, 40, person(548, 194, 2.2, 'on')) + t(548, 262, 'Unified profile', { size: 12.5, weight: 700, anchor: 'middle' }),
  ),

  // Source fields on the left, model objects on the right.
  'mwg-data360-mapping': frame(
    box(40, 62, 188, 276, { rx: 16 }) + t(58, 90, 'Source fields', { size: 12.5, weight: 700 })
    + ['MBR_NUM', 'FIRST_NM', 'EMAIL_ADDR', 'PHONE_1', 'POLICY_NO', 'VIN'].map((f, i) => t(58, 124 + i * 36, f, { size: 11.5, cls: 'muted' }) + dot(214, 120 + i * 36, 4, 'accent')).join('')
    + box(412, 62, 188, 276, { rx: 16 }) + t(430, 90, 'Data Model Objects', { size: 12.5, weight: 700 })
    + [['Individual', 1], ['Contact Point Email', 3], ['Contact Point Phone', 3], ['Party ID', 6], ['Owned_*', 5]].map(([f, c], i) => dot(436, 120 + i * 44, 6, `f${c}`) + t(450, 124 + i * 44, f, { size: 11.5, weight: 600 })).join('')
    + [[120, 120, 1], [120, 252, 0], [156, 120, 0], [192, 164, 1], [228, 208, 0], [264, 296, 1], [300, 296, 0]].map(([a, b, hot]) => wire(`M218 ${a} C 320 ${a}, 320 ${b}, 426 ${b}`, { accent: !!hot, w: hot ? 2.5 : 1.8 })).join(''),
  ),

  // From streams to a segment, narrowing at each stage.
  'crmuat-source-to-segment': frame(
    t(20, 86, 'Streams', { size: 10.5, cls: 'muted' })
    + chip(16, 98, 156, 'Salesforce CRM', 1) + chip(16, 168, 156, 'Mkt Cloud', 3) + chip(16, 238, 156, 'Tealium', 2)
    + [118, 188, 258].map((y) => wire(`M172 ${y} C 186 ${y}, 186 190, 197 190`)).join('')
    + cylinder(232, 160, 68, 62, 'DLO')
    + wire('M268 190 L 292 190', { arrow: true })
    + box(296, 146, 86, 88, { cls: 'card', rx: 12 }) + [0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${308 + c * 22}" y="${158 + r * 22}" width="16" height="14" rx="3" class="${(r * 3 + c) % 4 === 0 ? 'accent' : 'bar'}"/>`).join('')).join('')
    + t(339, 254, 'DMO', { size: 11.5, weight: 600, anchor: 'middle' })
    + wire('M382 190 L 408 190', { arrow: true, accent: true })
    + hub(442, 190, 26, person(442, 194, 1.5, 'on')) + t(442, 254, 'Unified', { size: 11.5, weight: 600, anchor: 'middle' })
    + wire('M470 190 L 500 190', { arrow: true, accent: true })
    + `<path d="M506 146 h108 a4 4 0 0 1 3 6 l-38 46 v34 a4 4 0 0 1 -2 4 l-26 12 a3 3 0 0 1 -4 -3 v-47 l-38 -46 a4 4 0 0 1 3 -6 z" class="soft"/><path d="M520 160 h80" stroke-width="5" stroke-linecap="round" class="as" opacity=".6"/><path d="M540 178 h40" stroke-width="5" stroke-linecap="round" class="as"/>`
    + t(560, 274, 'Segment', { size: 11.5, weight: 600, anchor: 'middle' }) + pill(522, 284, 76, 'count', 'yes'),
  ),

  // Hub and spoke, and the open question of where a new field goes.
  'dmo-modeling-discussion-sep2026': frame(
    [[320, 72, 'Contact points', 3], [520, 140, 'Party ID', 6], [500, 290, 'Ind. Extension', 1], [150, 290, 'Product Transactions', 5], [120, 140, 'Owned_* DMOs', 2]].map(([x, y, l, c]) => {
      const w = l.length > 14 ? 204 : 150;
      return wire(`M320 200 L ${x} ${y + 20}`) + chip(x - w / 2, y, w, l, c);
    }).join('')
    + hub(320, 200, 42, person(320, 204, 2, 'on')) + t(320, 268, 'Individual', { size: 12.5, weight: 700, anchor: 'middle' })
    + box(470, 40, 140, 34, { cls: 'no', rx: 17, extra: 'stroke="none"' }) + t(540, 62, '+ new field?', { size: 12, weight: 700, cls: 'noi', anchor: 'middle' })
    + wire('M500 74 C 470 120, 400 150, 362 180', { dash: true, arrow: true }),
  ),

  // ConnectSuite data lands on the Person Account, a flow copies it to Contact Points, then Data Cloud.
  'connectsuite-migration-cpe-dc': frame(
    chip(20, 170, 136, 'ConnectSuite', 2, 'migration')
    + wire('M156 196 L 190 196', { arrow: true })
    + box(194, 112, 140, 168, { cls: 'card', rx: 14 }) + person(224, 146, 1.1) + t(242, 150, 'Person Acct', { size: 11.5, weight: 700 })
    + [['email', 190], ['phone', 222], ['address', 254]].map(([l, y]) => dot(214, y - 4, 4, 'f3') + t(226, y, l, { size: 11, cls: 'muted' })).join('')
    + hub(372, 196, 18, `<path d="M375 184 l-9 14 h7 l-3 12 9-15 h-7z" class="on"/>`) + t(372, 244, 'after-save', { size: 10, cls: 'muted', anchor: 'middle' }) + t(372, 257, 'flow', { size: 10, cls: 'muted', anchor: 'middle' })
    + wire('M334 196 L 354 196') + wire('M390 196 L 406 196')
    + chip(410, 98, 118, 'CP Email', 3) + chip(410, 176, 118, 'CP Phone', 3) + chip(410, 254, 118, 'CP Address', 3)
    + wire('M406 196 C 396 196, 398 118, 410 118') + wire('M406 196 C 396 196, 398 274, 410 274')
    + [118, 196, 274].map((y) => wire(`M528 ${y} C 546 ${y}, 546 196, 556 196`, { accent: y === 196 })).join('')
    + `<path d="M574 212 a13 13 0 0 1 -1 -26 a17 17 0 0 1 32 -5 a13 13 0 0 1 9 31 z" class="f1"/>` + t(592, 236, 'Data Cloud', { size: 10.5, cls: 'muted', anchor: 'middle' }),
  ),

  // CRM search only finds the profiles that exist in CRM.
  'unified-profile-crm-gap': frame(
    box(40, 70, 250, 260, { rx: 18 }) + t(60, 100, 'Data Cloud', { size: 12.5, weight: 700 }) + t(60, 118, 'unified profiles', { size: 10.5, cls: 'muted' })
    + [[90, 170, 1], [150, 170, 1], [210, 170, 1], [90, 250, 2], [150, 250, 5], [210, 250, 4]].map(([x, y, c]) => person(x, y, 1.6, `f${c}`) + t(x, y + 36, c === 1 ? 'CRM' : ['', '', 'POS', '', 'Travel', 'Lexis'][c], { size: 9.5, cls: 'muted', anchor: 'middle' })).join('')
    + box(360, 110, 240, 44, { cls: 'card', rx: 22 }) + `<circle cx="386" cy="132" r="8" fill="none" stroke-width="2.5" class="as"/><path d="M392 138 l7 7" stroke-width="2.5" class="as"/>` + t(408, 137, 'CRM global search', { size: 11.5, cls: 'muted' })
    + chip(376, 180, 210, '3 results', 3) + box(376, 236, 210, 40, { cls: 'no', rx: 11, extra: 'stroke="none"' }) + t(392, 261, '3 not found', { size: 12.5, weight: 700, cls: 'noi' })
    + wire('M290 170 C 330 170, 340 200, 372 200', { arrow: true, accent: true }) + wire('M290 250 C 330 250, 340 256, 372 256', { dash: true }),
  ),

  // Marketing Cloud sends; engagement events land in Data Cloud.
  'crmuat-email-engagement': frame(
    box(40, 130, 130, 130, { rx: 18 }) + `<g transform="translate(77 158)"><rect width="56" height="40" rx="7" class="soft"/><path d="M4 6 28 24 52 6" fill="none" stroke-width="3" class="as"/></g>` + t(105, 230, 'Marketing', { size: 11.5, weight: 700, anchor: 'middle' }) + t(105, 246, 'Cloud', { size: 11.5, weight: 700, anchor: 'middle' })
    + wire('M170 195 L 478 195', { w: 2.5, arrow: true })
    + [['Sent', 3, 210], ['Open', 1, 290], ['Click', 6, 370], ['Bounce', 2, 440]].map(([l, c, x]) => dot(x, 195, 10, `f${c}`) + t(x, 230, l, { size: 11, weight: 600, anchor: 'middle' })).join('')
    + box(486, 110, 120, 170, { cls: 'card', rx: 16 }) + t(546, 136, 'Data Cloud', { size: 11.5, weight: 700, anchor: 'middle' })
    + [[506, 70, 'f3'], [530, 52, 'f1'], [554, 34, 'f6'], [578, 14, 'f2']].map(([x, h, c]) => `<rect x="${x}" y="${262 - h}" width="16" height="${h}" rx="4" class="${c}"/>`).join(''),
  ),

  // Two extracts side by side; the differences are in how fields are derived.
  'svom-972-tealium-mismatch-explained': frame(
    box(36, 64, 568, 272, { rx: 18 })
    + t(60, 96, 'field', { size: 10.5, cls: 'muted' }) + t(262, 96, 'Data Cloud', { size: 11.5, weight: 700, anchor: 'middle' }) + t(392, 96, 'PROD', { size: 11.5, weight: 700, anchor: 'middle' }) + t(526, 96, 'why', { size: 10.5, cls: 'muted', anchor: 'middle' })
    + `<path d="M56 108 H584" stroke-width="1.5" class="wire"/>`
    + [['Issuing state', 'CA', 'CA', ''], ['Expiration', '06/30', '07/01', 'definition'], ['Tenure', '12 yr', '11 yr', 'definition'], ['Level', 'Plus', 'Plus', ''], ['Member status', 'Active', 'Pending', 'timing']].map(([f, a, b, why], i) => {
      const y = 136 + i * 40;
      const k = why ? 'no' : 'yes';
      return t(60, y + 4, f, { size: 12, weight: 600 }) + pill(222, y - 10, 80, a, why ? 'bar' : 'yes') + pill(352, y - 10, 80, b, k)
        + (why ? pill(482, y - 10, 88, why, why === 'timing' ? 'soft' : 'no') : t(526, y + 4, '=', { size: 14, weight: 700, cls: 'yesi', anchor: 'middle' }));
    }).join('')
    + hub(327, 64, 16, t(327, 72, '≠', { size: 18, weight: 700, cls: 'on', anchor: 'middle' })),
  ),

  // Field by field, from Data Cloud to ConnectSuite.
  'tealium-dc-customer-product-summary': frame(
    cylinder(76, 150, 84, 76, '') + person(76, 196, 1.2) + t(76, 268, 'Data Cloud', { size: 11.5, weight: 700, anchor: 'middle' }) + t(76, 283, 'unified members', { size: 10, cls: 'muted', anchor: 'middle' })
    + wire('M120 190 L 146 190', { arrow: true, accent: true })
    + box(150, 96, 164, 210, { cls: 'card', rx: 14 }) + t(166, 122, 'BigQuery extract', { size: 11.5, weight: 700 }) + t(166, 138, 'Tealium column names', { size: 9.5, cls: 'muted' })
    + box(452, 96, 164, 210, { rx: 14 }) + t(468, 122, 'ConnectSuite', { size: 11.5, weight: 700 }) + t(468, 138, 'product summary', { size: 9.5, cls: 'muted' })
    + t(383, 86, 'member for member', { size: 10, cls: 'muted', anchor: 'middle' })
    + [1, 1, 0, 1, 1].map((ok, i) => {
      const y = 166 + i * 26;
      return bar(166, y, 70 + ((i * 17) % 50), 'accent') + bar(468, y, 70 + ((i * 17) % 50), 'bar')
        + wire(`M314 ${y + 3} L 356 ${y + 3}`, { dash: true }) + wire(`M410 ${y + 3} L 452 ${y + 3}`, { dash: true })
        + pill(358, y - 7, 50, ok ? '=' : '≠', ok ? 'yes' : 'no');
    }).join(''),
  ),

  // A signal reaches the agent, it reasons, and returns the next best action.
  'nba-agentic-workflow': frame(
    t(20, 96, 'Sources', { size: 10.5, cls: 'muted' })
    + chip(20, 108, 124, 'ERS', 2) + chip(20, 170, 124, 'Members', 1) + chip(20, 232, 124, 'Insurance', 3)
    + [128, 190, 252].map((y) => wire(`M144 ${y} C 160 ${y}, 160 190, 172 190`)).join('')
    + cylinder(204, 160, 60, 56, '') + t(204, 252, 'Data Cloud', { size: 11, weight: 700, anchor: 'middle' }) + t(204, 266, 'segments', { size: 10, cls: 'muted', anchor: 'middle' })
    + wire('M234 190 L 262 190', { arrow: true })
    + `<path d="M292 162 l28 28 -28 28 -28 -28z" class="card" stroke-width="1.5"/>` + t(292, 195, 'Δ?', { size: 13, weight: 700, cls: 'accent', anchor: 'middle' }).replace('Δ', '&#916;')
    + t(292, 238, 'skip if', { size: 10, cls: 'muted', anchor: 'middle' }) + t(292, 251, 'unchanged', { size: 10, cls: 'muted', anchor: 'middle' })
    + pill(250, 104, 84, 'batch', 'bar') + pill(250, 130, 84, 'real-time', 'soft')
    + wire('M320 190 L 350 190', { arrow: true, accent: true })
    + hub(386, 190, 30, `<path d="M386 168l6 16 16 6-16 6-6 16-6-16-16-6 16-6z" class="on"/>`) + t(386, 248, 'Agentforce', { size: 11, weight: 700, anchor: 'middle' }) + t(386, 262, 'rank 5 options', { size: 10, cls: 'muted', anchor: 'middle' })
    + wire('M418 190 L 450 190', { arrow: true, accent: true })
    + box(454, 112, 166, 150, { cls: 'card', rx: 14 }) + `<path d="M454 136 h166" stroke-width="1.5" class="wire"/>` + dot(470, 124, 3.5, 'f2') + dot(482, 124, 3.5, 'f5') + dot(494, 124, 3.5, 'f3')
    + box(470, 150, 134, 56, { cls: 'soft', rx: 8, extra: 'stroke="none"' }) + t(482, 172, 'Next best action', { size: 10.5, weight: 700, cls: 'accent' }) + bar(482, 186, 80, 'accent')
    + bar(470, 220, 120) + bar(470, 236, 90)
    + t(537, 284, 'Website', { size: 11, weight: 700, anchor: 'middle' }) + t(537, 298, 'Digital Actions', { size: 10, cls: 'muted', anchor: 'middle' }),
  ),
};

fs.mkdirSync(OUT, { recursive: true });
for (const [name, svg] of Object.entries(COVERS)) fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
console.log(`Wrote ${Object.keys(COVERS).length} covers to ${path.relative(process.cwd(), OUT)}`);
