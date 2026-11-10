#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { CONTENT_DIR, parseArgs, slugify } from "./lib.mjs";
import { icons } from "../server/icons.js";

const { positional, flags } = parseArgs(process.argv.slice(2));
const title = positional.join(" ").trim();
if (!title) {
  console.error(
    'Usage: npm run new:page -- "Title" [--slug short-name] [--simulation]'
  );
  process.exit(2);
}

const slug = flags.slug || slugify(title);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error(`"${slug}" is not a valid slug.`);
  process.exit(2);
}

const simulation = Boolean(flags.simulation);
const pagesDir = path.join(CONTENT_DIR, "pages");
const metadataDir = path.join(CONTENT_DIR, "page-metadata");
const pageFile = path.join(pagesDir, `${slug}.html`);
const metadataFile = path.join(metadataDir, `${slug}.json`);
if (fs.existsSync(pageFile) || fs.existsSync(metadataFile)) {
  console.error(`An HTML page or metadata file already exists for "${slug}".`);
  process.exit(1);
}

const steps = ["overview", "mechanism", "quality", "meaning", "remember"];
if (simulation) steps.splice(4, 0, "try");
const today = new Date().toISOString().slice(0, 10);

const metadata = {
  title,
  slug,
  file: `${slug}.html`,
  summary: "One sentence that says what the reader will understand by the end.",
  eyebrow: "Explainer",
  order: 1000,
  updated: today,
  draft: true,
  classification: "internal",
  mode: simulation ? "simulation" : "published",
  illustrative: simulation,
  steps,
  ...(simulation ? { badOutcome: "bad" } : {}),
  sources: []
};

const tryStep = simulation
  ? `
      <article class="step" data-step="try">
        <p class="step-label">Try it</p>
        <h2>Change an input and inspect the trace</h2>
        <fieldset data-scenario-group="request">
          <legend>Request type</legend>
          <button type="button" data-value="safe" aria-pressed="true">Safe request</button>
          <button type="button" data-value="blocked" aria-pressed="false" data-outcome="bad">Confidential request</button>
        </fieldset>
        <button type="button" data-run>Run it</button>
        <ol data-trace aria-live="polite"></ol>
        <p class="note">The records and outcomes in this simulation are illustrative.</p>
      </article>`
  : "";

const escapedTitle = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="ek-base" content="../">
  <title>${escapedTitle}</title>
  <link rel="stylesheet" href="../kit/tokens.css">
  <link rel="stylesheet" href="../kit/theme.css">
  <link rel="stylesheet" href="../kit/chrome.css">
  <link rel="stylesheet" href="../kit/ibx/page.css">
</head>
<body>
  <a class="skip-link" href="#story">Skip to the story</a>
  <header class="topbar">
    <div class="topbar-inner">
      <nav class="topbar-left" aria-label="Breadcrumb"><a class="brand" href="../"><span class="brand-mark" aria-hidden="true">IE</span><span class="brand-name">IBX Explainers</span></a><span class="crumb-sep" aria-hidden="true">/</span><span class="crumb">${escapedTitle}</span><span data-crumb-level></span></nav>
      <div class="topbar-right">
        <button class="icon-btn theme-btn" type="button" data-action="theme" aria-label="Theme: system" title="Theme"><span class="theme-icon" data-for="system">${icons.monitor}</span><span class="theme-icon" data-for="light">${icons.sun}</span><span class="theme-icon" data-for="dark">${icons.moon}</span></button>
        <div class="explainer-menu" data-explainer-menu>
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="explainer-menu-panel">All explainers${icons.chevronDown}</button>
          <div class="menu-panel" id="explainer-menu-panel" hidden></div>
        </div>
      </div>
    </div>
  </header>
  <main>
    <section class="page-hero">
      <p class="eyebrow">Explainer</p>
      <h1>${escapedTitle}</h1>
      <p class="lead">One sentence that gives the answer.</p>
      <details class="references">
        <summary>Reference material</summary>
        <p>Add the sources from the paired metadata file.</p>
      </details>
    </section>
    <section class="page-story" id="story" aria-label="Explainer steps">
      <div class="steps">
        <article class="step" data-step="overview"><p class="step-label">Overview</p><h2>State the complete answer first</h2><p>Explain the reader’s starting point.</p></article>
        <article class="step" data-step="mechanism"><p class="step-label">Mechanism</p><h2>Show how the parts work together</h2><p>Use a shared figure or Mermaid diagram.</p></article>
        <article class="step" data-step="quality"><p class="step-label">Quality</p><h2>Show how the result is checked</h2><p>Name the checks and their limits.</p></article>
        <article class="step" data-step="meaning"><p class="step-label">Meaning</p><h2>Say what changes for the reader</h2><p>Turn the mechanism into a decision.</p></article>${tryStep}
        <article class="step" data-step="remember"><p class="step-label">Remember</p><h2>Leave one useful rule</h2><p>End with the action the reader can take.</p></article>
      </div>
      <aside class="stage" aria-label="Visual stage" tabindex="0"><div data-stage-content>Choose a visual for each step.</div></aside>
    </section>
  </main>
  <footer><p>${simulation ? "Simulation data is illustrative." : "No illustrative data is used."}</p></footer>
  <script type="module" src="../kit/ibx/page.js"></script>
</body>
</html>
`;

fs.mkdirSync(pagesDir, { recursive: true });
fs.mkdirSync(metadataDir, { recursive: true });
fs.writeFileSync(pageFile, html);
fs.writeFileSync(metadataFile, `${JSON.stringify(metadata, null, 2)}\n`);
console.log(`Created ${path.relative(process.cwd(), pageFile)}`);
console.log(`Created ${path.relative(process.cwd(), metadataFile)}`);
