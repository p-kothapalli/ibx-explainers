import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import * as yaml from 'js-yaml';
import { Marked } from 'marked';
import { createHighlighter } from 'shiki';
import Ajv from 'ajv';
import { ROOT } from './config.js';
import { escapeHtml } from './html.js';
import { GLYPHS } from '../public/kit/art.js';

const SHIKI_THEMES = { light: 'github-light-default', dark: 'github-dark-default' };
const SHIKI_LANGS = [
  'javascript', 'typescript', 'jsx', 'tsx', 'json', 'yaml', 'bash', 'shell', 'html', 'css',
  'markdown', 'sql', 'python', 'java', 'apex', 'go', 'xml', 'graphql', 'diff', 'http',
];
const VISUAL_LANGS = new Set(['stage', 'mermaid']);
const VARIANT_TOKEN = /\{\{\s*v\.([A-Za-z0-9_-]+)\s*\}\}/g;
const EXPLICIT_ID = /\s*\{#([A-Za-z0-9_-]+)\}\s*$/;

const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schema/explainer.schema.json'), 'utf8'));
const ajv = new Ajv({ allErrors: true });
ajv.addSchema(schema);
const validateFrontmatter = ajv.getSchema(schema.$id);
const validateStage = ajv.getSchema(`${schema.$id}#/definitions/stage`);

let highlighterPromise;
export function getHighlighter() {
  highlighterPromise ??= createHighlighter({ themes: Object.values(SHIKI_THEMES), langs: SHIKI_LANGS });
  return highlighterPromise;
}

function createMarkdown(highlighter) {
  const loaded = new Set(highlighter.getLoadedLanguages());
  const md = new Marked({ gfm: true });
  md.use({
    renderer: {
      code({ text, lang }) {
        const language = (lang || '').trim().split(/\s+/)[0].toLowerCase();
        const html = highlighter.codeToHtml(text, {
          lang: loaded.has(language) ? language : 'text',
          themes: SHIKI_THEMES,
          defaultColor: false,
        });
        const label = language && language !== 'text' ? `<span class="code-lang">${escapeHtml(language)}</span>` : '';
        return `<div class="code-block">${label}${html}</div>`;
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href);
        const attrs = [
          `href="${escapeHtml(href)}"`,
          title ? `title="${escapeHtml(title)}"` : '',
          external ? 'target="_blank" rel="noopener noreferrer"' : '',
        ].filter(Boolean).join(' ');
        return `<a ${attrs}>${inner}</a>`;
      },
    },
  });
  return md;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '') || 'step';
}

function ajvErrors(errors, prefix) {
  return (errors || []).map((e) => `${prefix}${e.instancePath || '/'} ${e.message}${e.params?.additionalProperty ? ` (${e.params.additionalProperty})` : ''}`);
}

function edgeEnds(edge) {
  return Array.isArray(edge) ? edge : [edge.from, edge.to];
}

function defaultVariantId(variants, siteVariants) {
  if (!variants) return null;
  const keys = Object.keys(variants);
  return siteVariants.map((v) => v.id).find((id) => keys.includes(id)) ?? keys[0] ?? null;
}

function applyVariants(html, variants, defaultId, used) {
  return html.replace(VARIANT_TOKEN, (match, key) => {
    used.add(key);
    if (!defaultId) return match;
    const value = variants[defaultId]?.[key];
    return `<span class="v" data-v="${escapeHtml(key)}">${escapeHtml(value ?? match)}</span>`;
  });
}

function countWords(text) {
  return text.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
}

/**
 * Parse one explainer Markdown file. Returns { explainer, errors }; the
 * explainer is null when the frontmatter is unusable.
 */
