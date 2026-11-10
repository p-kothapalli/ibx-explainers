#!/usr/bin/env node
// Export the whole site as static files for hosts without a Node server,
// such as GitHub Enterprise Pages.
//
//   npm run build -- --base /pages/<owner>/<repo>/ --out docs
//
// --base is the URL path the site will live under (default "/").
// --out is the folder to write (default "dist"); it is replaced each time.
// three.js and Mermaid are bundled, so the site needs no CDN.
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEnv, normalizeBasePath } from "../server/config.js";
import { VENDOR_DIRS } from "../server/assets.js";
import { createApp, STATIC_DIRS } from "../server/index.js";
import { parseArgs } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2));
const base = normalizeBasePath(flags.base ?? process.env.BASE_PATH);
const out = path.resolve(ROOT, flags.out ?? "dist");
if (out === ROOT || !out.startsWith(`${ROOT}${path.sep}`)) {
  console.error(`--out must be a folder inside ${ROOT}`);
  process.exit(1);
}
// The folder is deleted before writing, so only replace an empty folder or an earlier build.
if (
  fs.existsSync(out) &&
  fs.readdirSync(out).length &&
  !fs.existsSync(path.join(out, ".nojekyll"))
) {
  console.error(
    `--out ${path.relative(ROOT, out)}/ is not an earlier build (no .nojekyll); refusing to delete it`
  );
  process.exit(1);
}

const env = {
  ...loadEnv({ ...process.env, NODE_ENV: "production", ASSET_SOURCE: "local" }),
  basePath: base,
  staticSite: true,
  sitePassword: "",
  watch: false
};
const { app, store, siteConfig, pageAssets } = await createApp(env);
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const write = (rel, body) => {
  const file = path.join(out, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
};

async function save(urlPath, rel, expectStatus = 200) {
  const res = await fetch(`${origin}${urlPath}`);
  if (res.status !== expectStatus)
    throw new Error(`${urlPath} returned ${res.status}`);
  write(rel, Buffer.from(await res.arrayBuffer()));
}

try {
  await save(base, "index.html");
  await save(`${base}__missing__`, "404.html", 404);
  await save(`${base}api/explainers.json`, "api/explainers.json");
  await save(`${base}api/catalog.json`, "api/catalog.json");
  for (const ex of store.list())
    await save(`${base}e/${ex.slug}/`, `e/${ex.slug}/index.html`);
  for (const page of siteConfig.pages)
    await save(`${base}pages/${page.file}`, `pages/${page.file}`);
  const pageAssetDir = path.join(env.contentDir, "pages");
  if (fs.existsSync(pageAssetDir) && pageAssets.size) {
    fs.mkdirSync(path.join(out, "pages"), { recursive: true });
    for (const file of pageAssets) {
      fs.copyFileSync(
        path.join(pageAssetDir, file),
        path.join(out, "pages", file)
      );
    }
  }

  for (const [prefix, dir] of Object.entries(STATIC_DIRS)) {
    const from = dir(env);
    if (!fs.existsSync(from)) continue;
    const filter = prefix.startsWith("fonts/")
      ? (src) => !/\.woff$/.test(src)
      : () => true;
    fs.cpSync(from, path.join(out, prefix), {
      recursive: true,
      filter: (src) => !src.endsWith(".gitkeep") && filter(src)
    });
  }

  // Copy only the vendor files the kit loads, following their relative imports.
  const entries = [
    "vendor/three/build/three.module.js",
    "vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js",
    "vendor/three/examples/jsm/environments/RoomEnvironment.js",
    "vendor/mermaid/dist/mermaid.esm.min.mjs"
  ];
  const toDisk = (urlRel) => {
    const prefix = Object.keys(VENDOR_DIRS).find((p) =>
      urlRel.startsWith(`${p}/`)
    );
    return path.join(
      ROOT,
      "node_modules",
      VENDOR_DIRS[prefix],
      urlRel.slice(prefix.length + 1)
    );
  };
  const seen = new Set();
  const queue = [...entries];
  while (queue.length) {
    const rel = queue.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    const src = fs.readFileSync(toDisk(rel), "utf8");
    write(rel, src);
    for (const m of src.matchAll(
      /(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"']+)["']/g
    )) {
      queue.push(
        path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1]))
      );
    }
  }

  write(".nojekyll", "");
  console.log(
    `Built ${store.list().length} explainer(s) and ${seen.size} vendor file(s) into ${path.relative(ROOT, out)}/ for ${base}`
  );
} finally {
  server.close();
}
