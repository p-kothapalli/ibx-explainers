# Prompt: Audit three explainer tools and build one unified explainer

**Date:** 2026-11-08
**Run in:** this repo (`/Users/pkothapalli/Documents/IBXQA/IBXQA`), in Cursor agent mode.
**Stops for approval:** after Phase 2 (audit and gap analysis), after Phase 3 (design), and before any commit, push, or deploy.

---

## Goal

We have three explainer tools. They overlap, but each does things the others can't. Do these four things:

1. **Audit** all three against one capability matrix. Ground every finding in files you read and commands you ran.
2. **Find the gaps.** For each capability, say which tools have it, which are missing it, and whether it can be extended into the unified tool, ported into it, or should be left out.
3. **Design and build one unified explainer** for this project. It is a Cursor skill plus a kit, and it combines the best parts of all three.
4. **Dogfood it.** Use the unified tool to build one explainer that explains the three sources, the unified tool, and what was missing.

Do not guess. If you cannot confirm a capability by reading code or running it, mark it **unverified** and say what would confirm it.

---

## The three sources

| # | Source | What it is | Local copy |
|---|---|---|---|
| A | [nicobailon/visual-explainer](https://github.com/nicobailon/visual-explainer) | Agent skill, v0.15.0, commit `9d5f880`, MIT. Renders one self-contained HTML page, slide deck, or MP4. | `.cursor/skills/visual-explainer/` (installed) |
| B | [lvenkatarajulu/explainers](https://git.soma.salesforce.com/lvenkatarajulu/explainers/tree/main), branch `main`, commit `a472fd5`, MIT | "Explainer Kit": an Express site that turns Markdown files into scroll-driven explainers with a 3D stage or Mermaid. Ships a `project-explainer` skill. | Kit: `explainers/`. Skill: `.cursor/skills/project-explainer/` (installed, with an "IBX Overrides & Additions" section) |
| C | [Headless Toolkit, "How these explainers are built"](https://h360-explainers-69ebf296b71a.herokuapp.com/how-its-built) | A live site plus a downloadable skill, `building-interactive-explainers.zip` (41 KB, 18 files). Each explainer is a hand-written HTML page on a small kit, with a three.js stage and a "Try it" simulation. | `.agents/tmp/h360-skill/x/building-interactive-explainers/` (downloaded, not installed) |

Before you start, refresh each source and record the commit or download date:

- **A:** `git ls-remote https://github.com/nicobailon/visual-explainer.git HEAD`
- **B:** `git ls-remote https://git.soma.salesforce.com/lvenkatarajulu/explainers.git main`
  - The default branch is `master`, and it is empty. Always use `main`.
- **C:** re-download `https://h360-explainers-69ebf296b71a.herokuapp.com/downloads/building-interactive-explainers.zip` and diff it against the local copy.

If a source has moved on, audit the new version and say so.

### Starting facts (verify each one, don't trust it)

These come from a first read. Confirm or correct each one in Phase 1.

**A — visual-explainer**
- **Output:** `<name>.src.html` rendered by `kit/render.mjs` into one self-contained `<name>.html` in `~/.agent/diagrams/`. There is no site, no hosting, and no index of past pages.
- **Look:** four registers (Instrument, Blueprint, Paper, Editorial). 11 palettes and a runtime theme and font picker are in `references/themes.md`.
- **Figures:**
  - hand-drawn inline SVG by default;
  - custom tags: `<ve-flow>`, `<ve-bars>`, `<ve-waffle>`, `<ve-stack>`, `<ve-ask>`, `<ve-plan>`, `<ve-files>`, `<ve-calls>`, and others;
  - Mermaid only on request, through the vendored Pele;
  - steppers, scene players, and three.js through `references/motion.md`;
  - state machines walked from code through `references/machines.md`.
- **Commands (10):** `compare`, `diff-review`, `fact-check`, `generate-slides`, `generate-video`, `generate-visual-plan`, `generate-web-diagram`, `plan-review`, `project-recap`, `state-machine`.
- **Reader interaction:** readers select text or click a figure to comment, then paste one reply back to the agent. `<ve-ask>` adds choices.
- **Exports:**
  - PPTX through `pptx/export.mjs` (best effort);
  - MP4 through `video/render.mjs`, which needs ffmpeg, Chrome, and `playwright-core`;
  - a local stdio MCP server in `mcp/server.mjs`.
- **Self-check:** when Chrome and `playwright-core` are present, the renderer writes a `<name>.sheet.png` contact sheet and lists `✗` problems.

**B — Explainer Kit (lvenkatarajulu)**
- **Content:** one Markdown file per explainer in `content/explainers/`.
  - Each `## ` heading is a step, and `{#id}` gives it a stable id.
  - `stage` blocks drive a three.js scene; `mermaid` blocks draw 2D diagrams.
  - Frontmatter is checked by `schema/explainer.schema.json` (`cover, draft, eyebrow, icon, order, scene, slug, sources, summary, tags, title, updated, variants`).
- **Commands:**
  - `npm run new` scaffolds a file;
  - `validate` runs the schema and reference checks;
  - `check` runs Playwright plus axe-core at three widths × light and dark themes, and fails on overflow, overlapping labels, 3D fallback, and broken embeds;
  - `test` runs the unit tests;
  - `build` exports a static site for GitHub Enterprise Pages.
- **Hosting:**
  - Heroku through `Procfile` and `app.json`;
  - a Confluence embed through `?embed=1` and `FRAME_ANCESTORS`;
  - an optional `SITE_PASSWORD`;
  - `ASSET_SOURCE=local|cdn`;
  - `BASE_PATH`.
- **Standalone pages:** HTML pages in `content/pages/` are served as-is and listed on the home page.
- **Node version:** `package.json` says `"node": "24.x"`, but the README says "22.9 or later". This mismatch needs a decision.
- **Upstream content:** the copy still contains the upstream author's content: `how-custom-reconciliation-works.md` and 25 HTML pages in `content/pages/`, mostly Data Cloud topics. The site has no login, so anything deployed is public.
- **Local content:** `content/explainers/ibx-2027-confirmed-features-readout.md` was written in this repo after the install (`draft: true`, `sources: []`). It is our work. Keep it, and treat it as a second dogfood test case.

**C — Headless Toolkit skill (`building-interactive-explainers`)**
- **Content:** one static HTML page per explainer, copied from `starter/public/example.html` and registered in `public/kit/site.js` (`SITE`, `GROUPS`).
- **Kit modules:**
  - `site.js` builds the menu, the cards, and "Up next";
  - `story.js` runs the steps, the Run button, and the trace;
  - `scene.js` holds the three.js `createScene` API (`setSteps`, `focus`, `hl`, `labels`, `packet`, `flash`, `pick`);
  - `usecase.js` holds the Service, Sales, and Marketing story picker;
  - `art.js` draws the card art.
- **Page anatomy:**
  - a hero;
  - a collapsible "Reference material" panel;
  - an overview step, then 5–8 steps, then a **Try it** step with pickers and a trace, where at least one path must end badly;
  - "What it means for you" and "Three things people get wrong" card sections;
  - a footer that says what is illustrative.
- **Check:** `scripts/check-page.mjs` tests one viewport (1480×900) with SwiftShader WebGL. It runs Try it with each option, fails on page errors and 3D fallback, and saves screenshots. There is no accessibility check, no theme matrix, and no schema validation.
- **Research:** the order is Trailhead MCP (`content_search`, then `fetch_content`), then official docs, then vendor announcements (attributed), then papers. It includes a whole-site audit procedure.
- **Server:** a 22-line Express 4 server. Node 20 or later.
- **License:** the zip has no LICENSE file. Confirm the license before copying any code from C.

**Lineage hypothesis (verify):** B's `public/kit/` and C's `starter/public/kit/` share module names (`site.js`, `story.js`, `art.js`). B may be a Markdown-driven successor of C's HTML-per-page kit. Diff them to prove or rule this out, because the answer decides whether C is a parent or a separate design.

---

## Phase 1 — Audit (read and run, don't skim)

For each source:

1. **Read every instruction file:** `SKILL.md`, every `references/*.md`, every `commands/*.md`, and every README.
2. **Map the code.** These are JavaScript and Node sources, so the `code-review-graph` MCP can parse them (see `.cursorrules`). Use `semantic_search_nodes` and `query_graph` first, then fall back to Read and Grep. Do not use `sf_deps.py` here; it is for Salesforce metadata.
3. **Run it for real.** Keep all output under `.agents/tmp/explainer-audit/`.
   - **A:** render one page with a figure, a stepper, and a `<ve-flow>`:
     `node .cursor/skills/visual-explainer/kit/render.mjs <file>.src.html`.
     Record whether the contact sheet and `✗` checks ran.
   - **B:** in `explainers/`, run `npm install`, `npm test`, `npm run validate`, `npm run check -- --quick`, and `npm run build -- --base /x/ --out ../.agents/tmp/explainer-audit/b-static`.
   - **C:** from the repo root, run `bash .agents/tmp/h360-skill/x/building-interactive-explainers/scripts/new-site.sh .agents/tmp/explainer-audit/c-site`, start it, and run `check-page.mjs` against `/example`.
   - If a browser cannot start in the sandbox, say so plainly and ask the user to run that command. Never report a check as passed when it did not run.
4. **Record evidence for every cell** of the matrix: a file path (with a line when it matters), a command and its result, or "unverified because …".

### Capability matrix

Score each source on each row:

- ✅ built in
- 🟡 partial, or only by hand
- ❌ absent
- ❓ unverified

| Area | Capabilities to check |
|---|---|
| **Output** | Single HTML page · multi-page site with index and navigation · slide deck · PPTX · MP4 or narrated video · static export · Markdown companion |
| **Authoring model** | Markdown with schema · hand-written HTML · source-plus-render step · scaffolding command · stable step ids · draft mode |
| **Visuals** | Hand-drawn SVG · three.js stage · Mermaid · charts (bars, waffle, sparkline) · state machine from code · fallback when WebGL fails · card art and covers |
| **Interactivity** | Scroll-driven steps · stepper or replay · Try-it simulation with trace · audience picker (variants or use cases) · reader comments sent back to the agent · hover-linked terms · keyboard navigation |
| **Look and feel** | Registers or style system · light and dark themes · runtime theme picker · brand settings (name, logo, accent) · responsive layout |
| **Research and accuracy** | Source-order rules · `sources` with checked dates · reference panel on the page · labels for illustrative data · whole-site fact re-audit · fact-check against code |
| **Writing rules** | Style guide · step and word budgets · banned words and fonts · heading rules |
| **Quality checks** | Schema validation · real-browser check · viewport matrix · theme matrix · accessibility (axe, WCAG) · overflow and overlapping labels · screenshots or contact sheet · runs every Try-it option · unit tests for the kit |
| **Publishing** | Heroku · static host (GitHub Enterprise Pages) · Confluence embed · password or login · CDN versus local assets · sub-path hosting · health check |
| **Agent integration** | Cursor skill discovery · Claude Code and Codex support · MCP server · slash-command templates · approval gates (outline, ship) |
| **Code-review uses** | Diff review · plan review · project recap · option comparison · visual implementation plan |
| **Operations** | Node version · dependency count and size · license · security (output jail, public-content risk, Content Security Policy, `helmet`) · how updates from upstream are pulled |

Add rows when you find a capability the matrix misses.

### Phase 1 output

Write `requirements/Explainers/01_Audit.md` with these sections:

1. One paragraph per source: what it is, who it is for, and its strongest and weakest point.
2. The full capability matrix, with an evidence column.
3. The commands you ran and their results. Include failures.
4. The lineage finding (B versus C).
5. Risks: license gaps, public-content exposure, the Node mismatch, sandbox limits, and anything else you find.

---

## Phase 2 — Gap analysis: missing versus extendable

For every matrix row where any source is weaker than the best one, classify it:

| Class | Meaning |
|---|---|
| **Extend** | The unified host already has a hook for it (a schema field, a block type, a kit module, a command). Add it there. |
| **Port** | Another source has it. Move the idea or code across, and adapt it to the host's model. Name the source files. |
| **Build new** | None of the three has it, and this project needs it. |
| **Leave out** | Not worth the cost here. Say why in one sentence. |
| **Conflict** | Two sources do it in incompatible ways, for example Markdown versus hand-written HTML, or Express 4 versus 5. Name the decision needed. |

Seed candidates. Confirm, reject, or reclassify each one:

- **Port A into B:**
  - `fact-check`, `diff-review`, `plan-review`, and `project-recap` as kit commands or skill modes;
  - `<ve-bars>`, `<ve-waffle>`, and `<ve-flow>` figures as new step block types;
  - reader comments (`<ve-ask>`) as feedback on an explainer;
  - slides, PPTX, and MP4 export from an existing explainer.
- **Port C into B:**
  - the Try-it simulation with a trace and a forced bad path, as a new block type;
  - the "Reference material" panel and the "Three things people get wrong" cards;
  - SwiftShader launch flags in `check-pages.mjs`;
  - running every Try-it option in the check;
  - the whole-site fact re-audit procedure;
  - Trailhead-first research rules.
- **Extend B:**
  - B's `variants` against C's Service, Sales, and Marketing picker. Are they the same feature? Pick one model.
- **Build new (this project's needs):**
  - grounding in this org's code: `scripts/dependency-graph/sf_deps.py` for Apex, OmniStudio, and metadata, and code-review-graph for JavaScript;
  - a guard against confidential content, such as provider data, member data, Salesforce Ids, and internal hostnames, enforced in `validate`, not only in prose;
  - a staleness check that flags `sources.checked` dates older than N days;
  - an index of one-off visual-explainer pages so they don't get lost in `~/.agent/diagrams/`.
- **Conflicts to decide:**
  - Markdown with a schema (B) versus hand-written HTML (C);
  - the single-file renderer (A) versus the Express site (B, C);
  - Express 4 versus 5;
  - Node 20, 22.9, or 24;
  - Mermaid through Pele (A) versus the `mermaid` npm package (B).

### Phase 2 output

Write `requirements/Explainers/02_Gap_Analysis.md` with:

- a table: Capability | Best source | Gap in host | Class | Effort (S/M/L) | Notes;
- a short list of the top 5 extensions by value to this project;
- the open decisions.

**🛑 Stop.** Show the user both files, the top 5, and the open decisions. Use the `AskQuestion` tool for each decision, and give a recommended default. Do not design until they answer.

---

## Phase 3 — Design the unified explainer

Propose at least these three architectures. Compare them with one figure each, plus a short trade-off table:

1. **B as host.** Keep the Markdown kit. Port C's Try-it, reference panel, and check flags into it. Expose A's renderer for one-off pages and exports.
2. **A as engine, B as publisher.** Author with A's figure tags and renderer. B's site indexes, hosts, embeds, and checks the rendered pages, for example through `content/pages/`.
3. **One router skill over three engines.** A thin `explainer` skill picks the mode: a quick visual (A), a published walkthrough (B), or an interactive simulation (C patterns inside B). The engines change as little as possible.

For each option, cover:

- the authoring flow, from the user's one-line ask to a published page;
- what changes in each upstream folder, and how upstream updates are still pulled in;
- effort, risk, and which gaps it closes.

Recommend one option. Constraints the design must respect:

- **One skill entry point.** The user asks for "an explainer" and the skill picks the mode. The trigger is the `description` in `SKILL.md`, so write it carefully and make sure it doesn't collide with `visual-explainer`, `project-explainer`, or other skills in `.cursor/skills/`.
- **Upstream stays pullable.** Don't hand-edit vendored upstream files when an extension point will do. If you must patch one, keep the patch in one place and record it in `SOURCE.txt`.
- **Follow the workspace skill convention.** Skills live in `.cursor/skills/<name>/`. Project rules go under `## IBX Overrides & Additions` (see `.cursor/skills/README.md`).
- **Approval gates.** You approve the outline before writing, and you approve every commit, push, and deploy.
- **Public by default is a risk.** Nothing confidential goes on a site without a login. `validate` must enforce the confidentiality guard.
- **Research tools:**
  - for Salesforce product facts, use the `salesforce-docs` MCP;
  - use a Trailhead MCP only if it is actually connected, and if it is not, say so and fall back to official docs;
  - for this repo's Salesforce metadata, use `sf_deps.py` first.

Write `requirements/Explainers/03_Design.md`.

**🛑 Stop.** Get the user's pick before you build.

---

## Phase 4 — Build

Build the chosen design. At a minimum:

1. **Skill:** `.cursor/skills/<chosen-name>/` containing:
   - `SKILL.md` with the mode router, the workflow checklist, and the approval gates;
   - `references/` merged from the three sources' research, writing-style, and page-anatomy guides, deduplicated, with conflicts resolved per the Phase 2 decisions;
   - `SOURCE.txt` with each upstream's URL, commit or download date, and license.
2. **Kit changes:** each ported or extended capability, with its schema fields, block types, and `validate` rules.
3. **Checks:** extend the browser check to cover the union:
   - viewports × themes (from B);
   - axe (from B);
   - SwiftShader (from C);
   - every Try-it option (from C);
   - a contact sheet (from A).
4. **Tests:** unit tests for every new block type and validation rule, in the kit's existing `node --test` style.
5. **Docs:** update `.cursor/skills/README.md`. If the new skill replaces `project-explainer` or `visual-explainer`, say how in that README.

Build in small increments. After each capability, run `validate`, `test`, and `check -- --quick`, and fix what fails before moving on.

---

## Phase 5 — Dogfood: one explainer about all three

Use the new skill end to end, including its outline approval gate. The explainer covers:

- **Topic:** "Three explainer tools, and the one we built from them."
- **Reader:** IBX developers and solution architects who need to pick the right mode for a request.
- **Steps (5–8):**
  - what each source is;
  - how each one authors a page;
  - how each one checks quality;
  - the gap matrix (a figure, not a table of sentences);
  - what was ported versus built new;
  - how to choose a mode.
- **Must use:**
  - at least one 3D stage or Mermaid step (from B);
  - one Try-it where the reader picks a request type and sees which mode the router picks, with one path ending badly, such as confidential data blocked by `validate` (from C);
  - one chart or `<ve-flow>` figure (from A).
- **Sources:** all three upstreams, plus the docs used, with checked dates.
- **Status:** `draft: true`. Do not deploy.

Run the full check (all viewports and themes). Open and look at the screenshots, then fix what they show.

---

## Definition of done

- [ ] `01_Audit.md`: every matrix cell has evidence or is marked ❓ with a reason.
- [ ] `02_Gap_Analysis.md`: every gap is classified; decisions are answered by the user.
- [ ] `03_Design.md`: the chosen option is recorded with the user's approval.
- [ ] The skill is discoverable in Cursor after a window reload, and its `description` doesn't collide with existing skills.
- [ ] `npm test`, `npm run validate`, and the full `npm run check` pass, or each failure is listed with its cause.
- [ ] The confidentiality guard rejects a test fixture that contains a Salesforce Id and an internal hostname.
- [ ] The dogfood explainer renders at every viewport and theme with no axe violations, and its Try-it runs every option.
- [ ] `SOURCE.txt` records all three upstreams and their licenses. Code from C is not copied until its license is confirmed.
- [ ] Upstream author content (`how-custom-reconciliation-works.md` and `content/pages/*`) has been removed from the kit, or the user has confirmed that it should stay. Our own `ibx-2027-confirmed-features-readout.md` stays, and still passes `validate` and `check`.
- [ ] Nothing committed, pushed, or deployed without an explicit yes.

## Out of scope

- Adding a login to the site. Note it as a gap; don't build it.
- Changing the Salesforce org or `force-app/`.
- Publishing to Heroku or GitHub Enterprise Pages. That comes after the user reviews the draft.
