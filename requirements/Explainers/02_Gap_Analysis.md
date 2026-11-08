# Unified Explainer Gap Analysis

**Date:** 2026-11-08  
**Provisional host for classification:** B (Explainer Kit). This is not a design approval.

## Classification

- **Extend:** B already has the right schema, renderer, checker, or publishing hook.
- **Port:** A or C has a usable capability that can be adapted into B or the router. C code cannot be copied until licensed.
- **Build new:** none of the sources supplies a safe, reusable implementation.
- **Leave out:** cost exceeds project value.
- **Conflict:** the models are incompatible and need a user decision.

## Capability gaps

| Capability                            | Best source | Gap in B host                                                  | Class         | Effort | Notes                                                                                                                                                     |
| ------------------------------------- | ----------- | -------------------------------------------------------------- | ------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unified skill entry point             | None        | Two overlapping installed skills and one uninstalled skill     | **Build new** | M      | Add one narrowly described router skill; retain engines behind it.                                                                                        |
| Quick self-contained page             | A           | B always assumes site content or standalone pages              | **Extend**    | S      | Router delegates quick visuals to A and records their output in a manifest.                                                                               |
| Multi-page index/navigation           | B/C         | A pages are unindexed                                          | **Extend**    | M      | B remains the durable library; add external-artifact cards or import approved A pages.                                                                    |
| Markdown companion                    | B           | A only writes one on request; C has none                       | **Extend**    | S      | B Markdown is canonical for published walkthroughs. Quick A pages keep optional companions.                                                               |
| Slide deck                            | A           | B has a deck-like reader, not authored slides                  | **Extend**    | S      | Route slide requests to A; do not reproduce its slide engine in B.                                                                                        |
| PPTX export                           | A           | No B export                                                    | **Extend**    | S      | Route to A’s best-effort exporter and document fidelity loss.                                                                                             |
| MP4/narrated video                    | A           | No B export                                                    | **Extend**    | S      | Route to A; keep ffmpeg/Chrome/Playwright requirements isolated.                                                                                          |
| Markdown schema                       | B           | A/C are handwritten HTML                                       | **Conflict**  | —      | Recommend Markdown as the published default, HTML only for quick visuals and advanced escape hatches.                                                     |
| Handwritten HTML escape hatch         | A/C         | B supports standalone pages but they bypass the Markdown model | **Extend**    | S      | Keep `content/pages/`; validate confidentiality and metadata for registered pages.                                                                        |
| Source-plus-render pipeline           | A           | B renders at request/build time                                | **Conflict**  | —      | Keep both engines behind the router rather than forcing one lifecycle.                                                                                    |
| Page scaffolding                      | B           | No quick-page scaffold in A; C only scaffolds a site           | **Extend**    | S      | Reuse `npm run new` for published content; router creates A source directly.                                                                              |
| Stable step ids                       | B/C         | A stepper ids are local/manual                                 | **Extend**    | S      | Require ids for B; no cross-page deep-link promise for A.                                                                                                 |
| Draft mode                            | B           | A/C have no publication state                                  | **Extend**    | S      | All site work starts `draft: true`; A artifacts are local until explicitly registered.                                                                    |
| Hand-drawn SVG                        | A           | B has no first-class SVG figure block                          | **Port**      | M      | Add a safe figure block or asset reference; do not allow arbitrary script. Source: A `references/diagrams.md`, `kit/`.                                    |
| `<ve-flow>`                           | A           | B supports only scene or Mermaid                               | **Port**      | L      | Implement a declarative `flow` fenced block in B; adapt the idea, not A internals unless license/attribution review approves.                             |
| Bars/waffle/stack charts              | A           | B relies on Mermaid for charts                                 | **Port**      | M      | Add schema-backed `chart` blocks for small, accessible figures. Source: A `references/kit.md`, `kit/tags.mjs`.                                            |
| Code-walked state machine             | A           | B cannot execute or verify a machine                           | **Leave out** | L      | High trust/security cost; keep it in A’s local one-off mode only.                                                                                         |
| 3D stage                              | B/C         | B already has schema-driven 3D and fallback                    | **Extend**    | S      | Keep B implementation. C’s imperative API is not needed for ordinary content.                                                                             |
| Mermaid engine                        | B/A         | B uses npm Mermaid; A vendors Pele                             | **Conflict**  | —      | Recommend B’s pinned npm Mermaid for site content and Pele only inside A.                                                                                 |
| WebGL fallback                        | B/C         | No gap in B                                                    | **Extend**    | S      | Keep B’s generated flat fallback. Do not port C fallback markup.                                                                                          |
| Card art/covers                       | B/C         | B already supports generated art and covers                    | **Extend**    | S      | Keep B. Remove unrelated upstream covers/content before publication.                                                                                      |
| Scroll-driven story                   | B/C         | No gap in B                                                    | **Extend**    | S      | Keep B’s responsive deck/pinned/stacked modes.                                                                                                            |
| Stepper/replay                        | A/B/C       | B has navigation but not A’s figure-level replay               | **Port**      | M      | Add replay only for flow/chart blocks where motion conveys state.                                                                                         |
| Try-it simulation with trace          | C           | B has no executable scenario block                             | **Build new** | L      | C is unlicensed. Implement a clean-room declarative scenario/trace block with one required bad outcome.                                                   |
| Run every Try-it option               | C           | B checker has no scenario concept                              | **Extend**    | M      | Add option enumeration after the new Try-it block exists.                                                                                                 |
| Audience/use-case picker              | B/C         | B variants swap text; C also swaps simulation data             | **Extend**    | M      | Use B `variants` as the single audience model and allow Try-it inputs/results to reference variant keys.                                                  |
| Reader comments and `<ve-ask>`        | A           | B has no feedback channel                                      | **Port**      | M      | Add local selection/figure comments and copy-one-reply behavior; no server storage. Source: A `kit/reply.js`, `kit/ask.*`.                                |
| Hover-linked terms                    | A           | B does not link prose terms to stage nodes                     | **Port**      | M      | Add `data-ref`-style links for scene nodes and declarative figures.                                                                                       |
| Keyboard navigation                   | B/C         | No material gap                                                | **Extend**    | S      | Preserve B’s step keys and command palette; add keyboard support to new controls.                                                                         |
| Registers/style system                | A           | B has one site style                                           | **Leave out** | M      | Multiple registers would weaken site consistency. Use B’s design system; A retains registers in quick mode.                                               |
| Theme/font palette picker             | A           | B only needs light/dark site themes                            | **Leave out** | M      | Keep site branding consistent; A can offer palettes for one-off artifacts.                                                                                |
| Brand configuration                   | B/C         | A has no site brand                                            | **Extend**    | S      | B already has name, logo, accent, and credit.                                                                                                             |
| Project-first research                | B           | C starts with product docs; A is command-specific              | **Extend**    | S      | Keep B’s project-first rule and add IBX structural-tool rules.                                                                                            |
| Salesforce product research           | C           | B says official docs generically                               | **Extend**    | S      | Use `salesforce-docs`; use Trailhead MCP only when connected. Do not assume it exists.                                                                    |
| IBX metadata grounding                | None        | No source understands Apex/OmniStudio graph constraints        | **Build new** | M      | Require `sf_deps.py` first for Salesforce metadata and code-review-graph first for JS/TS.                                                                 |
| Checked source dates                  | B           | Optional and not stale-checked                                 | **Extend**    | M      | Require `checked` for external sources and add configurable age threshold.                                                                                |
| Reference panel                       | C           | B only renders sources at the end                              | **Extend**    | M      | Add a collapsible summary near the hero plus the full end list. Implement clean-room.                                                                     |
| Illustrative-data labels              | A/C         | B has prose guidance only                                      | **Extend**    | S      | Add frontmatter/step flag and validator requirement for simulations or invented numbers.                                                                  |
| Whole-site fact re-audit              | C           | B has no audit command                                         | **Extend**    | M      | Add a skill mode that inventories claims, checks sources, and searches sibling pages.                                                                     |
| Fact-check against code               | A/B         | B has research guidance, not a dedicated command               | **Port**      | M      | Port A’s `commands/fact-check.md` workflow into the router with IBX graph rules.                                                                          |
| Diff review                           | A           | B has no specialized mode                                      | **Port**      | M      | Router mode can output A quick visual or B durable review. Source: A `commands/diff-review.md`.                                                           |
| Plan review                           | A           | No specialized B mode                                          | **Port**      | M      | Port workflow and approval questions. Source: A `commands/plan-review.md`.                                                                                |
| Project recap                         | A           | No specialized B mode                                          | **Port**      | S      | Port workflow. Source: A `commands/project-recap.md`.                                                                                                     |
| Option comparison                     | A           | No specialized B mode                                          | **Port**      | S      | Port workflow and decision prompt. Source: A `commands/compare.md`.                                                                                       |
| Visual implementation plan            | A           | No specialized B mode                                          | **Port**      | M      | Port workflow, but retain workspace planning rules. Source: A `commands/generate-visual-plan.md`.                                                         |
| “Three things people get wrong” cards | C           | B has no canonical myth section                                | **Extend**    | S      | Add an optional Markdown section convention; clean-room implementation.                                                                                   |
| Writing/step budgets                  | All         | B already has strong rules                                     | **Extend**    | S      | Deduplicate A/B/C guidance; B’s 5–8 steps and 40–90 words are the site default.                                                                           |
| Schema validation                     | B           | New blocks/fields need schema coverage                         | **Extend**    | M      | Add tests for every new field and cross-reference rule.                                                                                                   |
| Browser check                         | B/C         | Sandbox can block it; no capability gap                        | **Extend**    | S      | Keep B checker and improve diagnostics; never report a skipped browser as passed.                                                                         |
| Viewport/theme matrix                 | B           | C and A are weaker                                             | **Extend**    | S      | Keep B’s 3×2 matrix.                                                                                                                                      |
| Axe/WCAG                              | B           | C/A lack it                                                    | **Extend**    | S      | Keep B’s axe rules and apply them to new controls.                                                                                                        |
| Overflow/label overlap                | B           | C only asks a human to inspect                                 | **Extend**    | S      | Keep B’s automated checks and mandatory screenshot review.                                                                                                |
| SwiftShader flags                     | B/C         | No gap: B already has stronger flags                           | **Extend**    | S      | Reject the seeded “port C flags” candidate; B already uses SwiftShader plus GPU-blocklist override.                                                       |
| Contact sheet                         | A           | B saves many screenshots but no overview                       | **Port**      | M      | Generate one sheet from B’s screenshot directory after a successful run.                                                                                  |
| Kit unit tests                        | B           | New blocks and validators need coverage                        | **Extend**    | M      | Continue `node --test`.                                                                                                                                   |
| Heroku/static/Confluence/sub-path     | B           | No gap                                                         | **Extend**    | S      | Keep B publishing stack; no deployment in this work.                                                                                                      |
| Login                                 | None        | Basic password is not enterprise login                         | **Leave out** | L      | Explicitly out of scope. Validator must assume public exposure.                                                                                           |
| CDN/local assets                      | B           | No gap                                                         | **Extend**    | S      | Keep pinned local/CDN modes.                                                                                                                              |
| Health check                          | B/C         | No gap                                                         | **Extend**    | S      | Keep B `/healthz`.                                                                                                                                        |
| Node version                          | B/C         | 24.x package conflicts with 22.9+ README and C ≥20             | **Conflict**  | —      | Recommend Node 24.x and update all unified docs.                                                                                                          |
| Express version                       | B/C         | B 5 versus C 4                                                 | **Conflict**  | —      | Recommend Express 5; C server code is not needed.                                                                                                         |
| License provenance                    | A/B         | C has no verifiable license                                    | **Conflict**  | —      | Block all C code copying; use clean-room behavior only unless the owner supplies a license.                                                               |
| Confidentiality guard                 | None        | Prose only; public by default                                  | **Build new** | L      | `validate` must reject Salesforce Ids, internal hosts, likely provider/member data, secrets, and explicit confidential markers, with reviewed allowlists. |
| Source staleness                      | None        | `checked` accepts any valid date                               | **Build new** | M      | Warn/fail after configurable N days; distinguish internal immutable sources.                                                                              |
| One-off artifact index                | None        | A output disappears into a folder                              | **Build new** | M      | Maintain a generated manifest with title, path, date, mode, sources, and confidentiality status.                                                          |
| Upstream update isolation             | B           | Local overrides currently live only in skill prose             | **Extend**    | M      | Keep extensions in separate modules/schema fragments where possible; record unavoidable patches in `SOURCE.txt`.                                          |
| Existing upstream content             | B           | 26 unrelated upstream artifacts could be published             | **Conflict**  | —      | Recommend removing one sample Markdown and 25 standalone pages; keep the IBX draft readout.                                                               |

