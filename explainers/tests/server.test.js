import { test, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../server/index.js";
import { loadEnv, parseFrameAncestors } from "../server/config.js";

const servers = [];
after(() => servers.forEach((s) => s.close()));

async function start(overrides = {}) {
  const env = {
    ...loadEnv({ PORT: "0", CONTENT_DIR: "tests/fixtures/content" }),
    watch: false,
    ...overrides
  };
  const { app } = await createApp(env);
  const server = http.createServer(app);
  servers.push(server);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${server.address().port}`;
}

const base = await start();

test("serves the home page with a strict CSP that blocks framing by default", async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  const csp = res.headers.get("content-security-policy");
  assert.match(csp, /frame-ancestors 'self'(;|$)/);
  assert.match(
    csp,
    /script-src 'self' https:\/\/cdn\.jsdelivr\.net 'nonce-[^']+'/
  );
  assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
  const html = await res.text();
  const nonce = csp.match(/'nonce-([^']+)'/)[1];
  assert.ok(
    html.includes(`nonce="${nonce}"`),
    "inline scripts carry the per-request nonce"
  );
});

test("renders explainers on the server, including embed mode", async () => {
  const full = await (await fetch(`${base}/e/kit-fixture`)).text();
  assert.match(
    full,
    /class="step-title">You write one Markdown file per explainer/
  );
  assert.doesNotMatch(full, /data-embed/);
  const embed = await (
    await fetch(`${base}/e/kit-fixture?embed=1&step=parse`)
  ).text();
  assert.match(embed, /<html [^>]*data-embed/);
  assert.match(embed, /"initialStep":"parse"/);
  assert.doesNotMatch(embed, /class="topbar"/);
});

test("serves registered HTML drafts in development and hides them in production", async () => {
  const draft = await fetch(`${base}/pages/html-fixture.html`);
  assert.equal(draft.status, 200);
  assert.match(await draft.text(), /<title>HTML fixture<\/title>/);
  const production = await start({ production: true });
  assert.equal(
    (await fetch(`${production}/pages/html-fixture.html`)).status,
    404
  );
});

test("returns 404 pages and JSON for unknown explainers", async () => {
  assert.equal((await fetch(`${base}/e/nope`)).status, 404);
  const api = await fetch(`${base}/api/explainers/nope`);
  assert.equal(api.status, 404);
  assert.deepEqual(await api.json(), { error: "not_found" });
});

test("lists explainers through the API without file paths", async () => {
  const list = await (await fetch(`${base}/api/explainers`)).json();
  assert.ok(list.length >= 1);
  assert.ok(list[0].steps.length >= 1);
  const one = await (
    await fetch(`${base}/api/explainers/${list[0].slug}`)
  ).json();
  assert.equal(one.file, undefined);
  assert.ok(one.steps[0].html);
});

test("allows framing only from FRAME_ANCESTORS when set", async () => {
  const url = await start({
    frameAncestors: ["https://customer.atlassian.net"]
  });
  const res = await fetch(`${url}/e/kit-fixture?embed=1`);
  assert.match(
    res.headers.get("content-security-policy"),
    /frame-ancestors 'self' https:\/\/customer\.atlassian\.net/
  );
  assert.equal(res.headers.get("x-frame-options"), null);
});

test("SITE_PASSWORD asks for the password everywhere except /healthz", async () => {
  const url = await start({ sitePassword: "s3cret" });
  const basic = (pw) => ({
    headers: {
      authorization: `Basic ${Buffer.from(`anyone:${pw}`).toString("base64")}`
    }
  });
  const denied = await fetch(`${url}/e/kit-fixture`);
  assert.equal(denied.status, 401);
  assert.match(denied.headers.get("www-authenticate"), /^Basic /);
  assert.equal(
    (await fetch(`${url}/api/explainers`, basic("wrong"))).status,
    401
  );
  assert.equal(
    (await fetch(`${url}/e/kit-fixture`, basic("s3cret"))).status,
    200
  );
  assert.equal((await fetch(`${url}/healthz`)).status, 200);
});

test("BASE_PATH serves the whole site under a sub-path", async () => {
  const url = await start({ basePath: "/pages/me/explainers/" });
  const home = await (await fetch(`${url}/pages/me/explainers/`)).text();
  assert.match(
    home,
    /<meta name="ek-base" content="\/pages\/me\/explainers\/">/
  );
  assert.match(home, /href="\/pages\/me\/explainers\/kit\/tokens\.css"/);
  assert.match(home, /href="\/pages\/me\/explainers\/e\/kit-fixture\/"/);
  assert.equal(
    (await fetch(`${url}/pages/me/explainers/e/kit-fixture/`)).status,
    200
  );
  assert.equal(
    (await fetch(`${url}/pages/me/explainers/kit/site.js`)).status,
    200
  );
  assert.equal(
    (await fetch(`${url}/pages/me/explainers/api/explainers.json`)).status,
    200
  );
  const htmlPageUrl = `${url}/pages/me/explainers/pages/html-fixture.html`;
  const htmlPage = await (await fetch(htmlPageUrl)).text();
  assert.match(htmlPage, /href="\.\.\/kit\/tokens\.css"/);
  assert.equal(
    (await fetch(new URL("../kit/tokens.css", htmlPageUrl))).status,
    200
  );
  assert.equal(
    (await fetch(new URL("../kit/ibx/page.js", htmlPageUrl))).status,
    200
  );
});

test("rejects FRAME_ANCESTORS values that are not origins", () => {
  assert.deepEqual(
    parseFrameAncestors(" https://a.example  https://b.example "),
    ["https://a.example", "https://b.example"]
  );
  assert.throws(() => parseFrameAncestors("https://a.example 'unsafe-inline'"));
  assert.throws(() => parseFrameAncestors("*"));
});

test("ASSET_SOURCE=local serves three.js and Mermaid from this app", async () => {
  const url = await start({ assetSource: "local" });
  const res = await fetch(`${url}/e/kit-fixture`);
  assert.doesNotMatch(
    res.headers.get("content-security-policy"),
    /cdn\.jsdelivr\.net/
  );
  const html = await res.text();
  assert.match(html, /"three":"\/vendor\/three\/build\/three\.module\.js"/);
  assert.equal(
    (await fetch(`${url}/vendor/three/build/three.module.js`)).status,
    200
  );
  assert.equal(
    (await fetch(`${url}/vendor/mermaid/dist/mermaid.esm.min.mjs`)).status,
    200
  );
});

test("withScriptNonce stamps inline scripts only", async () => {
  const { withScriptNonce } = await import("../server/index.js");
  const html =
    '<script data-ve-kit>a()</script><script src="x.js"></script><script nonce="old">b()</script>';
  assert.equal(
    withScriptNonce(html, "abc"),
    '<script nonce="abc" data-ve-kit>a()</script><script src="x.js"></script><script nonce="old">b()</script>'
  );
});
