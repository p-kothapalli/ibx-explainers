# Unified Explainer Architecture Options

**Date:** 2026-11-08  
**Status:** Proposed; awaiting architecture approval  
**Browser evidence:** A, B, and C browser checks remain explicitly unverified in the agent sandbox.

## Decisions already made

- Handwritten HTML is the primary authoring model.
- B is the durable host; A remains the quick-page and export engine.
- Node 24.x, Express 5, and B’s pinned npm Mermaid are the standards.
- Pele remains isolated inside A.
- C contributes behavior through clean-room implementation only.
- Remove B’s upstream sample Markdown and 25 upstream HTML pages; retain the IBX draft.
- Index A output through a local manifest.
- No login is built. Validation assumes public exposure.

## Shared user flow

Every option must provide one entry point:

1. A user asks for “an explainer.”
2. The unified skill identifies the reader, desired outcome, confidentiality, and delivery mode.
3. Research uses this repository first. Salesforce metadata uses `sf_deps.py`; JavaScript uses code-review-graph; Salesforce product facts use `salesforce-docs`.
4. The skill presents an outline and waits for approval.
5. The selected engine authors a draft.
6. Validation, tests, browser checks, and screenshot review run.
7. Commit, push, publish, and deploy each require a separate explicit approval.

## Option 1 — B as host

Keep B’s Markdown pipeline as the core despite the HTML-primary decision. Port A-style figures and a clean-room C-style Try-it into new Markdown fenced blocks. A remains available only for slides, PPTX, MP4, and exceptional one-off pages.

```mermaid
flowchart LR
  Ask["One-line request"] --> Router["Unified skill"]
  Router --> Outline["Outline approval"]
  Outline --> MD["B Markdown + schema"]
  MD --> Blocks["Scene · Mermaid · Flow · Chart · Try-it"]
  Blocks --> Checks["Validate · test · browser matrix"]
  Checks --> Site["B site / static export"]
  Router -. exports .-> A["A renderer"]
```

### Authoring flow

- `npm run new` creates Markdown.
- New fenced blocks express flow, charts, feedback, and Try-it.
- B renders all blocks into the existing story shell.
- Published content remains schema-controlled and easy to diff.

### Changes

- **B:** extend `schema/explainer.schema.json`, Markdown parsing, renderers, checker, and tests.
- **A:** no renderer change; router calls its current commands.
- **C:** no copied code. Behavioral requirements are reimplemented from the audit.
- **Skill:** add one router and narrow the two old skill descriptions to explicit legacy-engine requests.

### Upstream update strategy

Place new browser modules under `explainers/public/kit/ibx/` and validation helpers under `explainers/scripts/ibx/`. Keep core-file adapters small and list each unavoidable patch in the unified `SOURCE.txt`. Pull B updates normally, then reapply/test the bounded adapters.

### Trade-offs

- **Closes well:** schema, content diffing, source dates, validation, static publishing.
- **Misses the user decision:** HTML is not primary.
- **Effort:** L, approximately 12–18 engineer-days.
- **Risk:** medium technical risk; high requirement mismatch.

## Option 2 — A as engine, B as publisher

Author every page with A’s source format, render it to self-contained HTML, then register the result as a B standalone page. Extend B’s checker so it checks registered HTML pages, not only Markdown explainers.

```mermaid
flowchart LR
  Ask["One-line request"] --> Router["Unified skill"]
  Router --> Outline["Outline approval"]
  Outline --> ASrc["A .src.html"]
  ASrc --> Render["A render + figures"]
  Render --> HTML["Self-contained HTML"]
  HTML --> Register["B page registry"]
  Register --> Checks["B viewport · theme · axe checks"]
  Checks --> Site["B index / host"]
```

### Authoring flow

- A supplies registers, generated figures, steppers, reader feedback, slides, and exports.
- A’s rendered HTML becomes the durable page.
- B supplies index, navigation, host controls, password option, static site, and health check.

### Changes

- **A:** add a stable metadata envelope for title, summary, draft, sources, and checked dates.
- **B:** validate and check standalone pages; add draft enforcement and manifest-driven navigation.
- **C:** clean-room Try-it module must be added to A or injected after render.
- **Skill:** one router; A becomes the default authoring engine.

### Upstream update strategy

Keep A renderer changes in a small post-render extension module. Keep B changes focused on page metadata, indexing, and checks. Record both patch sets in `SOURCE.txt`.

### Trade-offs

- **Closes well:** HTML-primary authoring, A figures, comments, and all export modes.
- **Weakens:** B’s Markdown schema and clean content diffs; self-contained pages duplicate the kit.
- **Effort:** XL, approximately 18–26 engineer-days.
- **Risk:** high. B currently applies a looser CSP to standalone pages and does not browser-check them; A and B theme/runtime assumptions can conflict.

## Option 3 — One router over two engines and one clean-room pattern library

Use one skill to select among:

- **Quick visual / review / comparison / slides / video:** A.
- **Published walkthrough:** an HTML page on B’s host and shared kit.
- **Interactive simulation:** the same B-hosted HTML page plus clean-room Try-it and trace modules based on C’s observed behavior.

C is not an engine in the implementation. It is a behavior specification only.

