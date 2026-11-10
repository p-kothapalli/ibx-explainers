#!/usr/bin/env node
// Drives a real browser through every explainer and step.
//
//   npm run check                 all explainers, 3 widths x 2 themes
//   npm run check -- --quick      desktop, light theme only
//   npm run check -- --only order-sync
//   npm run check -- --cdn        load three.js/Mermaid from the CDN instead of node_modules
//
// Fails on page errors, failed requests, horizontal overflow, overlapping
// stage labels, diagrams that fail to draw, an unexpected fallback from 3D,
// accessibility violations (axe-core, WCAG 2 A/AA), and embeds that don't render.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { ROOT, loadEnv } from "../server/config.js";
import { createApp } from "../server/index.js";
import { parseArgs } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, ".check");
const VIEWPORTS = flags.quick
  ? [{ name: "desktop", width: 1440, height: 900 }]
  : [
      {
        name: "mobile",
        width: 390,
        height: 844,
        isMobile: true,
        hasTouch: true
      },
      { name: "tablet", width: 820, height: 1180, hasTouch: true },
      { name: "desktop", width: 1440, height: 900 }
    ];
const THEMES = flags.quick ? ["light"] : ["light", "dark"];
const STEP_TIMEOUT = 8000;

const failures = [];
const fail = (where, message) => {
  failures.push({ where, message });
  console.log(`    ✗ ${message}`);
};

function listen(server) {
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve(server.address().port))
  );
}

async function launch() {
  const args = [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist"
  ];
  try {
    return await chromium.launch({ args });
  } catch {
    // Fall back to the installed Google Chrome when Playwright's browser isn't downloaded.
    try {
      return await chromium.launch({ channel: "chrome", args });
    } catch (err) {
      console.error(
        'Could not start a browser. Run "npx playwright install chromium" and try again.'
      );
      console.error(
        'If you are inside a sandboxed agent, run "npm run check" in your own terminal instead.\n'
      );
      throw err;
    }
  }
}

function watchPage(page, origin, where) {
  const problems = [];
  page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console error: ${msg.text()}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && res.url().startsWith(origin))
      problems.push(`HTTP ${res.status()} ${res.url()}`);
  });
  page.on("requestfailed", (req) =>
    problems.push(`request failed: ${req.url()} (${req.failure()?.errorText})`)
  );
  return () => {
    problems.splice(0).forEach((p) => fail(where, p));
  };
}

async function layoutProblems(page) {
  return page.evaluate(() => {
    const out = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > innerWidth + 1)
      out.push(
        `horizontal overflow: page is ${doc.scrollWidth}px wide in a ${innerWidth}px viewport`
      );
    const stageElement =
      document.getElementById("stage") ?? document.querySelector(".stage");
    const stage = stageElement?.getBoundingClientRect();
    const inside = (r) =>
      !stage ||
      (r.left >= stage.left - 1 &&
        r.right <= stage.right + 1 &&
        r.top >= stage.top - 1 &&
        r.bottom <= stage.bottom + 1);
    const labels = [
      ...document.querySelectorAll(".stage-label.is-visible")
    ].map((el) => ({ text: el.textContent, r: el.getBoundingClientRect() }));
    for (let i = 0; i < labels.length; i += 1) {
      if (!inside(labels[i].r))
        out.push(`label outside the stage: "${labels[i].text}"`);
      for (let j = i + 1; j < labels.length; j += 1) {
        const a = labels[i].r;
        const b = labels[j].r;
        if (
          a.left < b.right - 1 &&
          a.right > b.left + 1 &&
          a.top < b.bottom - 1 &&
          a.bottom > b.top + 1
        ) {
          out.push(
            `labels overlap: "${labels[i].text}" and "${labels[j].text}"`
          );
        }
      }
    }
    const broken = document.querySelector(".stage-diagram .diagram-empty");
    if (broken) out.push(`diagram failed: ${broken.textContent.slice(0, 160)}`);
    const stageEl = stageElement;
    const svg =
      stageEl &&
      stageEl.dataset.stage !== "scene" &&
      document.querySelector(".stage-diagram svg");
    if (svg) {
      const r = svg.getBoundingClientRect();
      if (!inside(r)) out.push("diagram is bigger than the stage");
      if (r.width < 80 || r.height < 60)
        out.push(
          `diagram is tiny (${Math.round(r.width)}×${Math.round(r.height)})`
        );
    }
    const active = document.querySelector(".step.is-active");
    if (
      stageEl &&
      active &&
      stageEl.dataset.step &&
      active.dataset.step !== stageEl.dataset.step
    ) {
      out.push(
        `stage shows "${stageEl.dataset.step}" but the active step is "${active.dataset.step}"`
      );
    }
    const card = active?.querySelector(".step-card");
    if (card && card.scrollWidth > card.clientWidth + 1)
      out.push(`step "${active.dataset.step}" is wider than its card`);
    return out;
  });
}

