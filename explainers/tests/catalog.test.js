import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import Ajv from "ajv";
import {
  DEFAULT_GROUP,
  PAGE_COLORS,
  catalogEntry,
  colorFor,
  groupCatalog,
  levelChipHtml,
  menuPanelHtml
} from "../public/kit/catalog.js";
import { buildCatalog } from "../server/catalog.js";
import { createApp } from "../server/index.js";
import { loadEnv } from "../server/config.js";

const servers = [];
after(() => servers.forEach((s) => s.close()));

async function start() {
  const env = {
    ...loadEnv({ PORT: "0", CONTENT_DIR: "tests/fixtures/content" }),
    watch: false
  };
  const { app } = await createApp(env);
  const server = http.createServer(app);
  servers.push(server);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

const entry = (title, overrides = {}) =>
  catalogEntry({ key: title, title, href: `e/${title}/`, ...overrides });

test("catalog groups keep the order of their first entry", () => {
  const groups = groupCatalog([
    entry("c", { group: "Later", order: 3 }),
    entry("a", { group: "First", order: 1 }),
    entry("b", { order: 2 }),
    entry("d", { group: "First", order: 4 })
  ]);
  assert.deepEqual(
    groups.map((g) => [g.label, g.items.map((i) => i.title)]),
    [
      ["First", ["a", "d"]],
      [DEFAULT_GROUP, ["b"]],
      ["Later", ["c"]]
    ]
  );
});

test("page colors are deterministic and come from the checked palette", () => {
  assert.equal(colorFor("three-explainer-tools"), colorFor("three-explainer-tools"));
  assert.ok(PAGE_COLORS.includes(colorFor("anything")));
  assert.equal(entry("x", { color: "#123456" }).color, "#123456");
});

test("unknown levels produce no chip", () => {
  assert.equal(entry("x", { level: 999 }).level, "");
  assert.equal(levelChipHtml(""), "");
  assert.match(levelChipHtml("201"), /class="level-chip"[^>]*>201</);
});

test("the menu marks only the current page and escapes titles", () => {
  const html = menuPanelHtml(
    [entry("one"), entry("<two>", { href: "pages/two.html" })],
    { base: "/kit/", currentHref: "pages/two.html" }
  );
  assert.equal(html.match(/aria-current="page"/g).length, 1);
  assert.match(html, /href="\/kit\/pages\/two\.html" aria-current="page"/);
  assert.match(html, /&#60;two&#62;/);
  assert.doesNotMatch(html, /<h\d/);
});

test("buildCatalog maps explainers and HTML pages to site-relative links", () => {
  const catalog = buildCatalog({
    explainers: [{ slug: "md", title: "Markdown", order: 2, level: "301" }],
    pages: [{ slug: "html", file: "html.html", title: "HTML", order: 1, group: "Pages" }]
  });
  assert.deepEqual(
    catalog.map((c) => [c.href, c.group, c.level]),
    [
      ["pages/html.html", "Pages", ""],
      ["e/md/", DEFAULT_GROUP, "301"]
    ]
  );
});

test("the catalog API and every server page carry the explainer menu", async () => {
  const base = await start();
  const catalog = await (await fetch(`${base}/api/catalog.json`)).json();
  assert.deepEqual(
    catalog.map((c) => c.href).sort(),
    ["e/kit-fixture/", "pages/html-fixture.html"]
  );
  for (const path of ["/", "/e/kit-fixture", "/missing"]) {
    const html = await (await fetch(`${base}${path}`)).text();
    assert.match(html, /data-explainer-menu/, path);
    assert.match(html, /href="\/pages\/html-fixture\.html"/, path);
  }
  const explainer = await (await fetch(`${base}/e/kit-fixture`)).text();
  assert.match(explainer, /href="\/e\/kit-fixture\/" aria-current="page"/);
});

for (const [name, minimal] of [
  ["explainer", { title: "T", slug: "t", summary: "S" }],
  [
    "page",
    {
      title: "T",
      slug: "t",
      file: "t.html",
      summary: "S",
      updated: "2026-11-08",
      draft: true,
      classification: "internal",
      mode: "published",
      illustrative: false,
      steps: ["a", "b", "c", "d", "e"],
      sources: []
    }
  ]
]) {
  test(`${name} schema accepts catalog fields and rejects bad values`, () => {
    const schema = JSON.parse(fs.readFileSync(`schema/${name}.schema.json`, "utf8"));
    const validate = new Ajv({ allErrors: true }).compile(schema);
    assert.ok(validate({ ...minimal, group: "G", level: 201, color: "#0b5cab" }));
    assert.equal(validate({ ...minimal, level: 401 }), false);
    assert.equal(validate({ ...minimal, color: "blue" }), false);
  });
}
