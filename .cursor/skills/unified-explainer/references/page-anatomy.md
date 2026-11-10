# Durable HTML page anatomy

Use the scaffold. Do not start from a blank file.

0. **Top bar:** keep the scaffold's `<header class="topbar">` unchanged — brand,
   breadcrumb, `data-crumb-level` placeholder, theme button, and the empty
   `data-explainer-menu` panel. `menu.js` fills the "All explainers" menu, the
   level chip, and the page color from `api/catalog.json`.
1. **Hero:** eyebrow, answer-first title, one-sentence outcome, and status chips.
   Wrap the key phrase of the title in `<span class="grad">` for the gradient
   highlight; use it once per page.
2. **Reference panel:** a `<details class="references">` whose summary reads
   `Reference material`; the kit adds the source count and toggle.
3. **Story:** overview, five to eight steps, and an optional Try-it final step.
4. **Visual stage:** one three.js scene, Mermaid diagram, flow, or chart per claim.
5. **Implications:** short cards for what the reader should do.
6. **Misconceptions:** optional “Three things people get wrong.”
7. **Footer:** identify all illustrative data.

## Metadata

The paired metadata file is authoritative for:

- title, slug, summary, order, updated date;
- draft and classification;
- audience variants;
- sources and checked dates;
- whether the page contains illustrative data;
- whether the page contains a simulation;
- catalog placement: `group` (menu and home section; default `Explainers`),
  `level` (`101` Introductory, `201` Intermediate, `301` Advanced), and an
  optional `color` (`#rrggbb`, at least 4.5:1 on the page background; omit it to
  get a checked palette color).

Markdown explainers take the same `group`, `level`, and `color` frontmatter, plus
`highlight`: a phrase of the title to render with the gradient.

## Try-it

- One or two picker groups.
- Every option changes a visible result.
- One declared combination must end badly.
- The trace works without WebGL.
- The checker must execute defaults and every option.

## Accessibility

- Use semantic headings, lists, buttons, and fieldsets.
- Give every visual an accessible name and a text fallback.
- Preserve keyboard navigation and reduced motion.
- Do not rely on hover or color alone.
