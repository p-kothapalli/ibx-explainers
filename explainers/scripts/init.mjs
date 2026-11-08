#!/usr/bin/env node
// Set up the kit for a new project: brand name, tagline, accent colour,
// optional removal of the sample explainers, and a starter .env.
//
//   npm run init
//   npm run init -- --name "Order Platform" --accent "#0f766e" --yes
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { ROOT } from '../server/config.js';
import { CONTENT_DIR, EXPLAINERS_DIR, createExplainerFile, parseArgs } from './lib.mjs';

const SAMPLES = ['how-this-kit-works.md', 'embedding-in-confluence.md', 'writing-with-your-agent.md'];
const CSS_COLOR = /^[#a-z0-9(),.%\s/+-]+$/i;

const { flags } = parseArgs(process.argv.slice(2));
const configFile = path.join(CONTENT_DIR, 'explainer.config.json');
const current = fs.existsSync(configFile) ? JSON.parse(fs.readFileSync(configFile, 'utf8')) : {};
const interactive = !flags.yes && stdin.isTTY;
const rl = interactive ? readline.createInterface({ input: stdin, output: stdout }) : null;

async function ask(question, fallback) {
  if (!rl) return fallback;
  const answer = (await rl.question(`${question}${fallback ? ` (${fallback})` : ''}: `)).trim();
  return answer || fallback;
}

async function confirm(question, fallback) {
  if (!rl) return fallback;
  const answer = (await rl.question(`${question} ${fallback ? '[Y/n]' : '[y/N]'}: `)).trim().toLowerCase();
  return answer ? answer.startsWith('y') : fallback;
}

const name = flags.name ?? await ask('Project or site name', current.brand?.name ?? 'Explainer Kit');
const tagline = flags.tagline ?? await ask('One-line tagline', current.brand?.tagline ?? 'Interactive explainers for our project.');
let accent = flags.accent ?? await ask('Accent colour (any CSS colour, e.g. #0f766e or oklch(58% 0.19 270))', current.brand?.accent ?? 'oklch(58% 0.19 270)');
if (!CSS_COLOR.test(accent)) {
  console.warn(`"${accent}" doesn't look like a CSS colour; keeping the default.`);
  accent = 'oklch(58% 0.19 270)';
}
const credit = flags.credit ?? await ask('Footer credit (optional)', current.brand?.credit ?? '');
const removeSamples = flags['keep-samples'] ? false : (flags.yes ? true : await confirm('Remove the sample explainers?', true));
rl?.close();

const config = {
  ...current,
  brand: { ...current.brand, name, tagline, accent, credit },
  home: {
    eyebrow: name,
    title: current.home?.title ?? 'See how it works, one step at a time',
    subtitle: current.home?.subtitle ?? 'Short, visual walkthroughs of the system: what each part does and how the parts connect.',
  },
};
if (removeSamples) config.variants = [];
fs.mkdirSync(CONTENT_DIR, { recursive: true });
fs.writeFileSync(configFile, `${JSON.stringify(config, null, 2)}\n`);
console.log(`✓ Wrote ${path.relative(ROOT, configFile)}`);

if (removeSamples) {
  for (const f of SAMPLES) {
    const file = path.join(EXPLAINERS_DIR, f);
    if (fs.existsSync(file)) fs.rmSync(file);
  }
  console.log('✓ Removed the sample explainers');
  const remaining = fs.existsSync(EXPLAINERS_DIR) ? fs.readdirSync(EXPLAINERS_DIR).filter((f) => f.endsWith('.md')) : [];
  if (!remaining.length) {
    const file = createExplainerFile({ title: `How ${name} works`, visual: 'scene', order: 1 });
    console.log(`✓ Created a starter explainer: ${path.relative(ROOT, file)}`);
  }
}

const envFile = path.join(ROOT, '.env');
if (!fs.existsSync(envFile)) {
  fs.copyFileSync(path.join(ROOT, '.env.example'), envFile);
  console.log('✓ Created .env from .env.example');
}

console.log('\nNext steps:');
console.log('  npm run dev       start the site on http://localhost:3000');
console.log('  npm run new -- "Title" --scene   add an explainer');
console.log('  npm run validate  check every explainer');
console.log('  npm run check     test every page in a real browser');
