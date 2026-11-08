import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../server/config.js';

export const CONTENT_DIR = path.resolve(ROOT, process.env.CONTENT_DIR || 'content');
export const EXPLAINERS_DIR = path.join(CONTENT_DIR, 'explainers');

export function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '');
}

export function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) { positional.push(arg); continue; }
    const [key, inline] = arg.slice(2).split('=', 2);
    if (inline !== undefined) flags[key] = inline;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) flags[key] = argv[++i];
    else flags[key] = true;
  }
  return { positional, flags };
}

const today = () => new Date().toISOString().slice(0, 10);
const yamlString = (s) => JSON.stringify(s);

function sceneTemplate({ title, slug, order }) {
  return `---
title: ${yamlString(title)}
slug: ${slug}
summary: One sentence that says what the reader will understand by the end.
order: ${order}
updated: ${today()}
scene:
  nodes:
    - { id: client, label: Client, pos: [-5, 0, 0], group: 1 }
    - { id: service, label: Service, sublabel: what it does, pos: [0, 0, 0], group: 2 }
    - { id: store, label: Data store, pos: [5, 0, 0], shape: cylinder, group: 3 }
  edges:
    - [client, service]
    - [service, store]
sources: []
---

One or two sentences of context: who this is for and what it covers.

## The client sends a request to the service {#request}

Say what happens in plain words. Define each new term the first time it appears.

\`\`\`stage
focus: [client, service]
highlight: [service]
packets: [[client, service]]
\`\`\`

## The service saves the result {#save}

Keep each step to one idea.

\`\`\`stage
focus: [service, store]
highlight: [store]
packets: [[service, store]]
\`\`\`
`;
}

function diagramTemplate({ title, slug, order }) {
  return `---
title: ${yamlString(title)}
slug: ${slug}
summary: One sentence that says what the reader will understand by the end.
order: ${order}
updated: ${today()}
sources: []
---

One or two sentences of context: who this is for and what it covers.

## The first thing that happens {#first}

Say what happens in plain words. Define each new term the first time it appears.

\`\`\`mermaid
flowchart LR
  a["Start"] --> b["Next"]
\`\`\`

## The second thing that happens {#second}

Keep each step to one idea.

\`\`\`mermaid
sequenceDiagram
  participant A as Client
  participant B as Service
  A->>B: request
  B-->>A: response
\`\`\`
`;
}

export function nextOrder() {
  if (!fs.existsSync(EXPLAINERS_DIR)) return 1;
  const orders = fs.readdirSync(EXPLAINERS_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => fs.readFileSync(path.join(EXPLAINERS_DIR, f), 'utf8').match(/^order:\s*(\d+)/m)?.[1])
    .filter(Boolean)
    .map(Number);
  return orders.length ? Math.max(...orders) + 1 : 1;
}

export function createExplainerFile({ title, slug = slugify(title), visual = 'diagram', order = nextOrder() }) {
  if (!title) throw new Error('A title is required.');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`"${slug}" is not a valid slug (lowercase letters, numbers and hyphens).`);
  fs.mkdirSync(EXPLAINERS_DIR, { recursive: true });
  const file = path.join(EXPLAINERS_DIR, `${slug}.md`);
  if (fs.existsSync(file)) throw new Error(`${path.relative(ROOT, file)} already exists.`);
  const body = visual === 'scene' ? sceneTemplate({ title, slug, order }) : diagramTemplate({ title, slug, order });
  fs.writeFileSync(file, body);
  return file;
}
