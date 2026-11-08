const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = (n) => String(n).padStart(2, '0');

export function createStory({ root, onChange, initialId }) {
  const grid = root.querySelector('.story-grid');
  const list = root.querySelector('.steps');
  const shell = root.querySelector('.stage-shell');
  const steps = [...list.querySelectorAll('.step')];
  const ids = steps.map((s) => s.dataset.step);
  const dots = [...root.querySelectorAll('.dot')];
  const prevBtn = root.querySelector('[data-action="prev"]');
  const nextBtn = root.querySelector('[data-action="next"]');
  const caption = {
    num: root.querySelector('.stage-num'),
    title: root.querySelector('.stage-title'),
  };
  const progress = document.querySelector('.progress span');

  let mode = readMode();
  let current = -1;
  let programmaticUntil = 0;
  let ticking = false;

  function readMode() {
    return getComputedStyle(grid).getPropertyValue('--story-mode').trim() || 'deck';
  }

  function activate(index) {
    if (index === current || index < 0 || index >= steps.length) return;
    current = index;
    steps.forEach((s, i) => {
      s.classList.toggle('is-active', i === index);
      s.setAttribute('aria-current', i === index ? 'step' : 'false');
    });
    dots.forEach((d, i) => {
      d.classList.toggle('is-active', i === index);
      d.classList.toggle('is-done', i < index);
      if (i === index) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === steps.length - 1;
    caption.num.textContent = pad(index + 1);
    caption.title.textContent = steps[index].querySelector('.step-title')?.textContent ?? '';
    history.replaceState(history.state, '', `${location.pathname}${location.search}#${ids[index]}`);
    updateProgress();
    onChange?.(ids[index], index);
  }

  function updateProgress() {
    if (!progress) return;
    let value;
    if (mode === 'deck') {
      value = (current + 1) / steps.length;
    } else {
      const max = document.documentElement.scrollHeight - innerHeight;
      value = max > 0 ? scrollY / max : 1;
    }
    progress.style.setProperty('--progress', Math.min(1, Math.max(0, value)).toFixed(4));
  }

  function computeActive() {
    if (mode === 'deck') {
      const w = list.clientWidth || 1;
      return Math.round(list.scrollLeft / w);
    }
    let line;
    if (mode === 'pinned') {
      const bottom = shell.getBoundingClientRect().bottom;
      line = bottom + (innerHeight - bottom) * 0.35;
    } else {
      line = innerHeight * 0.5;
    }
    let index = 0;
    steps.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) index = i;
    });
    return index;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      updateProgress();
      if (performance.now() < programmaticUntil) return;
      activate(computeActive());
    });
  }

  function goTo(target, { smooth = true } = {}) {
    const index = typeof target === 'number' ? target : ids.indexOf(target);
    if (index < 0) return;
    const behavior = smooth && !reducedMotion() ? 'smooth' : 'auto';
    programmaticUntil = performance.now() + (behavior === 'smooth' ? 2000 : 80);
    if (mode === 'deck') {
      list.scrollTo({ left: index * list.clientWidth, behavior });
      if (!document.documentElement.hasAttribute('data-embed')) {
        const rect = grid.getBoundingClientRect();
        if (rect.top < -4 || rect.bottom > innerHeight + 4) grid.scrollIntoView({ behavior, block: 'end' });
      }
    } else {
      const step = steps[index];
      const rect = step.getBoundingClientRect();
      let y;
      if (mode === 'pinned') {
        y = scrollY + rect.top - shell.getBoundingClientRect().height - 40;
        if (shell.getBoundingClientRect().top > 100) y = scrollY + rect.top - innerHeight * 0.5;
      } else {
        y = scrollY + rect.top - (innerHeight - Math.min(rect.height, innerHeight * 0.8)) / 2;
      }
      window.scrollTo({ top: Math.max(0, y), behavior });
    }
    activate(index);
  }

  const next = () => goTo(Math.min(current + 1, steps.length - 1));
  const prev = () => goTo(Math.max(current - 1, 0));

  root.addEventListener('click', (e) => {
    const target = e.target.closest('[data-goto]');
    if (target) {
      e.preventDefault();
      goTo(target.dataset.goto);
      return;
    }
    if (e.target.closest('[data-action="next"]')) next();
    if (e.target.closest('[data-action="prev"]')) prev();
  });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, dialog, [contenteditable="true"]')) return;
    const key = e.key;
    const forward = key === 'j' || key === 'ArrowRight' || (mode === 'deck' && key === 'ArrowDown');
    const back = key === 'k' || key === 'ArrowLeft' || (mode === 'deck' && key === 'ArrowUp');
    if (forward) { e.preventDefault(); next(); }
    if (back) { e.preventDefault(); prev(); }
  });

  const onScrollEnd = (e) => {
    if (!programmaticUntil || (e.currentTarget === list) !== (mode === 'deck')) return;
    programmaticUntil = 0;
    onScroll();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  list.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('scrollend', onScrollEnd);
  list.addEventListener('scrollend', onScrollEnd);
  window.addEventListener('ek:goto', (e) => goTo(e.detail.id));

  function syncScrollableSteps() {
    steps.forEach((s) => {
      if (mode === 'deck' && s.scrollHeight > s.clientHeight + 1) s.tabIndex = 0;
      else s.removeAttribute('tabindex');
    });
  }

  let resizeTimer;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const nextMode = readMode();
      if (nextMode !== mode) {
        mode = nextMode;
        const keep = current;
        current = -1;
        goTo(keep < 0 ? 0 : keep, { smooth: false });
      } else if (mode === 'deck' && current >= 0) {
        list.scrollTo({ left: current * list.clientWidth });
      }
      syncScrollableSteps();
    }, 120);
  }).observe(grid);

  const fromHash = decodeURIComponent(location.hash.slice(1));
  const start = ids.includes(fromHash) ? fromHash : initialId;
  const startIndex = Math.max(0, ids.indexOf(start));
  const deepLinked = startIndex > 0 || new URLSearchParams(location.search).has('step') || ids.includes(fromHash);
  requestAnimationFrame(() => {
    syncScrollableSteps();
    if (deepLinked) goTo(startIndex, { smooth: false });
    else activate(computeActive());
  });

  return {
    goTo,
    next,
    prev,
    get mode() { return mode; },
    get current() { return ids[current]; },
  };
}