```mermaid
flowchart TD
  Ask["One-line request"] --> Router{"Unified skill router"}
  Router -->|Quick, review, slides, video| A["A engine"]
  Router -->|Published walkthrough| BHTML["B-hosted HTML kit"]
  Router -->|Interactive simulation| Sim["B HTML + clean-room Try-it"]
  A --> Manifest["Local artifact manifest"]
  BHTML --> Gate["Confidentiality + freshness validation"]
  Sim --> Gate
  Gate --> Checks["Tests · viewport/theme · axe · all options · sheet"]
  Checks --> Draft["Draft site"]
```

### Authoring flow

1. The router chooses `quick`, `published`, or `simulation`; the user may override it.
2. `published` and `simulation` use a new `npm run new:page` scaffold under `explainers/content/pages/`.
3. Each HTML page has machine-readable metadata in a paired JSON file: title, slug, summary, draft, classification, sources, checked dates, illustrative-data flag, and optional variants.
4. Shared B modules provide site chrome, responsive story behavior, three.js, Mermaid, figures, references, comments, and Try-it.
5. The validator rejects confidential patterns, stale sources, missing metadata, unknown references, and a simulation without a bad path.
6. The B checker runs all pages across viewports and themes, axe, every Try-it option, layout checks, screenshots, and a contact sheet.
7. A outputs stay local and are indexed in a manifest; they are never published automatically.

### Proposed extension boundaries

New files should carry most IBX behavior:

```text
.cursor/skills/unified-explainer/
  SKILL.md
  SOURCE.txt
  references/

explainers/
  content/page-metadata/<slug>.json
  public/kit/ibx/
    figures.js
    feedback.js
    references.js
    scenario.js
  schema/page.schema.json
  scripts/ibx/
    confidentiality.mjs
    source-freshness.mjs
    contact-sheet.mjs
  scripts/new-page.mjs
```

Existing B files receive only bounded adapters:

- `server/` reads page metadata, hides drafts in production, and prevents direct serving of draft pages.
- `scripts/validate-content.mjs` invokes HTML-page validation.
- `scripts/check-pages.mjs` includes registered HTML pages and their Try-it options.
- `scripts/build-static.mjs` exports only approved non-draft pages.
- `content/explainer.config.json` stops carrying duplicate page metadata after migration.

A receives no renderer changes. Its local artifact output and manifest are controlled by the router. The old A and B skill descriptions are narrowed so generic “make an explainer” requests resolve only to `unified-explainer`; direct engine names still work.

### Confidentiality design

Validation is deny-by-default for publication:

- Require `classification: public` for any non-draft page.
- Reject Salesforce 15/18-character Ids and internal hostnames; tests include both.
- Reject common secret/token forms and explicit confidential markers.
- Flag likely provider/member identifiers and sensitive health/credentialing terms for manual review.
- Require sources or an explicit approved internal-source record for factual numbers.
- Treat standalone HTML as untrusted content: keep CSP strict and disallow remote scripts outside the host’s pinned asset policy.
- A local artifacts remain outside the publish path unless separately approved.

Pattern matching cannot prove that content is non-confidential. The public classification and approval gate remain mandatory.

### Upstream update strategy

- **A:** keep commit pin and files intact; only its discoverability description may receive one recorded local patch.
- **B:** isolate additions in `ibx/` modules and separate schemas; maintain a short adapter patch list in `SOURCE.txt`.
- **C:** record URL, download date, hash, and “license unverified; no code copied.” Keep only behavior notes, not source files, in the installed skill.
- On update: refresh pins, run a clean upstream diff, reapply adapter patches, then run unit, validation, and full browser checks.

### Trade-offs

- **Closes well:** user-selected HTML authoring, durable hosting, A specialization, C-style simulation, confidentiality, source freshness, and artifact retention.
- **Costs:** HTML pages are more expensive to review and maintain than Markdown; metadata is a paired file unless the implementation later adopts an embedded envelope.
- **Effort:** XL, approximately 20–30 engineer-days.
- **Risk:** medium-high implementation risk, but the cleanest alignment with the decisions already made.

## Comparison

| Criterion                             | Option 1: B Markdown host | Option 2: A engine/B publisher | Option 3: Router + B HTML kit |
| ------------------------------------- | ------------------------: | -----------------------------: | ----------------------------: |
| Honors HTML-primary decision          |                       Low |                           High |                      **High** |
| Preserves B schema/content simplicity |                  **High** |                            Low |                        Medium |
| Reuses A without invasive changes     |                      High |                            Low |                      **High** |
| Supports clean-room Try-it            |                      High |                         Medium |                      **High** |
| Durable site and publishing           |                  **High** |                           High |                      **High** |
| Upstream pullability                  |                      High |                            Low |               **Medium-high** |
| Confidentiality enforcement           |                      High |                         Medium |                      **High** |
| Estimated effort                      |                12–18 days |                     18–26 days |                    20–30 days |
| Overall risk                          |                    Medium |                           High |                   Medium-high |

## Recommendation

**Choose Option 3: one router over A and a B-hosted HTML kit, with C used only as a clean-room behavior specification.**

It is the only option that honors both key user decisions without turning A into a site framework: handwritten HTML is primary for durable pages, B remains the publisher, and A remains the specialized quick/export engine. Its higher build cost buys clean routing, confidentiality controls, exhaustive simulation checks, and pullable upstream boundaries.

Option 1 remains the lower-cost fallback if the team reverses the HTML-primary decision. Option 2 is not recommended because it couples two rendering systems and weakens B’s security/checking boundary for standalone pages.

## Approval gate

No build, content deletion, commit, push, or deploy starts until the user selects an option.