async function axe(page, where) {
  const results = await new AxeBuilder({ page })
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22aa",
      "best-practice"
    ])
    .exclude(".stage-canvas-host")
    .analyze();
  for (const v of results.violations) {
    const targets = v.nodes
      .slice(0, 3)
      .map((n) => n.target.join(" "))
      .join(", ");
    fail(where, `a11y ${v.id} (${v.impact}): ${v.help} — ${targets}`);
  }
}

async function goToStep(page, id) {
  await page.evaluate(
    (stepId) =>
      window.dispatchEvent(
        new CustomEvent("ek:goto", { detail: { id: stepId } })
      ),
    id
  );
  await page.waitForFunction(
    (stepId) => document.getElementById("stage")?.dataset.step === stepId,
    id,
    { timeout: STEP_TIMEOUT }
  );
  await page.waitForTimeout(500);
}

async function checkExplainer(browser, origin, ex, vp, theme) {
  const where = `${ex.slug} @ ${vp.name}/${theme}`;
  console.log(`  ${where}`);
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    colorScheme: theme,
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const flush = watchPage(page, origin, where);
  const dir = path.join(OUT, ex.slug);
  fs.mkdirSync(dir, { recursive: true });

  await page.goto(`${origin}/e/${ex.slug}`, { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(dir, `${vp.name}-${theme}-00-intro.png`)
  });
  await axe(page, where);

  try {
    await goToStep(page, ex.steps[0].id);
    await page.waitForSelector("html[data-ready]", { timeout: 20000 });
  } catch {
    fail(where, "stage never became ready");
  }
  const stageMode = await page.evaluate(
    () => document.getElementById("stage")?.dataset.stage
  );
  const expected = ex.scene ? "scene" : "diagram";
  if (stageMode !== expected)
    fail(where, `stage is "${stageMode}", expected "${expected}"`);

  for (const step of ex.steps) {
    try {
      await goToStep(page, step.id);
    } catch {
      fail(where, `step "${step.id}" never became active`);
      continue;
    }
    (await layoutProblems(page)).forEach((p) =>
      fail(where, `step "${step.id}": ${p}`)
    );
    await page.screenshot({
      path: path.join(
        dir,
        `${vp.name}-${theme}-${String(step.index + 1).padStart(2, "0")}-${step.id}.png`
      )
    });
  }
  if (vp.name === "desktop") await axe(page, `${where} (stage visible)`);
  flush();
  await context.close();
}

async function goToHtmlStep(page, id) {
  await page.evaluate((stepId) => {
    document
      .querySelector(`.step[data-step="${CSS.escape(stepId)}"]`)
      ?.scrollIntoView({ block: "center" });
  }, id);
  await page.waitForFunction(
    (stepId) => document.querySelector(".stage")?.dataset.step === stepId,
    id,
    { timeout: STEP_TIMEOUT }
  );
  await page.waitForTimeout(250);
}

async function runHtmlScenarios(page, spec, where) {
  if (spec.mode !== "simulation") return;
  const run = page.locator("[data-run]");
  const groups = await page
    .locator("[data-scenario-group]")
    .evaluateAll((items) =>
      items.map((item) => ({
        id: item.dataset.scenarioGroup,
        values: [...item.querySelectorAll("button[data-value]")].map(
          (button) => button.dataset.value
        )
      }))
    );
  let sawExpectedBad = false;

  const expectedOutcome = () =>
    page
      .locator('[data-scenario-group] button[aria-pressed="true"]')
      .evaluateAll((buttons) =>
        buttons.some((button) => button.dataset.outcome === "bad")
          ? "bad"
          : "good"
      );
  const runOnce = async (label) => {
    const expected = await expectedOutcome();
    await run.click();
    await page.waitForFunction(
      () => document.querySelector("[data-trace]")?.dataset.outcome
    );
    const outcome = await page
      .locator("[data-trace]")
      .getAttribute("data-outcome");
    if (outcome !== expected)
      fail(
        where,
        `Try-it "${label}" returned "${outcome}", expected "${expected}"`
      );
    sawExpectedBad ||= outcome === spec.badOutcome;
    await page.screenshot({
      path: path.join(OUT, spec.slug, `try-${label}.png`)
    });
  };

  await runOnce("defaults");
  for (const group of groups) {
    for (const value of group.values) {
      await page
        .locator(
          `[data-scenario-group="${group.id}"] button[data-value="${value}"]`
        )
        .click();
      await runOnce(`${group.id}-${value}`);
    }
  }
  if (!sawExpectedBad)
    fail(
      where,
      `Try-it never produced declared bad outcome "${spec.badOutcome}"`
    );
}

