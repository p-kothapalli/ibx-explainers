import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import { ROOT } from "./config.js";
import { GLYPHS } from "../public/kit/art.js";

const schema = JSON.parse(
  fs.readFileSync(path.join(ROOT, "schema/page.schema.json"), "utf8")
);
const validateMetadata = new Ajv({ allErrors: true }).compile(schema);
const STEP = /\bdata-step\s*=\s*["']([A-Za-z0-9_-]+)["']/g;
const RUN_BUTTON = /\bdata-run(?:\s|=|>)/;
const BAD_OUTCOME = /\bdata-outcome\s*=\s*["']bad["']/;
const OUTCOME = /\bdata-outcome\s*=\s*["']([^"']+)["']/g;

function schemaErrors(file) {
  return (validateMetadata.errors ?? []).map((error) => {
    const extra = error.params?.additionalProperty
      ? ` (${error.params.additionalProperty})`
      : "";
    return `${file}: metadata${error.instancePath || "/"} ${error.message}${extra}`;
  });
}

function readMetadata(file) {
  try {
    return { value: JSON.parse(fs.readFileSync(file, "utf8")), errors: [] };
  } catch (error) {
    return {
      value: null,
      errors: [`${path.basename(file)}: invalid JSON: ${error.message}`]
    };
  }
}

export function loadHtmlPages({ dir, includeDrafts = true }) {
  const metadataDir = path.join(dir, "page-metadata");
  const pagesDir = path.join(dir, "pages");
  const files = fs.existsSync(metadataDir)
    ? fs
        .readdirSync(metadataDir)
        .filter((file) => file.endsWith(".json"))
        .sort()
    : [];
  const errors = [];
  const byFile = new Map();
  const bySlug = new Map();

  for (const metadataFile of files) {
    const fullMetadataPath = path.join(metadataDir, metadataFile);
    const parsed = readMetadata(fullMetadataPath);
    errors.push(...parsed.errors);
    if (!parsed.value) continue;
    if (!validateMetadata(parsed.value)) {
      errors.push(...schemaErrors(metadataFile));
      continue;
    }

    const page = {
      order: 1000,
      eyebrow: "",
      icon: "",
      cover: "",
      variants: null,
      ...parsed.value,
      metadataFile
    };
    if (page.icon && !GLYPHS[page.icon]) {
      errors.push(
        `${metadataFile}: icon "${page.icon}" is not one of: ${Object.keys(GLYPHS).join(", ")}`
      );
    }
    if (!page.draft && page.classification !== "public") {
      errors.push(
        `${metadataFile}: a non-draft page must have classification "public"`
      );
    }

    const pagePath = path.join(pagesDir, page.file);
    if (!fs.existsSync(pagePath)) {
      errors.push(
        `${metadataFile}: page "${page.file}" is not in content/pages/`
      );
      continue;
    }
    const html = fs.readFileSync(pagePath, "utf8");
    const actualSteps = [...html.matchAll(STEP)].map((match) => match[1]);
    if (new Set(actualSteps).size !== actualSteps.length) {
      errors.push(`${page.file}: data-step values must be unique`);
    }
    if (JSON.stringify(actualSteps) !== JSON.stringify(page.steps)) {
      errors.push(
        `${page.file}: data-step order must match ${metadataFile} steps`
      );
    }
    if (
      page.mode === "simulation" &&
      (!RUN_BUTTON.test(html) || !BAD_OUTCOME.test(html))
    ) {
      errors.push(
        `${page.file}: a simulation needs a data-run control and a data-outcome="bad" declaration`
      );
    }
    if (
      page.mode === "simulation" &&
      ![...html.matchAll(OUTCOME)].some((match) => match[1] === page.badOutcome)
    ) {
      errors.push(
        `${page.file}: badOutcome "${page.badOutcome}" is not declared in the HTML`
      );
    }
    if (page.illustrative && !/\billustrative\b/i.test(html)) {
      errors.push(
        `${page.file}: illustrative pages must label their illustrative content in the page`
      );
    }
    if (byFile.has(page.file))
      errors.push(`${metadataFile}: file "${page.file}" is already registered`);
    if (bySlug.has(page.slug))
      errors.push(`${metadataFile}: slug "${page.slug}" is already registered`);
    if (
      errors.some(
        (error) =>
          error.startsWith(`${metadataFile}:`) ||
          error.startsWith(`${page.file}:`)
      )
    )
      continue;
    if (page.draft && !includeDrafts) continue;

    const publicPage = {
      ...page,
      place: "explainer",
      href: `pages/${page.file}`,
      visual: page.mode === "simulation" ? "simulation" : "page"
    };
    byFile.set(page.file, publicPage);
    bySlug.set(page.slug, publicPage);
  }

  const list = [...bySlug.values()].sort(
    (a, b) => a.order - b.order || a.title.localeCompare(b.title)
  );
  return { list, byFile, bySlug, errors };
}
