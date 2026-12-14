import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkUnderstanding,
  mainStory,
  readingGrade
} from "../scripts/ibx/understanding.mjs";
import { withStageLayout } from "../scripts/ibx/stage-layout.mjs";

const remember = ["Only an exact match stops Next", "Likely matches only inform", "Nothing is saved"];
const page = (extra = {}) => ({
  file: "feature.html",
  metadataFile: "feature.json",
  draft: true,
  reader: "product-owner",
  layout: "stage",
  businessReviewer: "Credentialing lead",
  remember,
  sources: [{ label: "A", path: "a.md" }, { label: "B", path: "b.md" }],
  ...extra
});
const html = ({ summary = 2, story = "Specialists see likely matches before they save.", list = remember } = {}) => `<!doctype html>
<html lang="en" data-layout="stage"><head><style>.x{}</style></head><body><main>
<header class="hero"><h1>Title</h1></header>
<details class="sources-summary"><summary>${summary} sources</summary><ul>${"<li>s</li>".repeat(summary)}</ul></details>
<section data-step="one"><p>${story}</p></section>
<ol class="remember">${list.map((i) => `<li>${i}.</li>`).join("")}</ol>
<details class="appendix"><summary>Technical appendix</summary><p>The Apex class writes JSON.</p></details>
<section class="sources"><p>OmniScript source file.</p></section>
</main></body></html>`;

test("a complete business page passes the understanding checks", () => {
  assert.deepEqual(checkUnderstanding(page(), html()), { errors: [], warnings: [] });
});

test("pages without a reader keep the old rules", () => {
  const result = checkUnderstanding(
    { file: "old.html", draft: true, sources: [] },
    "<html><body><p>The Apex trigger runs DML.</p></body></html>"
  );
  assert.deepEqual(result, { errors: [], warnings: [] });
});

test("the sources summary count must equal the metadata sources", () => {
  const { errors } = checkUnderstanding(page(), html({ summary: 1 }));
  assert.ok(errors.some((e) => /lists 1 source\(s\), but the metadata has 2/.test(e)));
});

test("layout metadata must match the page", () => {
  const { errors } = checkUnderstanding(page({ layout: "document" }), html());
  assert.ok(errors.some((e) => /layout "document" but the page uses "stage"/.test(e)));
});

test("jargon in the main story warns, but not in the appendix or sources", () => {
  const clean = checkUnderstanding(page(), html());
  assert.equal(clean.warnings.length, 0);
  const { warnings } = checkUnderstanding(page(), html({ story: "An Apex trigger runs a SOQL query." }));
  assert.ok(warnings.some((w) => /Apex, SOQL, trigger/.test(w)));
});

test("a developer page may use system terms and needs no business reviewer", () => {
  const result = checkUnderstanding(
    page({ reader: "developer", businessReviewer: undefined }),
    html({ story: "An Apex trigger runs a SOQL query." })
  );
  assert.deepEqual(result, { errors: [], warnings: [] });
});

test("explain-back items must appear in What to remember", () => {
  const { warnings } = checkUnderstanding(page(), html({ list: remember.slice(0, 2) }));
  assert.ok(warnings.some((w) => /"Nothing is saved" is not in/.test(w)));
});

test("a page leaving draft needs a completed business review", () => {
  const draftless = page({ draft: false, businessReviewer: undefined });
  assert.ok(checkUnderstanding(draftless, html()).errors.some((e) => /name a businessReviewer/.test(e)));
  const unreviewed = page({ draft: false });
  assert.ok(checkUnderstanding(unreviewed, html()).errors.some((e) => /has not reviewed it/.test(e)));
  const reviewed = page({ draft: false, businessReviewed: "2026-11-13" });
  assert.deepEqual(checkUnderstanding(reviewed, html()).errors, []);
});

test("reading grade separates plain from dense prose", () => {
  const plain = "The specialist types an address. The screen shows close matches. She picks one and moves on. ".repeat(10);
  const dense =
    "Deterministic normalization of heterogeneous institutional addressing representations necessitates comprehensive canonicalization infrastructure. ".repeat(10);
  assert.ok(readingGrade(plain) < 6);
  assert.ok(readingGrade(dense) > 14);
  assert.equal(readingGrade("Too short."), null);
});

test("the main story drops drawings, code, the appendix, and sources", () => {
  const story = mainStory(html());
  assert.match(story, /Specialists see likely matches/);
  assert.doesNotMatch(story, /Apex|OmniScript|\.x\{\}/);
});

test("only stage pages get the stage layout inlined", () => {
  const plain = "<html><head></head><body></body></html>";
  assert.equal(withStageLayout(plain), plain);
  const staged = withStageLayout('<html data-layout="stage"><head></head><body></body></html>');
  assert.match(staged, /<style data-ibx-stage>[\s\S]*\.story-stage[\s\S]*<\/style>\n<\/head>/);
  assert.match(staged, /<script data-ibx-stage>[\s\S]*IntersectionObserver[\s\S]*<\/script>\n<\/body>/);
});
