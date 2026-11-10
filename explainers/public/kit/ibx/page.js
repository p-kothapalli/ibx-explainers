import { initTheme } from "../theme.js";
import { initMenu } from "../menu.js";
import "./figures.js";
import { initScenarios } from "./scenario.js";
import { initFeedback } from "./feedback.js";
import { initReferences } from "./references.js";

// Mermaid measures text while it lays out, so a diagram inside a hidden
// stage figure renders at zero size. Render those figures invisibly in
// place, then hide whichever ones the active step does not show.
function revealForLayout(diagrams) {
  const figures = [
    ...new Set(diagrams.map((d) => d.closest("[data-visual-for][hidden]")))
  ].filter(Boolean);
  figures.forEach((figure) => {
    figure.hidden = false;
    figure.style.visibility = "hidden";
    figure.style.position = "absolute";
  });
  return () => {
    const active = document.querySelector(".stage")?.dataset.step;
    figures.forEach((figure) => {
      figure.style.visibility = "";
      figure.style.position = "";
      figure.hidden = !figure.dataset.visualFor.split(/\s+/).includes(active);
    });
  };
}

async function renderMermaid() {
  const diagrams = [...document.querySelectorAll("[data-mermaid]")];
  if (!diagrams.length) return;
  const restore = revealForLayout(diagrams);
  try {
    const mermaidUrl = new URL(
      "../../vendor/mermaid/dist/mermaid.esm.min.mjs",
      import.meta.url
    );
    const { default: mermaid } = await import(mermaidUrl.href);
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base"
    });
    await mermaid.run({ nodes: diagrams });
  } catch (error) {
    diagrams.forEach((diagram) => {
      diagram.dataset.error = "true";
      diagram.textContent = `Diagram failed: ${error.message}`;
    });
  } finally {
    restore();
  }
}

function initStory() {
  const steps = [...document.querySelectorAll(".step[data-step]")];
  const visuals = [...document.querySelectorAll("[data-visual-for]")];
  const stage = document.querySelector(".stage");
  if (!steps.length) return;

  const activate = (step) => {
    steps.forEach((candidate) => {
      const active = candidate === step;
      candidate.classList.toggle("is-active", active);
      candidate.setAttribute("aria-current", active ? "step" : "false");
    });
    visuals.forEach((visual) => {
      const ids = visual.dataset.visualFor.split(/\s+/);
      visual.hidden = !ids.includes(step.dataset.step);
    });
    if (stage) stage.dataset.step = step.dataset.step;
    history.replaceState(history.state, "", `#${step.dataset.step}`);
  };

  let observer;
  const observeSteps = () => {
    observer?.disconnect();
    const narrow = matchMedia("(max-width: 860px)").matches;
    const stickyBoundary =
      narrow && stage
        ? Math.min(
            innerHeight * 0.7,
            (Number.parseFloat(getComputedStyle(stage).top) || 0) +
              stage.offsetHeight
          )
        : 0;
    observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) activate(visible.target);
      },
      {
        rootMargin: narrow
          ? `-${Math.ceil(stickyBoundary)}px 0px -15%`
          : "-35% 0px -45%",
        threshold: [0.1, 0.5, 0.9]
      }
    );
    steps.forEach((step) => observer.observe(step));
  };
  observeSteps();
  let resizeFrame;
  addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(observeSteps);
  });

  const initial =
    steps.find((step) => step.dataset.step === location.hash.slice(1)) ??
    steps[0];
  activate(initial);
}

function initLinkedTerms() {
  const setActive = (id, active) => {
    document
      .querySelectorAll(`[data-ref="${CSS.escape(id)}"]`)
      .forEach((element) => {
        element.classList.toggle("is-linked", active);
      });
  };
  document.addEventListener("pointerover", (event) => {
    const element = event.target.closest("[data-ref]");
    if (element) setActive(element.dataset.ref, true);
  });
  document.addEventListener("pointerout", (event) => {
    const element = event.target.closest("[data-ref]");
    if (element) setActive(element.dataset.ref, false);
  });
  document.addEventListener("focusin", (event) => {
    const element = event.target.closest("[data-ref]");
    if (element) setActive(element.dataset.ref, true);
  });
  document.addEventListener("focusout", (event) => {
    const element = event.target.closest("[data-ref]");
    if (element) setActive(element.dataset.ref, false);
  });
}

initTheme();
initMenu();
initStory();
initLinkedTerms();
initScenarios();
initFeedback();
initReferences();
await renderMermaid();
document.documentElement.dataset.ready = "";