// Visual-explainer pages are long-form documents: each step is a section, not
// a scroll-driven stage, and the renderer has already checked figure layout.
async function checkVisualExplainerPage(page, spec, vp, theme, where, dir) {
  await axe(page, where);
  for (const [index, step] of spec.steps.entries()) {
    const section = page.locator(`[data-step="${step}"]`);
    if (!(await section.count())) {
      fail(where, `step "${step}" has no section`);
      continue;
    }
    await section.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({
      path: path.join(
        dir,
        `${vp.name}-${theme}-${String(index + 1).padStart(2, "0")}-${step}.png`
      )
    });
  }
  const sideways = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  if (sideways) fail(where, "page scrolls sideways");
}

async function checkHtmlPage(browser, origin, spec, vp, theme) {
  const where = `${spec.slug} (HTML) @ ${vp.name}/${theme}`;
  console.log(`  ${where}`);
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    colorScheme: theme,
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const flush = watchPage(page, origin, where);
  const dir = path.join(OUT, spec.slug);
  fs.mkdirSync(dir, { recursive: true });
  await page.goto(`${origin}/pages/${spec.file}`, { waitUntil: "networkidle" });
  if (spec.engine === "visual-explainer") {
    await checkVisualExplainerPage(page, spec, vp, theme, where, dir);
    flush();
    await context.close();
    return;
  }
  try {
    await page.waitForSelector("html[data-ready]", { timeout: 20000 });
  } catch {
    fail(where, "page never became ready");
  }
  await axe(page, where);
  for (const [index, step] of spec.steps.entries()) {
    try {
      await goToHtmlStep(page, step);
    } catch {
      fail(where, `step "${step}" never became active`);
      continue;
    }
    (await layoutProblems(page)).forEach((problem) =>
      fail(where, `step "${step}": ${problem}`)
    );
    const diagramError = await page
      .locator('[data-mermaid][data-error="true"]')
      .count();
    if (diagramError) fail(where, `step "${step}": Mermaid failed to render`);
    if (vp.name === "desktop") await axe(page, `${where} · ${step}`);
    await page.screenshot({
      path: path.join(
        dir,
        `${vp.name}-${theme}-${String(index + 1).padStart(2, "0")}-${step}.png`
      )
    });
  }
  if (vp.name === "desktop" && theme === "light")
    await runHtmlScenarios(page, spec, where);
  flush();
  await context.close();
}

async function checkHome(browser, origin, vp, theme) {
  const where = `home @ ${vp.name}/${theme}`;
  console.log(`  ${where}`);
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    colorScheme: theme,
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const flush = watchPage(page, origin, where);
  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  (await layoutProblems(page)).forEach((p) => fail(where, p));
  await axe(page, where);
  fs.mkdirSync(path.join(OUT, "home"), { recursive: true });
  await page.screenshot({
    path: path.join(OUT, "home", `${vp.name}-${theme}.png`),
    fullPage: true
  });

  await page.keyboard.press(
    process.platform === "darwin" ? "Meta+K" : "Control+K"
  );
  const opened = await page
    .waitForSelector("dialog.palette[open]", { timeout: 3000 })
    .then(
      () => true,
      () => false
    );
  if (!opened) fail(where, "command palette did not open with Cmd/Ctrl+K");
  flush();
  await context.close();
}

