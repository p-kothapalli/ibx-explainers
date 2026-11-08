#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../server/config.js";
import { parseArgs } from "../lib.mjs";

const { flags } = parseArgs(process.argv.slice(2));
if (typeof flags.path !== "string" || typeof flags.title !== "string") {
  console.error(
    'Usage: npm run index:artifact -- --path <html> --title "Title" [--mode quick]'
  );
  process.exit(2);
}

const workspace = path.resolve(ROOT, "..");
const manifestPath = path.join(
  workspace,
  ".agents/artifacts/explainers/manifest.json"
);
const artifactPath = path.resolve(workspace, flags.path);
if (!fs.existsSync(artifactPath) || path.extname(artifactPath) !== ".html") {
  console.error(`Artifact is not an HTML file: ${flags.path}`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  : { version: 1, entries: [] };
const relativePath = path.relative(workspace, artifactPath);
const entry = {
  title: flags.title,
  path: relativePath,
  mode: flags.mode || "quick",
  classification: flags.classification || "internal",
  created: new Date().toISOString()
};
manifest.entries = manifest.entries.filter(
  (item) => item.path !== relativePath
);
manifest.entries.push(entry);
manifest.entries.sort((a, b) => b.created.localeCompare(a.created));
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `Indexed ${relativePath} in ${path.relative(workspace, manifestPath)}`
);