## Seed-candidate disposition

### A into B/router

- **Confirm:** fact-check, diff review, plan review, recap, comparison, and visual-plan workflows are worth porting into the router.
- **Confirm with scope change:** bars, waffle, stack, and flow should become declarative B blocks; do not expose raw A custom elements directly in Markdown.
- **Confirm:** reader comments and guided choices are valuable, but feedback remains local/copy-based.
- **Reclassify:** slides, PPTX, and MP4 should be delegated to A, not ported into B.

### C into B

- **Reclassify:** Try-it is **Build new**, not Port, until C’s license is confirmed.
- **Confirm as clean-room extensions:** reference panel and myth cards.
- **Reject:** SwiftShader port; B already has it.
- **Confirm:** every Try-it option belongs in the B checker after Try-it exists.
- **Confirm:** whole-site fact re-audit belongs in the unified skill.
- **Adapt:** Trailhead-first becomes Salesforce-official-first, using connected tools only.

### Extend B variants

B variants and C use cases overlap but are not currently equivalent. B swaps templated content; C also feeds scenario records, actors, and simulation outcomes. The unified model should extend B variants so a variant can supply both text and Try-it data.

### Build new for IBX

All four seeded project needs are confirmed: Salesforce structural grounding, confidentiality validation, stale-source detection, and an index for A artifacts.

