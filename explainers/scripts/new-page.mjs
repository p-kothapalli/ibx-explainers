#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONTENT_DIR, parseArgs, slugify } from "./lib.mjs";
import { icons } from "../server/icons.js";

const { positional, flags } = parseArgs(process.argv.slice(2));
const title = positional.join(" ").trim();
if (!title) {
  console.error(
    'Usage: npm run new:page -- "Title" [--slug short-name] [--feature [--reader exec|product-owner|operations|ba-qa|developer]] [--simulation] [--page-kit]'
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

const visualExplainer = !simulation && !flags["page-kit"];
const feature = Boolean(flags.feature);
const READERS = ["exec", "product-owner", "operations", "ba-qa", "developer"];
const reader = typeof flags.reader === "string" ? flags.reader : "product-owner";
if (feature && !READERS.includes(reader)) {
  console.error(`--reader must be one of: ${READERS.join(", ")}`);
  process.exit(2);
}
if (feature && !visualExplainer) {
  console.error("--feature cannot be combined with --simulation or --page-kit.");
  process.exit(2);
}

// A feature page follows the unified-explainer feature story
// (references/feature-narrative.md) on the stage layout.
const featureSteps = ["big-picture", "problem", "day", "rules", "wrong", "measure", "decide"];
const featureRemember = [
  "First thing the reader must remember",
  "Second thing the reader must remember",
  "Third thing the reader must remember"
];
const featureHtml = `<!doctype html>
<html lang="en" data-register="blueprint" data-layout="stage">
<head>
<title>${escapedTitle}</title>
<link rel="stylesheet" href="kit.css" data-ve-kit>
<style>
.meta, section p { overflow-wrap: anywhere; }
</style>
</head>
<body>
<nav class="ve-toc" aria-label="Sections"><div>
<a href="#big-picture">Big picture</a><a href="#problem">Problem</a><a href="#day">A day with it</a><a href="#rules">Rules</a><a href="#wrong">When it goes wrong</a><a href="#measure">Success</a><a href="#decide">Decisions</a>
</div><span class="pos"></span></nav>
<main>
<header class="hero">
  <div class="hero-top">
    <p class="meta"><a href="../">← All IBX explainers</a></p>
    <p class="eyebrow">Feature</p>
    <h1>${escapedTitle}</h1>
  </div>
  <div class="hero-body">
    <p class="lead">One sentence on what changes and for whom. <b>Bold the claim the reader must keep.</b></p>
    <p class="status"><span class="chip warn">Draft</span><span>Status and prerequisites · checked ${today}</span></p>
    <details class="sources-summary">
      <summary>0 sources used for this explainer</summary>
      <ul></ul>
    </details>
  </div>
  <ul class="parts" aria-label="The parts">
    <li data-tone="1"><b>Part one</b><span>what it does</span></li>
    <li data-tone="2"><b>Part two</b><span>what it does</span></li>
    <li data-tone="3"><b>Part three</b><span>what it does</span></li>
  </ul>
</header>

<div class="story">
  <div class="story-stage">
    <figure>
      <div class="frame" tabindex="0" role="group" aria-label="Figure; scroll sideways on a small screen"><svg class="ve-svg" viewBox="0 0 600 300" aria-label="Replace with the one figure that stays in view: the parts and how they connect.">
        <path class="ve-e" data-part="one two" d="M180 150 H240"/>
        <path class="ve-e" data-part="two three" d="M360 150 H420"/>
        <g class="ve-n" data-part="one" data-tone="1"><rect class="sh" x="20" y="110" width="160" height="80" rx="6"/><text x="100" y="155">Part one</text></g>
        <g class="ve-n" data-part="two" data-tone="2"><rect class="sh" x="240" y="110" width="120" height="80" rx="6"/><text x="300" y="155">Part two</text></g>
        <g class="ve-n" data-part="three" data-tone="3"><rect class="sh" x="420" y="110" width="160" height="80" rx="6"/><text x="500" y="155">Part three</text></g>
      </svg></div>
      <figcaption><span class="fig-n">Fig. 1</span>The part each step talks about lights up.</figcaption>
    </figure>
  </div>
  <div class="story-steps">
    <section id="big-picture" data-step="big-picture" data-focus="one two three">
      <p class="ve-label caps kicker">01 · The big picture</p>
      <h2>State the whole answer as one business claim</h2>
      <ul class="rows">
        <li data-tone="1"><b>Part one</b><span>Its plain role, in one line.</span></li>
        <li data-tone="2"><b>Part two</b><span>Its plain role, in one line.</span></li>
        <li data-tone="3"><b>Part three</b><span>Its plain role, in one line.</span></li>
      </ul>
    </section>
    <section id="problem" data-step="problem" data-tone="1" data-focus="one">
      <p class="ve-label caps kicker">02 · The problem today</p>
      <h2>Say who is hurt today and how</h2>
      <p>Give a real or illustrative number.</p>
    </section>
    <section id="day" data-step="day" data-tone="2" data-focus="one two">
      <p class="ve-label caps kicker">03 · A day with it</p>
      <h2>Follow one person through one real request</h2>
      <p>Show before and after for the same task.</p>
    </section>
    <section id="rules" data-step="rules" data-tone="3" data-focus="two three">
      <p class="ve-label caps kicker">04 · The rules</p>
      <h2>State each rule as when X, the system does Y</h2>
      <p>Say what does not change.</p>
    </section>
    <section id="wrong" data-step="wrong" data-tone="3" data-focus="three">
      <p class="ve-label caps kicker">05 · When it goes wrong</p>
      <h2>Show the bad path and what the user sees</h2>
      <p>Name the limitation plainly.</p>
    </section>
  </div>
</div>

<section id="measure" data-step="measure">
  <p class="ve-label caps">06 · How we will know it worked</p>
  <h2>Name the measure that proves it worked</h2>
  <p>Acceptance criteria and measures in business terms.</p>
</section>

<section id="decide" data-step="decide">
  <p class="ve-label caps">07 · Decisions needed</p>
  <h2>Name each open decision and its owner</h2>
  <p>Use &lt;ve-ask&gt; with a default option for each decision.</p>
</section>

<section aria-label="What to remember">
  <p class="ve-label caps">What to remember</p>
  <ol class="remember">
${featureRemember.map((item) => `    <li>${item}.</li>`).join("\n")}
  </ol>
</section>

<details class="appendix">
  <summary>Technical appendix · for developers</summary>
  <p>Objects, classes, components, and dependencies go here, not in the story.</p>
</details>

<section class="sources" aria-label="Sources">
  <p class="ve-label caps">Sources</p>
  <p>List every source with its repository path and checked date. No illustrative data is used.</p>
</section>
</main>
</body>
</html>
`;

const veSteps = ["why", "how", "detail", "meaning", "open"];
const veHtml = `<!doctype html>
<html lang="en" data-register="blueprint">
<head>
<title>${escapedTitle}</title>
<link rel="stylesheet" href="kit.css" data-ve-kit>
<style>
.meta, section p { overflow-wrap: anywhere; }
</style>
</head>
<body>
<nav class="ve-toc" aria-label="Sections"><div>
<a href="#why">Why</a><a href="#how">How it works</a><a href="#detail">Detail</a><a href="#meaning">What it means</a><a href="#open">Open questions</a>
</div><span class="pos"></span></nav>
<main>
<header>
  <p class="meta"><a href="../">← All IBX explainers</a></p>
  <p class="eyebrow">Explainer</p>
  <h1>${escapedTitle}</h1>
  <p class="lead">One sentence that gives the answer. <b>Bold the claim the reader must keep.</b></p>
  <p class="meta">Internal draft · sources checked ${today}</p>
</header>

<section id="why" data-step="why">
  <p class="ve-label caps">1 · Why</p>
  <h2>State the problem as a claim</h2>
  <p>Explain the reader’s starting point. Replace this with a figure.</p>
</section>

<section id="how" data-step="how">
  <p class="ve-label caps">2 · How it works</p>
  <h2>Show how the parts work together</h2>
  <p>Use a hand-drawn SVG figure or a &lt;ve-flow&gt; stepper.</p>
</section>

<section id="detail" data-step="detail">
  <p class="ve-label caps">3 · Detail</p>
  <h2>Show the rule that decides the outcome</h2>
  <p>Use small multiples (.cases) or a .ve-table.</p>
</section>

<section id="meaning" data-step="meaning">
  <p class="ve-label caps">4 · What it means</p>
  <h2>Say what changes for the reader</h2>
  <p>Turn the mechanism into a decision.</p>
</section>

<section id="open" data-step="open">
  <p class="ve-label caps">5 · Open questions</p>
  <h2>Name what is still undecided</h2>
  <p>Use &lt;ve-ask&gt; with a default option for each decision.</p>
</section>

<section class="sources" aria-label="Sources">
  <p class="ve-label caps">Sources</p>
  <p>List every source with its repository path and checked date. No illustrative data is used.</p>
</section>
</main>
</body>
</html>
`;

fs.mkdirSync(pagesDir, { recursive: true });
fs.mkdirSync(metadataDir, { recursive: true });
if (visualExplainer) {
  const srcDir = path.join(CONTENT_DIR, "pages-src");
  const srcFile = path.join(srcDir, `${slug}.src.html`);
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(srcFile, feature ? featureHtml : veHtml);
  const { mode, ...rest } = metadata;
  const veMetadata = {
    ...rest,
    mode,
    engine: "visual-explainer",
    steps: feature ? featureSteps : veSteps,
    ...(feature
      ? { reader, layout: "stage", remember: featureRemember }
      : {})
  };
  fs.writeFileSync(metadataFile, `${JSON.stringify(veMetadata, null, 2)}\n`);
  const rendered = spawnSync(
    process.execPath,
    [path.join(path.dirname(fileURLToPath(import.meta.url)), "ibx/render-page.mjs"), slug, "--no-check"],
    { stdio: "inherit" }
  );
  console.log(`Created ${path.relative(process.cwd(), srcFile)}`);
  console.log(`Created ${path.relative(process.cwd(), metadataFile)}`);
  console.log(`Edit the .src.html, then run: npm run render:page -- ${slug}`);
  process.exit(rendered.status ?? 1);
}
fs.writeFileSync(pageFile, html);
fs.writeFileSync(metadataFile, `${JSON.stringify(metadata, null, 2)}\n`);
console.log(`Created ${path.relative(process.cwd(), pageFile)}`);
console.log(`Created ${path.relative(process.cwd(), metadataFile)}`);
