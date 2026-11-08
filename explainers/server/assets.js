import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { ROOT } from './config.js';

const CDN_ORIGIN = 'https://cdn.jsdelivr.net';

function installedVersion(pkg) {
  const file = path.join(ROOT, 'node_modules', pkg, 'package.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')).version;
}

// three.js and Mermaid come from the CDN by default, at exactly the versions
// pinned in package.json. ASSET_SOURCE=local serves the same files from
// node_modules for networks that block CDNs (and for offline browser checks).
export function assetUrls(source, base = '/') {
  if (source === 'local') {
    return {
      origin: null,
      three: `${base}vendor/three/build/three.module.js`,
      threeAddons: `${base}vendor/three/examples/jsm/`,
      mermaid: `${base}vendor/mermaid/dist/mermaid.esm.min.mjs`,
    };
  }
  const three = installedVersion('three');
  const mermaid = installedVersion('mermaid');
  return {
    origin: CDN_ORIGIN,
    three: `${CDN_ORIGIN}/npm/three@${three}/build/three.module.js`,
    threeAddons: `${CDN_ORIGIN}/npm/three@${three}/examples/jsm/`,
    mermaid: `${CDN_ORIGIN}/npm/mermaid@${mermaid}/dist/mermaid.esm.min.mjs`,
  };
}

// URL prefix -> folder in node_modules. The static build copies only the
// files the kit loads from these folders.
export const VENDOR_DIRS = {
  'vendor/three/build': 'three/build',
  'vendor/three/examples/jsm': 'three/examples/jsm',
  'vendor/mermaid/dist': 'mermaid/dist',
};

export function mountVendor(app, { production, basePath = '/' }) {
  const opts = { maxAge: production ? '7d' : 0 };
  for (const [prefix, dir] of Object.entries(VENDOR_DIRS)) {
    app.use(`${basePath}${prefix}`, express.static(path.join(ROOT, 'node_modules', dir), opts));
  }
}
