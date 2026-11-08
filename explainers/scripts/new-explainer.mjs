#!/usr/bin/env node
// Usage: npm run new -- "How order sync works" [--slug order-sync] [--scene | --diagram]
import path from 'node:path';
import { ROOT } from '../server/config.js';
import { createExplainerFile, parseArgs } from './lib.mjs';

const { positional, flags } = parseArgs(process.argv.slice(2));
const title = positional.join(' ').trim();

if (!title || flags.help) {
  console.log('Usage: npm run new -- "Explainer title" [--slug my-slug] [--scene | --diagram]');
  console.log('  --scene    start with a 3D scene (nodes, edges and stage blocks)');
  console.log('  --diagram  start with Mermaid diagrams (default)');
  process.exit(title ? 0 : 1);
}

try {
  const file = createExplainerFile({
    title,
    slug: typeof flags.slug === 'string' ? flags.slug : undefined,
    visual: flags.scene ? 'scene' : 'diagram',
  });
  console.log(`Created ${path.relative(ROOT, file)}`);
  console.log('Next: edit the steps, then run "npm run validate" and "npm run dev".');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
