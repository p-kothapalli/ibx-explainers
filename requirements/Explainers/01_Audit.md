# Unified Explainer Audit

**Date:** 2026-11-08  
**Scope:** `visual-explainer` (A), Explainer Kit (B), and Headless Toolkit (C)  
**Scores:** ✅ built in · 🟡 partial/manual · ❌ absent · ❓ unverified

## Source refresh

- **A — visual-explainer:** GitHub `HEAD` is still `9d5f880b7e8e0a9a80c890b8e1bb6918b68481ad`, matching `.cursor/skills/visual-explainer/SOURCE.txt`. No upstream change.
- **B — Explainer Kit:** `main` is still `a472fd55928e1d9f36562d805c5aa7b1ff89c79e`, matching `.cursor/skills/project-explainer/SOURCE.txt`. No upstream change.
- **C — Headless Toolkit:** downloaded again at `2026-11-08T17:31:33Z`; SHA-256 `b965a1e1c4e3e9358183c0b74e94a4a6e730e89b89141570b3dbfd261f43b8a6`. A corrected recursive diff against the installed copy was empty. The download is unchanged.

Evidence: `.agents/tmp/explainer-audit/refresh/`.

## Source summaries

### A — visual-explainer

A is an agent-first renderer for developers, reviewers, and architects who need a fast, self-contained visual artifact. Its strongest point is breadth: one source can use hand-drawn SVG, generated flows and charts, replayable figures, code-walked state machines, comments, slides, PPTX, or MP4. Its weakest point is publishing and retention: it has no multi-page site, hosted index, draft lifecycle, or content schema, and its browser self-check is optional at runtime.

### B — Explainer Kit

B is a Markdown-first publishing system for teams that maintain a browsable explainer library. Its strongest point is the complete content-to-site pipeline: schema validation, stable steps, responsive 3D or Mermaid visuals, accessibility checks, static export, security headers, sub-path hosting, and optional Basic password protection. Its weakest point is expressive depth: there is no Try-it trace, feedback loop, chart/flow block family, code-review mode, slide/PPTX/video export, or enforced confidentiality/staleness policy.

### C — Headless Toolkit

C is a small HTML-per-page kit for authors who want a bespoke scroll story with a three.js scene and executable Try-it trace. Its strongest point is the reader simulation: every option is exercised and at least one path is designed to fail visibly. Its weakest point is maintainability and assurance: each page carries handwritten HTML/JavaScript, the checker covers one viewport without axe or theme coverage, and the downloaded archive contains no license.

## Evidence key

- **A-SKILL:** `.cursor/skills/visual-explainer/SKILL.md`
- **A-KIT:** `.cursor/skills/visual-explainer/references/kit.md`
- **A-MOTION:** `.cursor/skills/visual-explainer/references/motion.md`
- **A-THEMES:** `.cursor/skills/visual-explainer/references/themes.md`
- **A-MACHINES:** `.cursor/skills/visual-explainer/references/machines.md`
- **A-SLIDES / A-VIDEO:** `.cursor/skills/visual-explainer/references/slides.md`, `video.md`
- **A-MCP:** `.cursor/skills/visual-explainer/mcp/README.md`
- **A-RUN:** `.agents/tmp/explainer-audit/a-render.log`
- **B-README:** `explainers/README.md`
- **B-SKILL:** `.cursor/skills/project-explainer/SKILL.md`
- **B-FORMAT:** `.cursor/skills/project-explainer/references/content-format.md`
- **B-SCHEMA:** `explainers/schema/explainer.schema.json`
- **B-CHECK:** `explainers/scripts/check-pages.mjs`
- **B-SERVER:** `explainers/server/index.js`, `explainers/server/access.js`
- **B-RUN:** `.agents/tmp/explainer-audit/b-*.log`
- **C-SKILL:** `.agents/tmp/h360-skill/x/building-interactive-explainers/SKILL.md`
- **C-ANATOMY:** `.agents/tmp/h360-skill/x/building-interactive-explainers/references/page-anatomy.md`
- **C-CHECK:** `.agents/tmp/h360-skill/x/building-interactive-explainers/scripts/check-page.mjs`
- **C-LIVE:** `https://h360-explainers-69ebf296b71a.herokuapp.com/how-its-built` fetched 2026-11-08
- **C-RUN:** `.agents/tmp/explainer-audit/c-check.log`

