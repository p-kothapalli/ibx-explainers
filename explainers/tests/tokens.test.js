import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../server/config.js';
import { cardArt } from '../public/kit/art.js';

const css = fs.readFileSync(path.join(ROOT, 'public/kit/tokens.css'), 'utf8');
const OKLCH = /oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/;

function tokenPair(name) {
  const m = css.match(new RegExp(`--${name}:\\s*light-dark\\((oklch\\([^)]*\\)),\\s*(oklch\\([^)]*\\))\\)`));
  assert.ok(m, `token --${name} should be a light-dark() pair of oklch() colours`);
  return { light: parseOklch(m[1]), dark: parseOklch(m[2]) };
}

function parseOklch(str) {
  const [, l, c, h] = str.match(OKLCH);
  return [Number(l) / 100, Number(c), Number(h)];
}

function luminance([L, C, H]) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const r = clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

function contrast(x, y) {
  const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

const backgrounds = ['bg', 'bg-elev', 'bg-sunken', 'surface-2'];

for (const theme of ['light', 'dark']) {
  test(`${theme} theme: text tokens meet WCAG AA (4.5:1) on every surface`, () => {
    for (const fg of ['text', 'text-muted', 'text-subtle']) {
      for (const bg of backgrounds) {
        const ratio = contrast(tokenPair(fg)[theme], tokenPair(bg)[theme]);
        assert.ok(ratio >= 4.5, `--${fg} on --${bg} is ${ratio.toFixed(2)}:1`);
      }
    }
  });

  test(`${theme} theme: strong borders stand out from the page`, () => {
    const ratio = contrast(tokenPair('border-strong')[theme], tokenPair('bg')[theme]);
    assert.ok(ratio >= 1.3, `--border-strong on --bg is ${ratio.toFixed(2)}:1`);
  });
}

test('default accent meets AA as text and behind button text', () => {
  const src = parseOklch(css.match(/--accent-src:\s*(oklch\([^)]*\))/)[1]);
  const lightCap = Number(css.match(/--accent:\s*light-dark\(oklch\(from var\(--accent-src\) min\(l, ([\d.]+)\)/)[1]);
  const lightAccent = [Math.min(src[0], lightCap), src[1], src[2]];
  const darkAccent = [0.76, src[1] * 0.85, src[2]];
  const white = [0.99, 0, 0];
  const darkInk = [0.17, 0.02, 260];
  assert.ok(contrast(lightAccent, tokenPair('bg').light) >= 4.5, 'accent text on light background');
  assert.ok(contrast(darkAccent, tokenPair('bg').dark) >= 4.5, 'accent text on dark background');
  assert.ok(contrast(white, lightAccent) >= 4.5, 'white button text on light accent');
  assert.ok(contrast(darkInk, darkAccent) >= 4.5, 'dark button text on dark accent');
});

test('card art is deterministic per seed and varies between seeds', () => {
  assert.equal(cardArt('order-sync'), cardArt('order-sync'));
  assert.notEqual(cardArt('order-sync'), cardArt('billing'));
  assert.match(cardArt('x'), /^<svg class="art"/);
});