export function parseExplainer(source, { file = 'explainer.md', highlighter, siteVariants = [] }) {
  const errors = [];
  const where = `${path.basename(file)}: `;

  let parsed;
  try {
    parsed = matter(source, { engines: { yaml: (s) => yaml.load(s, { schema: yaml.CORE_SCHEMA }) ?? {} } });
  } catch (err) {
    return { explainer: null, errors: [`${where}frontmatter is not valid YAML: ${err.message}`] };
  }
  const data = parsed.data;
  if (!validateFrontmatter(data)) {
    return { explainer: null, errors: ajvErrors(validateFrontmatter.errors, `${where}frontmatter`) };
  }

  if (data.icon && !GLYPHS[data.icon]) errors.push(`${where}icon "${data.icon}" is not one of: ${Object.keys(GLYPHS).join(', ')}`);
  const nodeIds = new Set((data.scene?.nodes ?? []).map((n) => n.id));
  const checkIds = (ids, label) => {
    for (const id of ids) {
      if (!nodeIds.has(id)) errors.push(`${where}${label} refers to unknown scene node "${id}"`);
    }
  };
  for (const edge of data.scene?.edges ?? []) checkIds(edgeEnds(edge), 'scene edge');
  if (data.scene && nodeIds.size !== data.scene.nodes.length) errors.push(`${where}scene node ids must be unique`);

  if (data.variants && siteVariants.length) {
    const known = new Set(siteVariants.map((v) => v.id));
    for (const key of Object.keys(data.variants)) {
      if (!known.has(key)) errors.push(`${where}variant "${key}" is not listed in explainer.config.json "variants"`);
    }
  }
  const variantId = defaultVariantId(data.variants, siteVariants);
  const usedVariantKeys = new Set();

  const md = createMarkdown(highlighter);
  const tokens = md.lexer(parsed.content);
  const intro = [];
  const rawSteps = [];
  for (const token of tokens) {
    if (token.type === 'heading' && token.depth === 2) {
      rawSteps.push({ heading: token.text, tokens: [] });
    } else if (rawSteps.length) {
      rawSteps.at(-1).tokens.push(token);
    } else {
      intro.push(token);
    }
  }
  if (!rawSteps.length) errors.push(`${where}needs at least one step (a "## " heading)`);

  const render = (list) => {
    const withLinks = Object.assign([...list], { links: tokens.links });
    return applyVariants(md.parser(withLinks), data.variants, variantId, usedVariantKeys);
  };

  const seenIds = new Set();
  const steps = rawSteps.map((raw, index) => {
    const explicit = raw.heading.match(EXPLICIT_ID);
    const title = raw.heading.replace(EXPLICIT_ID, '');
    let id = explicit ? explicit[1] : slugify(title);
    if (seenIds.has(id)) {
      if (explicit) errors.push(`${where}duplicate step id "${id}"`);
      let n = 2;
      while (seenIds.has(`${id}-${n}`)) n += 1;
      id = `${id}-${n}`;
    }
    seenIds.add(id);

    const label = `step "${id}"`;
    let stage = null;
    let mermaid = null;
    const body = [];
    for (const token of raw.tokens) {
      const lang = token.type === 'code' ? (token.lang || '').trim().toLowerCase() : '';
      if (!VISUAL_LANGS.has(lang)) {
        body.push(token);
      } else if (lang === 'stage') {
        if (stage) errors.push(`${where}${label} has more than one stage block`);
        try {
          stage = yaml.load(token.text, { schema: yaml.CORE_SCHEMA }) ?? {};
        } catch (err) {
          errors.push(`${where}${label} stage block is not valid YAML: ${err.message}`);
          continue;
        }
        if (!validateStage(stage)) {
          errors.push(...ajvErrors(validateStage.errors, `${where}${label} stage`));
          stage = null;
          continue;
        }
        if (!data.scene) errors.push(`${where}${label} has a stage block but the explainer has no scene`);
        checkIds([...(stage.focus ?? []), ...(stage.highlight ?? []), ...(stage.labels ?? [])], `${label} stage`);
        for (const packet of stage.packets ?? []) checkIds(edgeEnds(packet), `${label} packet`);
      } else {
        if (mermaid) errors.push(`${where}${label} has more than one mermaid block`);
        mermaid = token.text;
      }
    }

    return {
      id,
      index,
      title: title.replace(VARIANT_TOKEN, (m, key) => { usedVariantKeys.add(key); return data.variants?.[variantId]?.[key] ?? m; }),
      titleHtml: applyVariants(md.parseInline(title), data.variants, variantId, usedVariantKeys),
      html: render(body),
      stage,
      mermaid,
    };
  });

  const scanRaw = (text) => { for (const m of text.matchAll(VARIANT_TOKEN)) usedVariantKeys.add(m[1]); };
  steps.forEach((s) => s.mermaid && scanRaw(s.mermaid));
  (data.scene?.nodes ?? []).forEach((n) => { scanRaw(n.label); scanRaw(n.sublabel ?? ''); });

  if (usedVariantKeys.size && !data.variants) {
    errors.push(`${where}uses {{v.*}} tokens but has no "variants" in the frontmatter`);
  }
  for (const [variant, values] of Object.entries(data.variants ?? {})) {
    for (const key of usedVariantKeys) {
      if (!(key in values)) errors.push(`${where}variant "${variant}" is missing a value for "${key}"`);
    }
  }

  const explainer = {
    slug: data.slug,
    title: data.title,
    summary: data.summary,
    eyebrow: data.eyebrow ?? '',
    highlight: data.highlight ?? '',
    group: data.group ?? '',
    level: data.level ? String(data.level) : '',
    color: data.color ?? '',
    order: data.order ?? 1000,
    tags: data.tags ?? [],
    updated: data.updated ?? '',
    draft: data.draft ?? false,
    cover: data.cover ?? '',
    icon: data.icon ?? '',
    sources: data.sources ?? [],
    scene: data.scene ?? null,
    variants: data.variants ?? null,
    defaultVariant: variantId,
    introHtml: render(intro),
    steps,
    readingMinutes: Math.max(1, Math.round(countWords(parsed.content) / 200)),
    file: path.basename(file),
  };
  return { explainer, errors };
}