## Capability matrix

Each cell follows the capability order in the first column. Evidence applies to the whole cell unless a more specific file is named.

| Area                      | Capabilities                                                                                                                                  | A — visual-explainer                                                                                                                                                                                             | B — Explainer Kit                                                                                                                                                                                                 | C — Headless Toolkit                                                                                                                                                    | Evidence                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **Output**                | Single HTML · site/index/nav · slide deck · PPTX · MP4 · static export · Markdown companion                                                   | ✅ · ❌ · ✅ · ✅ best effort · ✅ · ✅ self-contained · 🟡 on request                                                                                                                                           | 🟡 routed HTML, not self-contained · ✅ · 🟡 deck-style reader only · ❌ · ❌ · ✅ · ✅ source is Markdown                                                                                                        | ✅ page with shared assets · ✅ · ❌ · ❌ · ❌ · 🟡 static files, no export command · ❌                                                                                | A-SKILL:12–24,61,84; A-SLIDES; A-VIDEO; B-README:1–12,116–127; C-SKILL:1–13                                                               |
| **Authoring model**       | Markdown/schema · hand HTML · source/render · scaffold · stable step ids · draft                                                              | ❌ · ✅ · ✅ · ❌ · 🟡 manual ids · ❌                                                                                                                                                                           | ✅ · 🟡 standalone pages · 🟡 server/static render · ✅ · ✅ · ✅                                                                                                                                                 | ❌ · ✅ · ❌ no build · 🟡 new-site only · ✅ `data-step` · ❌                                                                                                          | A-SKILL:12–20; B-FORMAT:12–66; B-SCHEMA:69–112; B-SKILL:45–53; C-SKILL:1–13,57–66                                                         |
| **Visuals**               | Hand SVG · three.js · Mermaid · charts · state machine from code · WebGL fallback · card art/covers                                           | ✅ default · 🟡 hand-authored · 🟡 only on request · ✅ bars/waffle/stack · ✅ · 🟡 author supplies fallback · ❌                                                                                                | 🟡 raw HTML/cover SVG · ✅ schema-driven · ✅ · 🟡 Mermaid charts · ❌ · ✅ flat diagram · ✅                                                                                                                     | ✅ card SVG/manual · ✅ hand-built · ❌ · 🟡 by hand · ❌ · ✅ boxes · ✅                                                                                               | A-SKILL:40–64; A-KIT:60–94; A-MACHINES; B-FORMAT:70–129; B-README:218–225; C-ANATOMY:65–96; C `scene.js`, `art.js`                        |
| **Interactivity**         | Scroll steps · stepper/replay · Try-it trace · audience picker · reader comments · hover-linked terms · keyboard                              | 🟡 ordinary scroll · ✅ · 🟡 live controls, no trace contract · ❌ · ✅ · ✅ · ✅ controls                                                                                                                       | ✅ · ✅ deck/step navigation · ❌ · ✅ variants · ❌ · ❌ prose-to-stage linking · ✅                                                                                                                             | ✅ · ✅ · ✅ · ✅ Service/Sales/Marketing · ❌ · ✅ scene picks · ✅                                                                                                    | A-SKILL:24,50–60; A-MOTION; B-FORMAT:131–152; `explainers/public/kit/story.js`; C-SKILL:41–55; C `story.js`, `usecase.js`, `scene.js`     |
| **Look and feel**         | Registers/style · light/dark · runtime theme picker · brand name/logo/accent · responsive                                                     | ✅ four registers · ✅ palette modes · ✅ optional theme/font picker · 🟡 theme/font config, no site brand · ✅                                                                                                  | ✅ · ✅ · ✅ reader theme · ✅ · ✅                                                                                                                                                                               | ✅ one shared style · ❌ · ❌ · ✅ name/logo/page color · ✅                                                                                                            | A-THEMES; `references/style-guide.md`; B-README:9–12,90–114; B kit `theme.js`; C `site.js`, `chrome.css`, `explainer.css`                 |
| **Research and accuracy** | Source-order rules · checked dates · on-page reference panel · illustrative labels · whole-site re-audit · fact-check against code            | 🟡 command-specific · ❌ schema · 🟡 end sources, not panel · ✅ guidance · ❌ · ✅ `fact-check`/code review                                                                                                     | ✅ project-first · ✅ optional field · 🟡 end source list · ✅ guidance · ❌ · ✅ project code research                                                                                                           | ✅ Trailhead-first · ✅ prose rule · ✅ · ✅ · ✅ · 🟡 no dedicated code fact-check mode                                                                                | A `commands/fact-check.md`, A-SKILL; B `references/research.md`, B-FORMAT:100–112; C `references/research.md`, `writing-style.md`; C-LIVE |
| **Writing rules**         | Style guide · step/word budgets · banned words/fonts · heading rules                                                                          | ✅ · ✅ · ✅ words and fonts · ✅                                                                                                                                                                                | ✅ · ✅ 5–8 steps/40–90 words · ✅ words · ✅                                                                                                                                                                     | ✅ · ✅ 5–8 steps · ✅ words, no font ban · ✅                                                                                                                          | A-SKILL:65–75; A style guide; B `references/style.md`; C `references/writing-style.md`                                                    |
| **Quality checks**        | Schema · browser · viewport matrix · theme matrix · axe/WCAG · overflow/labels · screenshots/contact sheet · every Try-it option · unit tests | 🟡 renderer validation · 🟡 optional · ❌ · ❌ · ❌ axe · ✅ renderer diagnostics when browser runs · ✅ contact sheet when browser runs · ❌ · ❓ tests not shipped here                                        | ✅ · ✅ · ✅ 3 widths · ✅ light/dark · ✅ · ✅ · ✅ screenshots · ❌ no Try-it · ✅ 22 tests                                                                                                                     | ❌ · ✅ · ❌ one viewport · ❌ · ❌ · ❌ automated layout checks · ✅ screenshots · ✅ · ❌                                                                             | A-SKILL:18–20,87–92; A-RUN; B-CHECK:1–30,72–119; B-RUN; C-CHECK; C-RUN                                                                    |
| **Publishing**            | Heroku · static host · Confluence embed · password/login · local/CDN · sub-path · health                                                      | ❌ · ❌ · ❌ · ❌ · 🟡 CDN libraries · ❌ · ❌                                                                                                                                                                   | ✅ · ✅ · ✅ · 🟡 Basic password, no identity login · ✅ · ✅ · ✅                                                                                                                                                | ✅ · 🟡 can serve static folder, no exporter · ❌ · ❌ · ❌ CDN only · ❌ · ✅                                                                                          | B-README:103–181; B-SERVER; C-SKILL:79–83; C `server.js`; A-SKILL                                                                         |
| **Agent integration**     | Cursor discovery · Claude/Codex · MCP · slash templates · approval gates                                                                      | ✅ · 🟡 compatible skill format · ✅ · ✅ 10 templates · 🟡 no universal outline gate                                                                                                                            | ✅ · ✅ upstream `.agents/skills` · ❌ · ❌ · ✅ outline and ship                                                                                                                                                 | ✅ · ✅ · ❌ · ❌ · 🟡 outline only for large/new topics, ship always                                                                                                   | A-MCP:47–79; A command files; B-SKILL:13–69; C-SKILL:15–27,41–55,79–83; C-LIVE                                                            |
| **Code-review uses**      | Diff review · plan review · recap · comparison · visual plan                                                                                  | ✅ · ✅ · ✅ · ✅ · ✅                                                                                                                                                                                           | 🟡 generic explainer only · 🟡 · 🟡 · 🟡 · 🟡                                                                                                                                                                     | 🟡 generic handmade page only for all five                                                                                                                              | A `commands/*.md`; B-SKILL; C-SKILL                                                                                                       |
| **Operations**            | Node · dependencies/size · license · security · upstream updates                                                                              | ❓ no engine declaration in installed skill; renderer works on Node 24 · source 1.2 MB, runtime deps not installed · ✅ MIT · ✅ MCP output jail; model execution opt-in · 🟡 manual replacement with SOURCE pin | ⚠ package 24.x vs README 22.9+ · 12 prod deps, installed `node_modules` 275 MB · ✅ MIT in package/SOURCE, no local LICENSE · ✅ helmet/CSP/output jail; public unless password set · ✅ `git pull upstream main` | ✅ Node ≥20 · Express 4 only, installed `node_modules` 22 MB · ❓ no LICENSE or license statement in zip/live page · ❌ no helmet/CSP/auth; public · 🟡 re-download zip | `footprints.txt`, `b-prod-deps.txt`; A-MCP:7–13; B `package.json`, B-README:15–20,166–174; C `starter/package.json`, `server.js`          |
| **Content governance**    | Confidentiality guard · Salesforce Id/internal-host detection · source staleness · inventory of old output                                    | ❌ · ❌ · ❌ · ❌                                                                                                                                                                                                | ❌ prose warning only · ❌ · ❌ · ✅ site index                                                                                                                                                                   | ❌ prose warning only · ❌ · ❌ · ✅ site index                                                                                                                         | B `references/research.md`:31–36; C `references/research.md`; validators contain no matching enforcement                                  |
| **Extensibility**         | Typed block/plugin hook · shared modules · content/code separation · fallback escape hatch                                                    | 🟡 custom tags require renderer code · ✅ kit modules · 🟡 per-page source · ✅ arbitrary HTML                                                                                                                   | ✅ stage/Mermaid parser/schema can grow · ✅ · ✅ `content/` separated · ✅ standalone pages                                                                                                                      | ❌ page code is bespoke · ✅ · 🟡 shared kit plus page JS · ✅ full HTML                                                                                                | A `kit/render.mjs`; B schema/parser/README:166–174; C-ANATOMY                                                                             |

