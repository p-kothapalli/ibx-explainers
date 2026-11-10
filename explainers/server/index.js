import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import compression from "compression";
import { ROOT, loadEnv, loadSiteConfig } from "./config.js";
import { createContentStore } from "./content.js";
import { createAccess } from "./access.js";
import { assetUrls, mountVendor } from "./assets.js";
import { apiRouter } from "./routes/api.js";
import { renderHome, renderExplainer, renderNotFound } from "./render.js";
import { loadHtmlPages } from "./pages.js";
import { buildCatalog } from "./catalog.js";
import { scanContentTree } from "../scripts/ibx/confidentiality.mjs";

// URL prefix (under the base path) -> folder served there. The static build
// copies the same folders.
export const STATIC_DIRS = {
  kit: () => path.join(ROOT, "public/kit"),
  assets: (env) => path.join(env.contentDir, "assets"),
  "fonts/geist": () =>
    path.join(ROOT, "node_modules/@fontsource-variable/geist/files"),
  "fonts/geist-mono": () =>
    path.join(ROOT, "node_modules/@fontsource-variable/geist-mono/files")
};

export function withScriptNonce(html, nonce) {
  return html.replace(
    /<script(?![^>]*\bnonce=)(?![^>]*\bsrc=)/gi,
    `<script nonce="${nonce}"`
  );
}

export async function createApp(env = loadEnv()) {
  if (env.production) {
    const confidentialityFindings = scanContentTree(env.contentDir);
    if (confidentialityFindings.length) {
      const summary = confidentialityFindings
        .slice(0, 5)
        .map((finding) => `${finding.file}:${finding.line} ${finding.message}`)
        .join("; ");
      throw new Error(`confidentiality validation failed: ${summary}`);
    }
  }
  const baseConfig = loadSiteConfig(env.contentDir);
  const htmlPages = loadHtmlPages({
    dir: env.contentDir,
    includeDrafts: !env.production
  });
  const duplicatePage = baseConfig.pages.find((page) =>
    htmlPages.byFile.has(page.file)
  );
  if (duplicatePage)
    throw new Error(
      `pages: "${duplicatePage.file}" is registered in both explainer.config.json and page-metadata/`
    );
  const configPagesByFile = new Map(
    baseConfig.pages.map((page) => [page.file, page])
  );
  const pageAssets = new Set();
  for (const page of baseConfig.pages) {
    const pagePath = path.join(env.contentDir, "pages", page.file);
    if (!fs.existsSync(pagePath)) continue;
    const html = fs.readFileSync(pagePath, "utf8");
    for (const match of html.matchAll(
      /\b(?:href|src)\s*=\s*["']([A-Za-z0-9][A-Za-z0-9._-]*)["']/g
    )) {
      if (path.extname(match[1]).toLowerCase() !== ".html")
        pageAssets.add(match[1]);
    }
  }
  const siteConfig = {
    ...baseConfig,
    pages: [...baseConfig.pages, ...htmlPages.list]
  };
  const base = env.basePath ?? "/";
  const assets = assetUrls(env.assetSource, base);
  const store = await createContentStore({
    dir: env.contentDir,
    siteVariants: siteConfig.variants,
    production: env.production,
    watch: env.watch
  });
  htmlPages.errors.forEach((error) => console.warn(`[pages] ${error}`));

  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    res.locals.nonce = crypto.randomBytes(16).toString("base64");
    next();
  });

  const external = assets.origin ? [assets.origin] : [];
  const embeddable = env.frameAncestors.length > 0;
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            ...external,
            (_req, res) => `'nonce-${res.locals.nonce}'`
          ],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "blob:"],
          fontSrc: ["'self'", "data:"],
          connectSrc: ["'self'", ...external],
          workerSrc: ["'self'", "blob:"],
          frameAncestors: embeddable
            ? ["'self'", ...env.frameAncestors]
            : ["'self'"],
          upgradeInsecureRequests: env.production ? [] : null
        }
      },
      // CSP frame-ancestors governs framing; X-Frame-Options can't express an allowlist.
      frameguard: embeddable ? false : { action: "sameorigin" },
      strictTransportSecurity: env.production
    })
  );
  app.use(compression());

  app.get("/healthz", (_req, res) =>
    res.json({ ok: true, explainers: store.list().length })
  );

  app.use(createAccess({ password: env.sitePassword }));

  const staticOpts = { maxAge: env.production ? "1h" : 0 };
  const fontOpts = { maxAge: "365d", immutable: true };
  for (const [prefix, dir] of Object.entries(STATIC_DIRS)) {
    const opts = prefix.startsWith("fonts/") ? fontOpts : staticOpts;
    app.use(`${base}${prefix}`, express.static(dir(env), opts));
  }
  // HTML pages use the pinned local Mermaid/three.js modules directly.
  // Markdown explainers may still choose CDN URLs through ASSET_SOURCE.
  mountVendor(app, { ...env, basePath: base });

  app.use(`${base}api`, apiRouter({ store, siteConfig }));

  const page = (res, body, status = 200) => {
    res.status(status).set("Cache-Control", "no-cache").type("html").send(body);
  };
  const common = (res) => ({
    config: siteConfig,
    catalog: buildCatalog({
      explainers: store.list(),
      pages: siteConfig.pages
    }),
    assets,
    nonce: res.locals.nonce,
    base,
    staticSite: env.staticSite
  });

  if (base !== "/") app.get("/", (_req, res) => res.redirect(base));

  app.get(base, (_req, res) => {
    page(res, renderHome({ ...common(res), list: store.list() }));
  });

  app.get(`${base}e/:slug`, (req, res) => {
    const explainer = store.get(req.params.slug);
    if (!explainer) return page(res, renderNotFound(common(res)), 404);
    page(
      res,
      renderExplainer({
        ...common(res),
        explainer,
        next: store.next(explainer.slug),
        embed: req.query.embed === "1",
        initialStep: typeof req.query.step === "string" ? req.query.step : null
      })
    );
  });

  app.get(`${base}pages/:file`, (req, res, next) => {
    const page =
      htmlPages.byFile.get(req.params.file) ??
      configPagesByFile.get(req.params.file);
    if (!page) {
      if (!pageAssets.has(req.params.file)) return next();
      return res.sendFile(
        req.params.file,
        {
          root: path.join(env.contentDir, "pages"),
          dotfiles: "deny"
        },
        (error) => (error ? next() : undefined)
      );
    }
    const cacheControl = env.production ? "public, max-age=3600" : "no-cache";
    const pageFile = path.join(env.contentDir, "pages", page.file);
    if (page.engine === "visual-explainer") {
      // Rendered visual-explainer pages carry their kit as one inline script.
      const html = withScriptNonce(
        fs.readFileSync(pageFile, "utf8"),
        res.locals.nonce
      );
      return res.set("Cache-Control", cacheControl).type("html").send(html);
    }
    return res.set("Cache-Control", cacheControl).sendFile(pageFile);
  });

  app.use((_req, res) => page(res, renderNotFound(common(res)), 404));

  return { app, store, siteConfig, htmlPages, pageAssets };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const env = loadEnv();
  const { app, store } = await createApp(env);
  app.listen(env.port, () => {
    console.log(
      `Explainer Kit: ${store.list().length} explainer(s) on http://localhost:${env.port}${env.basePath}`
    );
    if (env.frameAncestors.length)
      console.log(`Embeddable from: ${env.frameAncestors.join(" ")}`);
    if (env.assetSource === "local")
      console.log("Serving three.js and Mermaid from node_modules");
    if (env.sitePassword)
      console.log("SITE_PASSWORD is set: visitors must sign in");
  });
}
