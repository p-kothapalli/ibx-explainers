// Resolve CSS colour tokens (oklch, light-dark(), color-mix()...) to sRGB.
// three.js and Mermaid only understand hex/rgb.

let probe;
let ctx;

function ensure() {
  if (probe) return;
  probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
  probe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(probe);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  ctx = canvas.getContext('2d', { willReadFrequently: true });
}

const toHex = (n) => n.toString(16).padStart(2, '0');

export function resolveColor(value) {
  ensure();
  probe.style.color = '';
  probe.style.color = value.startsWith('--') ? `var(${value})` : value;
  const computed = getComputedStyle(probe).color;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = computed;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return { r, g, b, a: a / 255, hex: `#${toHex(r)}${toHex(g)}${toHex(b)}` };
}

export function hex(value) {
  return resolveColor(value).hex;
}