## Commands run and results

| Command                                                                                       | Result                                                                                                                                                      |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git ls-remote https://github.com/nicobailon/visual-explainer.git HEAD`                       | Passed; `9d5f880…`, unchanged.                                                                                                                              |
| `git ls-remote https://git.soma.salesforce.com/lvenkatarajulu/explainers.git refs/heads/main` | Passed after full-network retry; `a472fd5…`, unchanged. The first sandboxed attempt received HTTP 403.                                                      |
| Download C zip and recursive diff                                                             | Passed; 41,492-byte download; corrected diff empty. The first diff compared the wrong directory level and was discarded.                                    |
| `node .../visual-explainer/kit/render.mjs .../a-smoke.src.html`                               | Passed; self-contained HTML written. Visual check, contact sheet, and `✗` browser checks **did not run** because `playwright-core` is not installed in A.   |
| `npm install` in `explainers/`                                                                | Passed on Node `v24.18.0`; 272 packages audited; npm reported 6 vulnerabilities (2 low, 2 moderate, 1 high, 1 critical).                                    |
| `npm test` in `explainers/`                                                                   | Passed: 22/22.                                                                                                                                              |
| `npm run validate` in `explainers/`                                                           | Passed: two valid explainers, zero problems. The IBX readout remains `draft: true` with `sources: []`.                                                      |
| `npm run check -- --quick` in `explainers/`                                                   | **Did not run checks.** Chromium and installed Chrome both aborted in the sandbox. No browser result is claimed.                                            |
| Requested B build to `../.agents/tmp/explainer-audit/b-static`                                | Failed by design: B enforces that `--out` stay inside `explainers/`. This is an output-jail conflict in the prompt, not a static-build defect.              |
| B build to `explainers/.audit-static`                                                         | Passed: one non-draft explainer and 109 vendor files for base `/x/`. Draft content was correctly omitted.                                                   |
| C `new-site.sh` and `npm install`; add Playwright                                             | Passed on Node `v24.18.0`; generated site works and server returned `/example`.                                                                             |
| C `check-page.mjs http://localhost:3127/example`                                              | **Did not run page checks.** Chromium failed with macOS Mach-port sandbox permission denial. No screenshots were produced and no browser result is claimed. |

