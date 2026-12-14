#!/usr/bin/env node
// Renders visual-explainer page sources (content/pages-src/<slug>.src.html)
// into served pages (content/pages/<slug>.html).
//   npm run render:page -- <slug> [<slug> ...]
//   npm run render:page -- --all
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { withStageLayout } from "./stage-layout.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const REPO = path.resolve(ROOT, "..");
const RENDERER = path.join(
  REPO,
  ".cursor/skills/visual-explainer/kit/render.mjs"
);
const RENDER_TIMEOUT_MS = 180_000;
const SRC_DIR = path.join(ROOT, "content/pages-src");
const OUT_DIR = path.join(ROOT, "content/pages");
const args = process.argv.slice(2);
const noCheck = args.includes("--no-check");
const slugs = args.includes("--all")
  ? fs
      .readdirSync(SRC_DIR)
      .filter((file) => file.endsWith(".src.html") && !file.startsWith("."))
      .map((file) => file.replace(/\.src\.html$/, ""))
      .sort()
  : args.filter((arg) => !arg.startsWith("--"));

if (!slugs.length) {
  console.error("Usage: npm run render:page -- <slug> [...] | --all [--no-check]");
  process.exit(2);
}
if (!fs.existsSync(RENDERER)) {
  console.error(`Renderer not found at ${RENDERER}`);
  process.exit(1);
}

let failed = 0;
for (const slug of slugs) {
  const source = path.join(SRC_DIR, `${slug}.src.html`);
  if (!fs.existsSync(source)) {
    console.error(`✗ ${slug}: ${path.relative(ROOT, source)} does not exist`);
    failed += 1;
    continue;
  }
  const html = fs.readFileSync(source, "utf8");
  const staged = withStageLayout(html);
  const input =
    staged === html ? source : path.join(SRC_DIR, `.${slug}.stage.src.html`);
  if (input !== source) fs.writeFileSync(input, staged);
  const result = spawnSync(
    process.execPath,
    [
      RENDERER,
      input,
      "-o",
      path.join(OUT_DIR, `${slug}.html`),
      "--root",
      REPO,
      ...(noCheck ? ["--no-check"] : [])
    ],
    { encoding: "utf8", timeout: RENDER_TIMEOUT_MS, killSignal: "SIGKILL" }
  );
  if (input !== source) fs.rmSync(input, { force: true });
  if (result.error?.code === "ETIMEDOUT") {
    console.error(
      `✗ ${slug}: render timed out after ${RENDER_TIMEOUT_MS / 1000}s (the browser check can hang when several renders run at once); run it again`
    );
    failed += 1;
    continue;
  }
  const sheetDir = path.join(ROOT, ".check/render", slug);
  fs.mkdirSync(sheetDir, { recursive: true });
  for (const file of fs.readdirSync(OUT_DIR)) {
    if (file.startsWith(`${slug}.sheet`) && file.endsWith(".png"))
      fs.renameSync(path.join(OUT_DIR, file), path.join(sheetDir, file));
  }
  const output = `${result.stdout}${result.stderr}`.replaceAll(
    path.join(OUT_DIR, `${slug}.sheet`),
    path.join(sheetDir, `${slug}.sheet`)
  );
  process.stdout.write(output);
  if (result.status !== 0 || /^\s*✗/m.test(output)) failed += 1;
}

if (failed) {
  console.error(`\n${failed} page(s) need fixes.`);
  process.exit(1);
}
