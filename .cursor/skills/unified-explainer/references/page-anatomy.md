# Durable HTML page anatomy

Published pages use the **visual-explainer engine**: hand-drawn figures,
rendered once and served by the Explainer Kit. Two layouts:

- **`stage`** (`<html data-layout="stage">`): the default for a feature or
  requirement explained to a business reader. A full-width hero and a sticky
  figure beside the story. The reference page is
  `explainers/content/pages-src/practice-location-duplicate-check.src.html`;
  match its structure and density.
- **`document`** (no `data-layout`): one long column, for references and
  technical reviews.

## Files

| File | Role |
|---|---|
| `content/pages-src/<slug>.src.html` | The source you edit (visual-explainer page source) |
| `content/pages/<slug>.html` | The rendered page the site serves; never edit by hand |
| `content/page-metadata/<slug>.json` | Metadata; must include `"engine": "visual-explainer"` |

Scaffold with `npm run new:page -- "Title" --slug <slug> --feature [--reader <reader>]`
(stage layout and the feature story) or without `--feature` (document layout), then edit the source
and run `npm run render:page -- <slug>`. Fix every ✗ the renderer reports with
small edits to the source, then re-render. The renderer moves its contact sheets
to `.check/render/<slug>/`; look at them once.

Before writing, read `.cursor/skills/visual-explainer/SKILL.md`,
`references/style-guide.md` and `references/kit.md` (and `diagrams.md` for
hand-drawn SVG). Do not read the kit's CSS or JS.

## Page structure

1. `<html lang="en" data-register="blueprint">` and
   `<link rel="stylesheet" href="kit.css" data-ve-kit>` in `<head>`.
2. **Section nav:** `<nav class="ve-toc">` with one link per step section.
3. **Header:** a `<p class="meta"><a href="../">← All IBX explainers</a></p>`
   back link, eyebrow, answer-first `<h1>` (one `.num` highlight), a lead with
   the key claim in `<b>`, and a meta line with status and checked date.
4. **Overview figure** and an optional `.kpis` strip right after the header.
5. **Steps:** five to eight `<section id="<step>" data-step="<step>">` blocks,
   each with a `.ve-label caps` kicker, a claim `<h2>`, and one figure per claim:
   hand-drawn `.ve-svg`, `.cases` small multiples with `.ve-mini`, `<ve-flow>`
   steppers with a `.ve-player`, `.ve-table`, chips, or `<ve-ask>` decisions.
6. **Sources:** `<section class="sources">` with repository paths and checked
   dates, and a sentence naming all illustrative data.

## Stage layout

`scripts/ibx/render-page.mjs` inlines `public/kit/ibx/stage.css` and `stage.js`
for a `data-layout="stage"` source. Do not copy them into the page.

1. **Hero:** `<header class="hero">` holding
   - `.hero-top`: back link, eyebrow, and an `<h1>` that spans the width in at
     most two lines at 1440 px, with one `.num` highlight;
   - `.hero-body`: the `.lead` (≤ 70ch), a `.status` line with a status chip
     and dated prerequisites, and a collapsed
     `<details class="sources-summary">` with one `<li>` per metadata source;
   - `<ul class="parts">`: 2–4 `<li data-tone="1–4"><b>Part</b><span>what it does</span></li>`.
2. **Story:** `<div class="story">` with
   - `.story-stage`: one `<figure>` drawn about 600 units wide. Mark each part
     `data-part="<key>"` and give it the same `data-tone` as its parts chip;
   - `.story-steps`: three to six `<section data-step data-focus="<keys>">`.
     Each has a `.ve-label caps kicker` reading `NN · Part`, a business-claim
     `<h2>`, and short copy. The step in view lights the parts its
     `data-focus` names.
   - Below 1180 px the figure sits above the steps at natural size.
3. **Below the story, full width:** remaining steps (small multiples, tables,
   `<ve-ask>` decisions), then `<ol class="remember">`, then
   `<details class="appendix">`, then `<section class="sources">`.
4. Big-picture rows use `<ul class="rows">` with
   `<li data-tone><b>Part</b><span>plain role</span></li>`.

Tones 1–4 map to info, ok, warn, and accent. Keep risk for the bad path. Never
use colour alone: each tone also has its part's name.

## Metadata rules

- `steps` must list the `data-step` values in page order.
- A business page records `reader`, `layout`, `remember` (3–6 items, equal to the
  `.remember` list), and `businessReviewer`. Add `businessReviewed` (a date) only
  after that person has reviewed the page.
- Keep `draft: true` and `classification: internal` until publication is approved.
- If `illustrative` is true, the page text must contain the word “illustrative”.
- A simulation page keeps a `data-run` control and a `data-outcome="bad"`
  declaration so the validator can find its bad path.

## Gotchas

- The confidentiality scanner reads 15–18 character alphanumeric runs as
  Salesforce Ids. Put spaces between SVG path commands (`M640 190 H680 V265`,
  not `M640 190H680V265`).
- The site's CSP allows only nonce-stamped inline scripts; the server stamps the
  kit's script for `engine: visual-explainer` pages. Never add inline event
  handlers (`onclick=`) — they stay blocked.
- Link other pages relatively (`practice-location-change-history.html`), and the
  home page as `../`.

## Accessibility

- Every figure gets an `aria-label` that states its claim and a `figcaption`.
- Use semantic headings, lists, buttons and tables.
- Do not rely on colour alone; pair colour with text or line style.