The user must run these outside the agent sandbox to close the three browser gaps:

```bash
# A, after installing playwright-core in the visual-explainer checkout
node .cursor/skills/visual-explainer/kit/render.mjs .agents/tmp/explainer-audit/a-smoke.src.html

# B
cd explainers && npm run check -- --quick

# C (with the generated c-site server running)
cd .agents/tmp/explainer-audit/c-site
PORT=3127 npm start
# second terminal
cd .agents/tmp/explainer-audit/c-site
node ../../h360-skill/x/building-interactive-explainers/scripts/check-page.mjs \
  http://localhost:3127/example --out ../c-shots
```

## Starting-fact corrections

1. **B is not simply “no login.”** It has no identity-provider login, but `SITE_PASSWORD` implements HTTP Basic password protection. It remains public by default.
2. **B already launches Chromium with SwiftShader flags.** `check-pages.mjs` uses `--use-angle=swiftshader`, `--enable-unsafe-swiftshader`, and `--ignore-gpu-blocklist`; there is nothing to port from C for that capability.
3. **B uses Express 5.2.1, not Express 4.** C uses Express 4.21.2.
4. **B’s requested external build destination is intentionally rejected.** Static export works only to a child folder of the kit root.
5. **C’s archive license is unverified.** The prompt’s “MIT” label is not supported by the downloaded 18 files or the live “How it’s built” page.
6. **A rendered successfully but did not self-check visually.** No contact sheet or `✗` list was generated in this environment.

