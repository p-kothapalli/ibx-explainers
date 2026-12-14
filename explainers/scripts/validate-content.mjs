#!/usr/bin/env node
// Checks every explainer against the schema and cross-references
// (node ids, variants, step ids). Exits 1 if anything is wrong.
import { loadSiteConfig } from "../server/config.js";
import { loadExplainers } from "../server/content.js";
import { loadHtmlPages } from "../server/pages.js";
import { CONTENT_DIR } from "./lib.mjs";
import { scanContentTree } from "./ibx/confidentiality.mjs";
import { checkSourceFreshness } from "./ibx/source-freshness.mjs";
import { checkUnderstanding } from "./ibx/understanding.mjs";
import fs from "node:fs";
import path from "node:path";

let config;
try {
  config = loadSiteConfig(CONTENT_DIR);
} catch (err) {
  console.error(`✗ content/explainer.config.json: ${err.message}`);
  process.exit(1);
}

const { list, errors: explainerErrors } = await loadExplainers({
  dir: CONTENT_DIR,
  siteVariants: config.variants,
  includeDrafts: true
});
const pages = loadHtmlPages({ dir: CONTENT_DIR, includeDrafts: true });
const errors = [...explainerErrors, ...pages.errors];
const warnings = [];
const addFreshness = (sources, { draft, file }) => {
  const target = draft ? warnings : errors;
  target.push(
    ...checkSourceFreshness(sources, { file }).map(
      (finding) => `${finding.file}: ${finding.label}: ${finding.message}`
    )
  );
};

for (const ex of list) {
  const visual = ex.scene ? "3D scene" : "diagrams";
  console.log(
    `✓ ${ex.file}  ${ex.steps.length} steps, ${visual}${ex.draft ? ", draft" : ""}`
  );
  addFreshness(ex.sources, { draft: ex.draft, file: ex.file });
}
for (const page of pages.list) {
  console.log(
    `✓ ${page.file}  ${page.steps.length} steps, HTML ${page.mode}${page.draft ? ", draft" : ""}`
  );
  if (!page.draft && page.classification === "public" && !page.sources.length) {
    errors.push(
      `${page.metadataFile}: a public non-draft page needs at least one source`
    );
  }
  addFreshness(page.sources, {
    draft: page.draft,
    file: page.metadataFile
  });
  const understanding = checkUnderstanding(
    page,
    fs.readFileSync(path.join(CONTENT_DIR, "pages", page.file), "utf8")
  );
  errors.push(...understanding.errors);
  warnings.push(...understanding.warnings);
}

errors.push(
  ...scanContentTree(CONTENT_DIR).map(
    (finding) => `content/${finding.file}:${finding.line}: ${finding.message}`
  )
);
for (const e of errors) console.error(`✗ ${e}`);
for (const warning of warnings) console.warn(`! ${warning}`);

if (!list.length && !pages.list.length && !errors.length)
  console.log("No explainers found.");
console.log(
  `\n${list.length + pages.list.length} valid, ${errors.length} problem(s), ${warnings.length} warning(s).`
);
process.exit(errors.length ? 1 : 0);
