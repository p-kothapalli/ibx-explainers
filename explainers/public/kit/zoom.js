const icon = (d) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  minus: icon('<path d="M5 12h14"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  fit: icon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  close: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
};

let dialog;
let viewport;
let content;
let titleEl;
let view = { x: 0, y: 0, k: 1 };
let natural = { w: 1, h: 1 };

function apply() {
  content.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
}

function fit() {
  const r = viewport.getBoundingClientRect();
  const k = Math.min((r.width - 48) / natural.w, (r.height - 48) / natural.h, 2.5);
  view = { k, x: (r.width - natural.w * k) / 2, y: (r.height - natural.h * k) / 2 };
  apply();
}

function zoomAt(factor, cx, cy) {
  const k = Math.min(8, Math.max(0.2, view.k * factor));
  const f = k / view.k;
  view = { k, x: cx - (cx - view.x) * f, y: cy - (cy - view.y) * f };
  apply();
}

function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'dialog zoom-dialog';
  dialog.setAttribute('aria-label', 'Expanded diagram');
  dialog.innerHTML = `
    <div class="dialog-head"><h2></h2>
      <div class="zoom-tools">
        <button class="icon-btn" type="button" data-z="out" aria-label="Zoom out">${ICONS.minus}</button>
        <button class="icon-btn" type="button" data-z="in" aria-label="Zoom in">${ICONS.plus}</button>
        <button class="icon-btn" type="button" data-z="fit" aria-label="Fit to screen">${ICONS.fit}</button>
        <button class="icon-btn" type="button" data-z="close" aria-label="Close">${ICONS.close}</button>
      </div>
    </div>
    <div class="zoom-viewport"><div class="zoom-content"></div></div>`;
  document.body.append(dialog);
  viewport = dialog.querySelector('.zoom-viewport');
  content = dialog.querySelector('.zoom-content');
  titleEl = dialog.querySelector('h2');

  dialog.addEventListener('click', (e) => {
    const action = e.target.closest('[data-z]')?.dataset.z;
    const r = viewport.getBoundingClientRect();
    if (action === 'in') zoomAt(1.25, r.width / 2, r.height / 2);
    if (action === 'out') zoomAt(0.8, r.width / 2, r.height / 2);
    if (action === 'fit') fit();
    if (action === 'close') dialog.close();
  });
  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = viewport.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  const pointers = new Map();
  let pinch = null;
  viewport.addEventListener('pointerdown', (e) => {
    viewport.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  viewport.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = viewport.getBoundingClientRect();
      if (pinch) zoomAt(dist / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      pinch = dist;
    } else {
      view.x += e.clientX - prev.x;
      view.y += e.clientY - prev.y;
      apply();
    }
  });
  const end = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
}

export function openZoom(svg, title) {
  if (!svg) return;
  if (!dialog) build();
  const clone = svg.cloneNode(true);
  const vb = svg.viewBox?.baseVal;
  natural = { w: vb?.width || svg.clientWidth || 800, h: vb?.height || svg.clientHeight || 600 };
  clone.removeAttribute('style');
  clone.setAttribute('width', natural.w);
  clone.setAttribute('height', natural.h);
  content.replaceChildren(clone);
  titleEl.textContent = title;
  dialog.showModal();
  requestAnimationFrame(fit);
}
