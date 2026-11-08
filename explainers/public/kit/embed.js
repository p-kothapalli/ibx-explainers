import { copyText, toast } from './site.js';
import { explainerPath } from './base.js';

const MESSAGE_TYPE = 'explainer-kit:resize';
let dialog;

function embedUrl(slug, stepId, includeStep) {
  const url = new URL(explainerPath(slug), location.origin);
  url.searchParams.set('embed', '1');
  if (includeStep && stepId) url.searchParams.set('step', stepId);
  return url.toString();
}

function iframeSnippet(url, title) {
  const safeTitle = title.replace(/"/g, '&quot;');
  return `<iframe src="${url}" title="${safeTitle}" width="100%" height="640" style="border:0;border-radius:12px" loading="lazy" allow="fullscreen"></iframe>`;
}

function build({ slug, title, getStep }) {
  dialog = document.createElement('dialog');
  dialog.className = 'dialog';
  dialog.setAttribute('aria-labelledby', 'embed-title');
  dialog.innerHTML = `
    <div class="dialog-head"><h2 id="embed-title">Embed this explainer</h2>
      <button class="icon-btn" type="button" data-close aria-label="Close"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="dialog-body">
      <label class="check"><input type="checkbox" data-include-step> Start at the current step</label>
      <div class="field">
        <span class="field-label" id="embed-link-label">Link (paste into Confluence and choose the Embed view)</span>
        <div class="field-row"><input type="text" readonly data-link aria-labelledby="embed-link-label"><button class="btn btn-ghost" type="button" data-copy="link">Copy</button></div>
      </div>
      <div class="field">
        <span class="field-label" id="embed-code-label">iframe code (for an HTML or iframe macro)</span>
        <div class="field-row"><textarea readonly data-code aria-labelledby="embed-code-label"></textarea><button class="btn btn-ghost" type="button" data-copy="code">Copy</button></div>
      </div>
      <p class="hint">The host site must be listed in this app's <code>FRAME_ANCESTORS</code> setting, or the browser will refuse to show the frame. Anyone with the link can view it.</p>
    </div>`;
  document.body.append(dialog);

  const include = dialog.querySelector('[data-include-step]');
  const link = dialog.querySelector('[data-link]');
  const code = dialog.querySelector('[data-code]');
  const refresh = () => {
    const url = embedUrl(slug, getStep(), include.checked);
    link.value = url;
    code.value = iframeSnippet(url, title);
  };
  include.addEventListener('change', refresh);
  dialog.addEventListener('click', async (e) => {
    if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    const which = e.target.closest('[data-copy]')?.dataset.copy;
    if (which && await copyText(which === 'link' ? link.value : code.value)) {
      toast(which === 'link' ? 'Embed link copied' : 'iframe code copied');
    }
  });
  dialog.refresh = refresh;
}

export function initEmbedDialog(options) {
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-action="embed"]')) return;
    if (!dialog) build(options);
    dialog.refresh();
    dialog.showModal();
  });
}

// When embedded, tell the host page our content height so containers that
// listen (custom macros, plain pages) can size the iframe without scrollbars.
export function initEmbedMessaging({ slug, getStep }) {
  if (!document.documentElement.hasAttribute('data-embed') || window.parent === window) return;
  let lastHeight = 0;
  const post = (extra = {}) => {
    const height = Math.ceil(document.documentElement.scrollHeight);
    window.parent.postMessage({ type: MESSAGE_TYPE, slug, step: getStep(), height, ...extra }, '*');
    lastHeight = height;
  };
  new ResizeObserver(() => {
    if (Math.abs(document.documentElement.scrollHeight - lastHeight) > 1) post();
  }).observe(document.documentElement);
  post();
  return { notifyStep: () => post() };
}
