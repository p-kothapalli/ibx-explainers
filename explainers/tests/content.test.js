import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  getHighlighter,
  parseExplainer,
  loadExplainers
} from "../server/content.js";
import { ROOT, loadSiteConfig } from "../server/config.js";

const highlighter = await getHighlighter();
const parse = (src, opts = {}) => parseExplainer(src, { highlighter, ...opts });

const SCENE = `---
title: Order sync
slug: order-sync
summary: How orders move.
scene:
  nodes:
    - { id: web, label: Storefront, pos: [0, 0, 0] }
    - { id: api, label: Order API, pos: [4, 0, 0] }
  edges: [[web, api]]
---

Intro with a [link](https://example.com).

## The storefront sends the order {#send}

Body text.

\`\`\`stage
focus: [web, api]
highlight: [api]
packets: [[web, api]]
\`\`\`

\`\`\`mermaid
flowchart LR
  a --> b
\`\`\`

\`\`\`js
const x = 1;
\`\`\`

## The API saves it

More text.

## The API saves it
`;

test("splits steps at ## headings and extracts visual blocks", () => {
  const { explainer, errors } = parse(SCENE);
  assert.deepEqual(errors, []);
  assert.equal(explainer.steps.length, 3);
  const [first, second, third] = explainer.steps;
  assert.equal(first.id, "send");
  assert.equal(first.title, "The storefront sends the order");
  assert.deepEqual(first.stage, {
    focus: ["web", "api"],
    highlight: ["api"],
    packets: [["web", "api"]]
  });
  assert.match(first.mermaid, /flowchart LR/);
  assert.doesNotMatch(
    first.html,
    /flowchart|focus:/,
    "visual blocks are removed from the prose"
  );
  assert.match(first.html, /class="shiki/, "other code blocks are highlighted");
  assert.equal(second.id, "the-api-saves-it");
  assert.equal(
    third.id,
    "the-api-saves-it-2",
    "duplicate generated ids get a suffix"
  );
});

test("renders intro and opens external links in a new tab", () => {
  const { explainer } = parse(SCENE);
  assert.match(
    explainer.introHtml,
    /href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer"/
  );
});

test("reports stage blocks that refer to unknown nodes", () => {
  const src = SCENE.replace("highlight: [api]", "highlight: [db]");
  const { errors } = parse(src);
  assert.equal(errors.length, 1);
  assert.match(
    errors[0],
    /step "send" stage refers to unknown scene node "db"/
  );
});

test("reports invalid frontmatter and returns no explainer", () => {
  const { explainer, errors } = parse(
    "---\ntitle: Missing fields\n---\n\n## Step\n"
  );
  assert.equal(explainer, null);
  assert.ok(errors.some((e) => /must have required property 'slug'/.test(e)));
});

test("rejects unknown stage keys and stage blocks without a scene", () => {
  const noScene = `---\ntitle: T\nslug: t\nsummary: S\n---\n\n## Step\n\n\`\`\`stage\nfocus: [a]\ncolour: red\n\`\`\`\n`;
  const { errors } = parse(noScene);
  assert.ok(
    errors.some((e) => /must NOT have additional properties \(colour\)/.test(e))
  );
});

test("substitutes variant tokens with the default variant and checks coverage", () => {
  const src = `---
title: T
slug: t
summary: S
variants:
  service: { record: Case 00123 }
  sales: { record: Opportunity 42 }
---

## Open {{v.record}}

Look at {{v.record}}.
`;
  const { explainer, errors } = parse(src, {
    siteVariants: [
      { id: "sales", label: "Sales" },
      { id: "service", label: "Service" }
    ]
  });
  assert.deepEqual(errors, []);
  assert.equal(
    explainer.defaultVariant,
    "sales",
    "site config order picks the default"
  );
  assert.equal(explainer.steps[0].title, "Open Opportunity 42");
  assert.match(
    explainer.steps[0].html,
    /<span class="v" data-v="record">Opportunity 42<\/span>/
  );

  const missing = src.replace(
    "sales: { record: Opportunity 42 }",
    "sales: { other: x }"
  );
  assert.ok(
    parse(missing).errors.some((e) =>
      /variant "sales" is missing a value for "record"/.test(e)
    )
  );
});

test("the content folder is valid", async () => {
  const dir = path.join(ROOT, "content");
  const config = loadSiteConfig(dir);
  const { list, errors } = await loadExplainers({
    dir,
    siteVariants: config.variants
  });
  assert.deepEqual(errors, []);
  assert.ok(list.length >= 1);
  assert.ok(
    list.some((ex) => ex.slug === "ibx-2027-confirmed-features-readout"),
    "the IBX-owned draft is retained"
  );
});
