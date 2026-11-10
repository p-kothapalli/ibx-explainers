import { initTheme } from './theme.js';
import { initPalette } from './palette.js';
import { initMenu } from './menu.js';

const CHECK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>';
const COPY = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';

let toastEl;
let toastTimer;
export function toast(message) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    document.body.append(toastEl);
  }
  toastEl.innerHTML = CHECK;
  toastEl.append(message);
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 1800);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

function initCopyButtons() {
  document.querySelectorAll('.code-block').forEach((block) => {
    if (block.querySelector('.copy-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.setAttribute('aria-label', 'Copy code');
    btn.innerHTML = COPY;
    btn.addEventListener('click', async () => {
      const code = block.querySelector('pre')?.innerText ?? '';
      if (await copyText(code)) {
        btn.classList.add('is-done');
        btn.innerHTML = CHECK;
        setTimeout(() => { btn.classList.remove('is-done'); btn.innerHTML = COPY; }, 1500);
      }
    });
    block.append(btn);
  });
}

initTheme();
initPalette();
initMenu();
initCopyButtons();