## Top five extensions by project value

1. **Enforced confidentiality validation.** This is the release blocker because the site is public by default and current content includes internal names and figures.
2. **One router skill with IBX grounding.** It removes skill collisions and ensures Salesforce facts use `sf_deps.py` or the JS graph before prose is written.
3. **Declarative Try-it with exhaustive browser checks.** It adds C’s strongest teaching feature without inheriting unlicensed code.
4. **Source freshness and whole-site fact audit.** It converts `sources.checked` from documentation into an operational control.
5. **A figure bridge plus contact sheet.** Flow/chart blocks bring A’s visual density into B while a sheet makes the full matrix easy to inspect.

## Open decisions

1. **Primary authoring model:** Markdown/schema as the default, with HTML only as an escape hatch?
2. **Engine relationship:** B as durable host and A as delegated quick/export engine, or attempt to render A pages inside B?
3. **Runtime:** standardize on Node 24.x, 22.9+, or ≥20?
4. **Server:** keep B’s Express 5 or downgrade to C’s Express 4?
5. **Mermaid:** B’s pinned npm package for site content, with Pele isolated to A?
6. **C license:** proceed only with clean-room behavior until a written license is supplied?
7. **Upstream content:** remove `how-custom-reconciliation-works.md` and all 25 `content/pages/*.html` files, while retaining the IBX draft?
8. **Artifact index:** register A outputs by link/manifest, or copy approved rendered pages into B’s `content/pages/`?
9. **Browser evidence:** should the user run the three blocked browser commands now, before Phase 3, or accept them as explicitly unverified for the design phase?

## Decision record

Answered by the user on 2026-11-08:

1. **Handwritten HTML is the primary authoring model.**
2. **B hosts the durable library; the router delegates quick and export work to A.**
3. **Node 24.x** is the baseline.
4. **Express 5** remains the host server.
5. **B uses pinned npm Mermaid; Pele remains isolated inside A.**
6. **C contributes behavior only through clean-room implementation. No C code is copied.**
7. **Remove the upstream sample Markdown and all 25 upstream HTML pages; keep the IBX draft.**
8. **A outputs appear through a manifest of local artifact links; they are not copied into B by default.**
9. **Phase 3 may proceed with browser checks explicitly unverified.**
