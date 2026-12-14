---
name: unified-explainer
description: Create, audit, review, or publish an IBX visual explainer. Use for any generic request for an explainer, walkthrough, visual explanation, architecture review, comparison, project recap, interactive simulation, slide deck, PPTX, or narrated video, and whenever a feature, requirement, user story, epic, or POC must be explained to a business stakeholder, Product Owner, executive, operations user, or other non-technical audience ("explain this to the business"). Routes quick artifacts to visual-explainer and durable HTML walkthroughs or simulations to the Explainer Kit.
---

# Unified Explainer

Use one workflow and choose the smallest mode that meets the reader’s goal.

## Approval gates

1. **Outline:** obtain explicit approval before writing an explainer.
   For a feature or requirement page, also name the business reviewer who will
   check the business facts; the chat approver is not automatically that person.
2. **Publication:** keep durable content in draft until the user approves publication.
3. **External writes:** obtain a separate explicit approval before every commit, push, or deploy.
4. Never treat approval of an outline as approval to publish.

## Workflow

```text
- [ ] 1. Classify the request, the primary reader, and confidentiality
- [ ] 2. Research: requirement first, then code; record sources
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

## Reader

Read [references/audience.md](references/audience.md). Name one **primary
reader** (exec, Product Owner, operations user, BA/QA, or developer). That
choice sets vocabulary, depth, and which sections lead. Default to the Product
Owner for a feature or requirement when the user does not say.

## Research

Read [references/research.md](references/research.md).

- **Step 0 — the requirement comes first.** For a feature, read the user story,
  epic, BRD, GUS work item, or `requirements/` file before any code. Extract the
  persona, problem, rules, acceptance criteria, and open questions. Code then
  confirms behaviour; a conflict between the two becomes a "Decision needed".
- This repository comes next.
- Apex, OmniStudio, objects, fields, Flows, and FlexiPages: run `sf_deps.py`
  before file scanning. It lives in the Salesforce repo, not here:
  `../IBXQA/scripts/dependency-graph/sf_deps.py` (try
  `scripts/dependency-graph/sf_deps.py` first if the current repo has it).
- JavaScript and TypeScript: use code-review-graph first.
- Salesforce product facts: use `salesforce-docs`. Use Trailhead MCP only when it is connected.
- Record every external source and its checked date. Do not guess.

## Outline

Present:

- title, one-sentence outcome, primary reader, mode, layout, and classification;
- the requirement source, cited before any code path;
- for a feature or requirement: the problem and who it hurts, before/after, the
  persona, the rules in plain words, what does not change, how we will know it
  worked, and open decisions with an owner each (see
  [references/feature-narrative.md](references/feature-narrative.md));
- three to six "what to remember" items (the explain-back list);
- five to eight step headings for a walkthrough, each a business claim;
- the visual mechanism for each step;
- for a simulation, every picker and outcome, including at least one bad path;
- the business reviewer;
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
2. Run `npm run new:page -- "Title" --slug <slug> --feature --reader <reader>` for a feature or requirement, or without `--feature` for a reference document. Edit `content/pages-src/<slug>.src.html` and render with `npm run render:page -- <slug>`. (`--simulation` and `--page-kit` still scaffold the legacy page kit; no current page uses it. For an interactive rule, prefer `<ve-ask>` or a `<ve-flow>` stepper on a stage page.)
3. Keep metadata `draft: true` and `classification: internal` until publication is approved.
4. For a feature or requirement, follow the story order in [references/feature-narrative.md](references/feature-narrative.md) and use `data-layout="stage"`. Follow [references/page-anatomy.md](references/page-anatomy.md) and [references/writing.md](references/writing.md), plus the visual-explainer style guide and kit reference.
5. Record `reader`, `layout`, and `businessReviewer` in the metadata. Set `businessReviewed` (date) only when that person has actually reviewed the page.
6. Use shared kit modules. Do not copy code from Headless Toolkit.
7. Pele remains private to visual-explainer.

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

1. confirm `businessReviewer` and `businessReviewed` are recorded for a feature page;
2. change classification/draft status as approved;
3. validate and run the full check again;
4. ask separately before commit;
5. ask separately before push;
6. ask separately before deploy.

## IBX Overrides & Additions

- The canonical home of this skill is the `IBX-Explainers` repo; other copies are mirrors.
- The Explainer Kit root is `explainers/`.
- Visual-explainer page source (`content/pages-src/<slug>.src.html`), rendered by the kit, is the primary durable authoring model. Never hand-edit `content/pages/<slug>.html`.
- Node 24.x and Express 5 are the supported runtime.
- `visual-explainer` remains the delegated quick/export engine.
- Headless Toolkit contributes behavior only. Its downloaded archive has no verified license, so copy no code, CSS, or markup from it.
- Remove upstream sample content from the IBX kit; retain IBX-owned drafts.
- Nothing confidential goes to a site without explicit public classification and publication approval.