export function summarize(explainer) {
  const { slug, title, summary, eyebrow, group, level, color, order, tags, updated, readingMinutes, scene, cover, icon } = explainer;
  return {
    slug, title, summary, eyebrow, group, level, color, order, tags, updated, readingMinutes, cover, icon,
    visual: scene ? 'scene' : 'diagram',
    steps: explainer.steps.map((s) => ({ id: s.id, title: s.title })),
  };
}

export async function loadExplainers({ dir, siteVariants = [], includeDrafts = true }) {
  const highlighter = await getHighlighter();
  const explainersDir = path.join(dir, 'explainers');
  const files = fs.existsSync(explainersDir)
    ? fs.readdirSync(explainersDir).filter((f) => f.endsWith('.md')).sort()
    : [];
  const errors = [];
  const bySlug = new Map();
  for (const f of files) {
    const file = path.join(explainersDir, f);
    const result = parseExplainer(fs.readFileSync(file, 'utf8'), { file, highlighter, siteVariants });
    const ex = result.explainer;
    if (ex?.cover && !fs.existsSync(path.join(dir, 'assets', ex.cover))) {
      result.errors.push(`${f}: cover "${ex.cover}" is not in content/assets/`);
    }
    errors.push(...result.errors);
    if (!ex || result.errors.length) continue;
    if (bySlug.has(ex.slug)) {
      errors.push(`${f}: slug "${ex.slug}" is already used by ${bySlug.get(ex.slug).file}`);
      continue;
    }
    if (ex.draft && !includeDrafts) continue;
    bySlug.set(ex.slug, ex);
  }
  const list = [...bySlug.values()].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  return { list, bySlug, errors };
}

export async function createContentStore({ dir, siteVariants, production, watch = !production }) {
  let state = await loadExplainers({ dir, siteVariants, includeDrafts: !production });
  const report = () => state.errors.forEach((e) => console.warn(`[content] ${e}`));
  report();

  if (watch) {
    let timer;
    const unavailable = () => console.warn('[content] file watching is unavailable; restart to pick up changes');
    try {
      const watcher = fs.watch(dir, { recursive: true }, () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          state = await loadExplainers({ dir, siteVariants, includeDrafts: true });
          console.log(`[content] reloaded ${state.list.length} explainer(s)`);
          report();
        }, 120);
      });
      watcher.on('error', () => {
        watcher.close();
        unavailable();
      });
    } catch {
      unavailable();
    }
  }

  return {
    list: () => state.list,
    get: (slug) => state.bySlug.get(slug),
    errors: () => state.errors,
    next(slug) {
      const i = state.list.findIndex((e) => e.slug === slug);
      if (i < 0 || state.list.length < 2) return null;
      return state.list[(i + 1) % state.list.length];
    },
  };
}
