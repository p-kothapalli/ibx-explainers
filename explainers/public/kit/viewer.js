import './site.js';
import { onThemeChange } from './theme.js';
import { createStory } from './story.js';
import { initVariants } from './variants.js';
import { createDiagramRenderer, sceneToMermaid } from './render/mermaid.js';
import { openZoom } from './zoom.js';
import { initEmbedDialog, initEmbedMessaging } from './embed.js';

const data = JSON.parse(document.getElementById('explainer-data').textContent);
const root = document.querySelector('.explainer');
const stageEl = document.getElementById('stage');
const diagramHost = stageEl.querySelector('.stage-diagram');
const canvasHost = stageEl.querySelector('.stage-canvas-host');
const labelsHost = stageEl.querySelector('.stage-labels');
const expandBtn = stageEl.querySelector('[data-action="expand"]');

let mode = 'loading';
let scene = null;
let diagrams = null;
let currentIndex = Math.max(0, data.steps.findIndex((s) => s.id === data.initialStep));

const variants = initVariants({
  variants: data.variants,
  defaultVariant: data.defaultVariant,
  onChange: () => {
    scene?.refreshLabels();
    if (diagrams) showDiagram(currentIndex);
  },
});

const isPortrait = () => {
  const r = stageEl.getBoundingClientRect();
  return r.height > r.width * 0.9;
};

// Left-to-right flowcharts get tiny in a tall stage, so turn them top-to-bottom.
function orient(src) {
  if (!src || !isPortrait()) return src;
  return src.replace(/^(\s*(?:flowchart|graph)\s+)(LR|RL)\b/, '$1TB');
}

function diagramSource(index) {
  const steps = data.steps;
  if (mode === 'fallback') {
    return orient(variants.substitute(steps[index].mermaid ?? sceneToMermaid(data.scene, steps[index].stage, variants.substitute)));
  }
  for (let i = index; i >= 0; i -= 1) if (steps[i].mermaid) return orient(variants.substitute(steps[i].mermaid));
  for (let i = index + 1; i < steps.length; i += 1) if (steps[i].mermaid) return orient(variants.substitute(steps[i].mermaid));
  return null;
}

let lastPortrait = null;
new ResizeObserver(() => {
  const portrait = isPortrait();
  if (portrait === lastPortrait) return;
  lastPortrait = portrait;
  if (diagrams && mode !== 'scene') showDiagram(currentIndex);
}).observe(stageEl);

async function showDiagram(index) {
  await diagrams.show(diagramSource(index));
  if (index === currentIndex) stageEl.dataset.step = data.steps[index].id;
}

function updateExpandButton() {
  const label = mode === 'scene' ? 'Full screen' : 'Expand diagram';
  expandBtn.setAttribute('aria-label', label);
  expandBtn.title = label;
}

async function useDiagrams(nextMode) {
  mode = nextMode;
  diagrams ??= createDiagramRenderer({ host: diagramHost });
  await diagrams.init();
  stageEl.dataset.stage = mode;
  updateExpandButton();
  await showDiagram(currentIndex);
}

async function setupStage() {
  if (data.scene) {
    try {
      const mod = await import('./render/scene3d.js');
      if (!mod.webglAvailable()) throw new Error('WebGL 2 is not available');
      scene = mod.createScene3D({
        host: canvasHost,
        labelsHost,
        scene: data.scene,
        substitute: variants.substitute,
        onContextLost: () => {
          scene?.dispose();
          scene = null;
          useDiagrams('fallback');
        },
      });
      scene.setStep(data.steps[currentIndex].stage, { instant: true });
      mode = 'scene';
      stageEl.dataset.stage = 'scene';
      stageEl.dataset.step = data.steps[currentIndex].id;
      updateExpandButton();
      return;
    } catch (err) {
      console.warn('[explainer] 3D stage unavailable, showing diagrams instead:', err);
      scene?.dispose?.();
      scene = null;
      await useDiagrams('fallback');
      return;
    }
  }
  await useDiagrams('diagram');
}

function onStep(id, index) {
  currentIndex = index;
  const step = data.steps[index];
  diagramHost.setAttribute('aria-label', `Diagram for step ${index + 1}: ${step.title}`);
  if (scene) {
    scene.setStep(step.stage);
    stageEl.dataset.step = id;
  } else if (diagrams) {
    showDiagram(index);
  }
  embedMessaging?.notifyStep();
}

const story = createStory({ root, initialId: data.initialStep, onChange: onStep });

expandBtn.addEventListener('click', () => {
  if (mode === 'scene') {
    if (document.fullscreenElement) document.exitFullscreen();
    else stageEl.requestFullscreen?.().catch(() => {});
  } else {
    openZoom(diagrams?.currentSvg(), data.steps[currentIndex].title);
  }
});

onThemeChange(() => {
  scene?.refreshTheme();
  if (diagrams && mode !== 'scene') diagrams.refreshTheme();
});

initEmbedDialog({ slug: data.slug, title: data.title, getStep: () => story.current });
const embedMessaging = initEmbedMessaging({ slug: data.slug, getStep: () => story.current });

// Load three.js or Mermaid only when the stage is about to be seen.
const lazy = new IntersectionObserver((entries) => {
  if (!entries.some((e) => e.isIntersecting)) return;
  lazy.disconnect();
  setupStage().finally(() => document.documentElement.setAttribute('data-ready', ''));
}, { rootMargin: '400px 0px' });
lazy.observe(stageEl);
