import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLYPHS } from '../public/kit/art.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULT_SITE_CONFIG = {
  brand: {
    name: 'Explainer Kit',
    tagline: 'Interactive explainers for your project',
    logo: '',
    accent: 'oklch(56.3% 0.167 252)',
    credit: '',
  },
  home: {
    eyebrow: 'Explainers',
    title: 'See how it works, one step at a time',
    subtitle: 'Short, visual walkthroughs of the system: what each part does and how they fit together.',
  },
  variants: [],
};

const CSS_COLOR = /^[#a-z0-9(),.%\s/+-]+$/i;
const PAGE_FILE = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.html$/;
const COVER_FILE = /^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9_./-]*\.(svg|png|jpe?g|webp|avif)$/;

export function normalizeBasePath(value) {
  const trimmed = (value || '').trim().replace(/^\/+|\/+$/g, '');
  if (trimmed && !/^[A-Za-z0-9._~/-]+$/.test(trimmed)) {
    throw new Error(`BASE_PATH must be a URL path such as /pages/me/explainers/, got: ${value}`);
  }
  return trimmed ? `/${trimmed}/` : '/';
}

export function loadSiteConfig(contentDir) {
  const file = path.join(contentDir, 'explainer.config.json');
  let raw = {};
  if (fs.existsSync(file)) {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  }
  const config = {
    brand: { ...DEFAULT_SITE_CONFIG.brand, ...raw.brand },
    home: { ...DEFAULT_SITE_CONFIG.home, ...raw.home },
    variants: Array.isArray(raw.variants) ? raw.variants : [],
    pages: Array.isArray(raw.pages) ? raw.pages : [],
  };
  for (const p of config.pages) {
    if (!p || typeof p.file !== 'string' || typeof p.title !== 'string' || !PAGE_FILE.test(p.file)) {
      throw new Error('Each entry in "pages" needs a "title" and a "file" such as "my-page.html" in content/pages/.');
    }
    if (p.icon && !GLYPHS[p.icon]) {
      throw new Error(`pages: icon "${p.icon}" for ${p.file} is not one of: ${Object.keys(GLYPHS).join(', ')}`);
    }
    if (!fs.existsSync(path.join(contentDir, 'pages', p.file))) {
      throw new Error(`pages: "${p.file}" is not in content/pages/`);
    }
    if (p.cover !== undefined && (typeof p.cover !== 'string' || !COVER_FILE.test(p.cover)
      || !fs.existsSync(path.join(contentDir, 'assets', p.cover)))) {
      throw new Error(`pages: cover "${p.cover}" for ${p.file} is not an image in content/assets/`);
    }
  }
  if (!CSS_COLOR.test(config.brand.accent)) {
    throw new Error(`brand.accent must be a CSS colour, got: ${config.brand.accent}`);
  }
  for (const v of config.variants) {
    if (!v || typeof v.id !== 'string' || typeof v.label !== 'string') {
      throw new Error('Each entry in "variants" needs a string "id" and "label".');
    }
  }
  return config;
}

export function parseFrameAncestors(value) {
  const list = (value || '').split(/\s+/).filter(Boolean);
  for (const origin of list) {
    if (!/^https?:\/\/[^\s'";,]+$/.test(origin)) {
      throw new Error(`FRAME_ANCESTORS entries must be http(s) origins, got: ${origin}`);
    }
  }
  return list;
}

export function loadEnv(env = process.env) {
  const production = env.NODE_ENV === 'production';
  return {
    port: Number(env.PORT) || 3000,
    production,
    watch: !production,
    contentDir: path.resolve(ROOT, env.CONTENT_DIR || 'content'),
    frameAncestors: parseFrameAncestors(env.FRAME_ANCESTORS),
    assetSource: env.ASSET_SOURCE === 'local' ? 'local' : 'cdn',
    sitePassword: env.SITE_PASSWORD ?? '',
    basePath: normalizeBasePath(env.BASE_PATH),
    staticSite: false,
  };
}
