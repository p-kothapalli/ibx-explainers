import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadHtmlPages } from "../server/pages.js";
import { scanConfidentiality } from "../scripts/ibx/confidentiality.mjs";
import { checkSourceFreshness } from "../scripts/ibx/source-freshness.mjs";
import { ROOT } from "../server/config.js";

test("loads a registered HTML page and matches stable step ids", () => {
  const dir = path.join(ROOT, "tests/fixtures/content");
  const { list, errors } = loadHtmlPages({ dir });
  assert.deepEqual(errors, []);
  assert.equal(list.length, 1);
  assert.equal(list[0].slug, "html-fixture");
  assert.deepEqual(list[0].steps, ["one", "two", "three", "four", "five"]);
});

test("rejects simulation metadata without a bad path in the HTML", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "explainer-page-"));
  fs.mkdirSync(path.join(dir, "page-metadata"));
  fs.mkdirSync(path.join(dir, "pages"));
  const metadata = {
    title: "Simulation",
    slug: "simulation",
    file: "simulation.html",
    summary: "Simulation fixture.",
    updated: "2026-11-08",
    draft: true,
    classification: "internal",
    mode: "simulation",
    illustrative: true,
    steps: ["one", "two", "three", "four", "try"],
    badOutcome: "bad",
    sources: []
  };
  fs.writeFileSync(
    path.join(dir, "page-metadata/simulation.json"),
    JSON.stringify(metadata)
  );
  fs.writeFileSync(
    path.join(dir, "pages/simulation.html"),
    [
      '<article data-step="one"></article>',
      '<article data-step="two"></article>',
      '<article data-step="three"></article>',
      '<article data-step="four"></article>',
      '<article data-step="try"><button data-run>Run</button><p>Illustrative.</p></article>'
    ].join("")
  );
  const { errors } = loadHtmlPages({ dir });
  assert.ok(errors.some((error) => /data-outcome="bad"/.test(error)));
});

test("confidentiality scan rejects Salesforce Ids and internal hostnames", () => {
  const findings = scanConfidentiality(
    "Confidentiality architecture Configuration12. Account 0018Z00002ABCdEQAX came from https://build.soma.salesforce.com/path.",
    { file: "fixture.html" }
  );
  assert.deepEqual(findings.map((finding) => finding.rule).sort(), [
    "internal-host",
    "salesforce-id"
  ]);
  assert.equal(
    scanConfidentiality(
      "(git.soma.salesforce.com), foo.internal.salesforce.com.",
      {
        file: "fixture.html"
      }
    ).filter((finding) => finding.rule === "internal-host").length,
    2
  );
  assert.equal(
    scanConfidentiality(
      "this.internal.state config.internal.enabled corp.name my-internal.service.net node.internal opts.corp",
      { file: "fixture.js" }
    ).length,
    0
  );
  assert.equal(
    scanConfidentiality("https://private.example.internal", {
      file: "fixture.html"
    })[0].rule,
    "internal-host"
  );
  assert.equal(
    scanConfidentiality("aAZ5f000001AbCdEAA", {
      file: "fixture.json"
    })[0].rule,
    "salesforce-id"
  );
});

test("source freshness reports old and future checked dates", () => {
  const findings = checkSourceFreshness(
    [
      { label: "Old", url: "https://example.com/old", checked: "2026-01-01" },
      {
        label: "Future",
        url: "https://example.com/future",
        checked: "2027-01-01"
      }
    ],
    { now: new Date("2026-11-08T00:00:00Z"), maximumAgeDays: 90 }
  );
  assert.equal(findings.length, 2);
  assert.match(findings[0].message, /days old/);
  assert.match(findings[1].message, /future/);
});
