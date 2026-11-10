---
name: unified-explainer
description: Create, audit, review, or publish an IBX visual explainer. Use for any generic request for an explainer, walkthrough, visual explanation, architecture review, comparison, project recap, interactive simulation, slide deck, PPTX, or narrated video. Routes quick artifacts to visual-explainer and durable HTML walkthroughs or simulations to the Explainer Kit.
---

# Unified Explainer

Use one workflow and choose the smallest mode that meets the reader’s goal.

## Approval gates

1. **Outline:** obtain explicit approval before writing an explainer.
2. **Publication:** keep durable content in draft until the user approves publication.
3. **External writes:** obtain a separate explicit approval before every commit, push, or deploy.
4. Never treat approval of an outline as approval to publish.

## Workflow

```text
- [ ] 1. Classify the request and confidentiality
- [ ] 2. Research and record sources
- [ ] 3. Present the outline
- [ ] 4. Wait for outline approval
- [ ] 5. Author with the selected engine
- [ ] 6. Validate, test, and inspect screenshots
- [ ] 7. Report the draft
- [ ] 8. Wait for each commit, push, or deploy approval
```

## Route the mode

| Mode         | Use when                                                                            | Engine                                                        |
| ------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `quick`      | One self-contained visual, diagram, review, comparison, fact-check, plan, or recap  | `.cursor/skills/visual-explainer/`                            |
| `published`  | A durable, indexed, hosted walkthrough                                              | visual-explainer page, rendered into `explainers/`            |
| `simulation` | A published walkthrough with choices and a visible trace, including one bad outcome | `explainers/` HTML page kit plus `public/kit/ibx/scenario.js` |
| `slides`     | An HTML slide deck or best-effort PPTX                                              | visual-explainer                                              |
| `video`      | A narrated or captioned MP4                                                         | visual-explainer                                              |

Default to `quick` for a single answer and `published` for reusable onboarding or reference material. Choose `simulation` only when changing an input changes the outcome in a way the reader should experience.

Read [references/routing.md](references/routing.md) before selecting a mode.

## Confidentiality gate

Before outlining, classify the content:

- `public`: approved for a site that may be reachable without login.
- `internal`: local draft only; never publish.

Treat provider data, member data, Salesforce record Ids, internal hostnames, credentials, tokens, customer names, and non-public roadmap or production figures as internal until the user confirms otherwise. The validator is a guardrail, not proof that content is safe.

## Research

Read [references/research.md](references/research.md).

- This repository comes first.
- Apex, OmniStudio, objects, fields, Flows, and FlexiPages: run `scripts/dependency-graph/sf_deps.py` before file scanning.
- JavaScript and TypeScript: use code-review-graph first.
- Salesforce product facts: use `salesforce-docs`. Use Trailhead MCP only when it is connected.
- Record every external source and its checked date. Do not guess.

## Outline

Present:

- title, one-sentence outcome, reader, mode, and classification;
- five to eight step headings for a walkthrough;
- the visual mechanism for each step;
- for a simulation, every picker and outcome, including at least one bad path;
- sources and unresolved facts.

Wait for explicit approval.

## Author

### Quick, slides, or video

Follow the visual-explainer engine’s instructions. Keep output local and index
the resulting HTML with:

```bash
cd explainers
npm run index:artifact -- --path <repo-root-relative-html> --title "<title>" --mode quick
```

Do not publish it automatically.

### Published or simulation

1. Work from `explainers/`.
2. Run `npm run new:page -- "Title" --slug <slug>`. Pages default to the visual-explainer engine: you edit `content/pages-src/<slug>.src.html` and render with `npm run render:page -- <slug>`. (`--page-kit` keeps the legacy scroll-stage layout; `--simulation` still uses it.)
3. Keep metadata `draft: true` and `classification: internal` until publication is approved.
4. Follow [references/page-anatomy.md](references/page-anatomy.md) and [references/writing.md](references/writing.md), plus the visual-explainer style guide and kit reference.
5. Use shared kit modules. Do not copy code from Headless Toolkit.
6. Pele remains private to visual-explainer.

## Check

After each capability:

```bash
cd explainers
npm run render:page -- <slug>
npm run validate
npm test
npm run check -- --quick
```

Before delivery, run the full browser matrix and inspect the screenshots and contact sheet. If Chromium cannot run, say that the browser check is unverified. Never report a skipped check as passed.

Read [references/quality.md](references/quality.md).

## Ship

Summarize changed files, sources, assumptions, validation, tests, browser evidence, and confidentiality status. Then stop.

Only after explicit approval:

1. change classification/draft status as approved;
2. validate and run the full check again;
3. ask separately before commit;
4. ask separately before push;
5. ask separately before deploy.

## IBX Overrides & Additions

- The Explainer Kit root is `explainers/`.
- Handwritten HTML is the primary durable authoring model.
- Node 24.x and Express 5 are the supported runtime.
- `visual-explainer` remains the delegated quick/export engine.
- Headless Toolkit contributes behavior only. Its downloaded archive has no verified license, so copy no code, CSS, or markup from it.
- Remove upstream sample content from the IBX kit; retain IBX-owned drafts.
- Nothing confidential goes to a site without explicit public classification and publication approval.