## Lineage: B versus C

**Finding: B is a conceptual successor/reimplementation, not a file-level continuation that can establish code provenance.**

Evidence:

- Both use the same conceptual module names—`site.js`, `story.js`, and `art.js`—and both center a step story around a visual stage.
- The implementations differ substantially: no compared file is identical. `git diff --no-index --numstat` reports:
  - `site.js`: 56 insertions / 70 deletions
  - `story.js`: 179 insertions / 118 deletions
  - `art.js`: 164 insertions / 7 deletions
- C’s `site.js` owns a hard-coded `SITE` registry, navigation, and the Service/Sales/Marketing picker. B’s `site.js` is only browser utilities; the server/content store owns indexing.
- C’s `story.js` owns the Run button and `traceLog`. B’s `story.js` owns responsive deck/pinned/stacked navigation and has no Try-it runner.
- C’s `scene.js` is an imperative page-builder API. B’s `render/scene3d.js` renders a declarative scene schema and implements a flat fallback.
- C’s `art.js` is a one-entry static map. B’s is a deterministic generated-SVG engine.

This supports design lineage at the idea level, but it does **not** clear C code for copying. C remains a separate, unlicensed source until its owner provides a license.

## Risks

1. **C license is blocking.** Do not copy C code, CSS, or markup. A clean-room implementation of observed ideas is still subject to legal review.
2. **Public-content exposure is immediate.** B and C are public by default. B’s Basic password is not enterprise login and does not work cleanly in Confluence embeds.
3. **Current B content appears unrelated and potentially internal.** It includes one upstream Data Cloud explainer plus 25 standalone Data Cloud pages in `content/pages/`; the home configuration names systems and production-scale figures. They should not ship with the IBX unified tool without explicit review.
4. **The local IBX readout has no sources.** It validates because `sources` is optional, but it contains precise roadmap and capacity figures. The unified validator should require sources or an explicit internal-source declaration.
5. **Node documentation conflicts.** B’s package enforces Node 24.x while its README says 22.9+. C says ≥20. A has no installed engine declaration.
6. **Dependency exposure.** B’s install reports one critical and one high vulnerability. The exact packages and exploitability need `npm audit` review before publishing.
7. **Browser checks are unverified here.** A, B, and C all missed their browser-dependent checks due missing A dependencies or sandboxed Chromium. Static/source inspection is not a substitute.
8. **No tool enforces confidentiality or staleness.** All three rely on prose. None rejects a Salesforce Id, internal hostname, provider/member data, or an old `checked` date.
9. **A artifacts are easy to lose.** There is no index of generated pages under `~/.agent/diagrams/`.
10. **A state-machine execution is trusted code.** Command-line mode can run imported repository code; MCP only blocks it unless `VISUAL_EXPLAINER_RUN_MODELS=1`. It is not a sandbox.
11. **Standalone B pages have a looser CSP.** `server/index.js` allows HTTPS and inline code for `content/pages/`, unlike the nonce-based CSP used by generated explainer pages.