async function checkEmbed(browser, harnessOrigin, ex) {
  const where = `${ex.slug} @ embedded`;
  console.log(`  ${where}`);
  const context = await browser.newContext({
    viewport: { width: 1100, height: 760 }
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(
    `${harnessOrigin}/frame?slug=${encodeURIComponent(ex.slug)}`,
    { waitUntil: "load" }
  );
  try {
    const frame = page.frameLocator("iframe");
    await frame
      .locator("html[data-embed][data-ready]")
      .waitFor({ timeout: 20000 });
    const step = await frame.locator("#stage").getAttribute("data-step");
    if (!step) fail(where, "embedded stage has no active step");
    const heightMessage = await page.evaluate(
      () => window.__lastMessage?.height ?? 0
    );
    if (!heightMessage)
      fail(where, "embedded page did not post its height to the host");
  } catch {
    fail(
      where,
      "explainer did not render inside a cross-origin iframe (check FRAME_ANCESTORS handling)"
    );
  }
  fs.mkdirSync(path.join(OUT, ex.slug), { recursive: true });
  await page.screenshot({ path: path.join(OUT, ex.slug, "embedded.png") });
  errors.forEach((e) => fail(where, `host page error: ${e}`));
  await context.close();
}

function harness(getAppOrigin) {
  return http.createServer((req, res) => {
    const appOrigin = getAppOrigin();
    const url = new URL(req.url, "http://localhost");
    if (url.pathname !== "/frame") {
      res.writeHead(404).end();
      return;
    }
    const slug = encodeURIComponent(url.searchParams.get("slug") || "");
    res.writeHead(200, { "content-type": "text/html" });
    res.end(`<!doctype html><title>Embed test</title>
<body style="margin:0;padding:24px;background:#eef0f4;font-family:sans-serif">
<p>Host page (different origin) embedding the explainer:</p>
<iframe src="${appOrigin}/e/${slug}?embed=1" title="Explainer" width="100%" height="640" style="border:0;border-radius:12px;background:#fff"></iframe>
<script>addEventListener('message', (e) => { if (e.data && e.data.type === 'explainer-kit:resize') window.__lastMessage = e.data; });</script>
</body>`);
  });
}

async function writeContactSheet(browser) {
  const images = [];
  for (const folder of fs
    .readdirSync(OUT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())) {
    const dir = path.join(OUT, folder.name);
    const candidates = fs
      .readdirSync(dir)
      .filter(
        (file) =>
          file.endsWith(".png") &&
          (file.includes("desktop-light") || file.startsWith("try-"))
      );
    for (const file of candidates) {
      images.push({
        label: `${folder.name} · ${file}`,
        src: `data:image/png;base64,${fs.readFileSync(path.join(dir, file)).toString("base64")}`
      });
    }
  }
  if (!images.length) return;
  // One full-page capture of hundreds of images exceeds Chromium's maximum
  // screenshot size, so large runs are split across numbered sheets.
  const perSheet = 30;
  const sheets = Math.ceil(images.length / perSheet);
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const page = await context.newPage();
  for (let sheet = 0; sheet < sheets; sheet++) {
    const batch = images.slice(sheet * perSheet, (sheet + 1) * perSheet);
    const suffix = sheets > 1 ? `-${String(sheet + 1).padStart(2, "0")}` : "";
    const heading = sheets > 1 ? ` (${sheet + 1} of ${sheets})` : "";
    await page.setContent(`<!doctype html><style>
    body{margin:24px;background:#f5f6f8;color:#1b1d22;font:14px system-ui}
    h1{font-size:24px}main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
    figure{margin:0;background:white;border:1px solid #ccd0d8;padding:10px}
    img{display:block;width:100%;height:260px;object-fit:contain;background:#eef0f4}
    figcaption{padding-top:8px;overflow-wrap:anywhere}
  </style><h1>Explainer check contact sheet${heading}</h1><main>${batch.map((image) => `<figure><img src="${image.src}" alt=""><figcaption>${image.label}</figcaption></figure>`).join("")}</main>`);
    await page.screenshot({
      path: path.join(OUT, `contact-sheet${suffix}.png`),
      fullPage: true
    });
  }
  await context.close();
}

async function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  let origin = "";
  const hostServer = harness(() => origin);
  const hostPort = await listen(hostServer);
  const harnessOrigin = `http://127.0.0.1:${hostPort}`;

  const env = {
    ...loadEnv({ ...process.env, ASSET_SOURCE: flags.cdn ? "cdn" : "local" }),
    frameAncestors: [harnessOrigin],
    watch: false,
    sitePassword: ""
  };
  const { app, store, htmlPages } = await createApp(env);
  store.errors().forEach((e) => fail("content", e));
  const appServer = http.createServer(app);
  const rootOrigin = `http://localhost:${await listen(appServer)}`;
  origin =
    env.basePath === "/"
      ? rootOrigin
      : `${rootOrigin}${env.basePath.replace(/\/$/, "")}`;

  let list = store.list();
  let pageList = htmlPages.list;
  if (typeof flags.only === "string") {
    list = list.filter((ex) => ex.slug === flags.only);
    pageList = pageList.filter((page) => page.slug === flags.only);
  }
  if (!list.length && !pageList.length) {
    console.error("No explainers to check.");
    process.exit(1);
  }

  const browser = await launch();
  console.log(
    `Checking ${list.length} Markdown and ${pageList.length} HTML explainer(s) at ${origin} (three.js/Mermaid from ${env.assetSource})`
  );
  try {
    for (const vp of VIEWPORTS) {
      for (const theme of THEMES) {
        await checkHome(browser, origin, vp, theme);
        for (const ex of list)
          await checkExplainer(browser, origin, ex, vp, theme);
        for (const page of pageList)
          await checkHtmlPage(browser, origin, page, vp, theme);
      }
    }
    for (const ex of list) await checkEmbed(browser, harnessOrigin, ex);
    await writeContactSheet(browser);
  } finally {
    await browser.close();
    appServer.close();
    hostServer.close();
  }

  fs.writeFileSync(
    path.join(OUT, "report.json"),
    JSON.stringify({ failures }, null, 2)
  );
  console.log(`\nScreenshots: ${path.relative(ROOT, OUT)}/`);
  if (failures.length) {
    console.log(
      `✗ ${failures.length} problem(s). Details in .check/report.json`
    );
    process.exit(1);
  }
  console.log("✓ All pages passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
