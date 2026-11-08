# IBX Explainers

Tools for building scroll-driven explainer pages for IBX work.

| Path | What it is |
|---|---|
| `explainers/` | The Explainer Kit: an Express 5 site that hosts Markdown and HTML explainers, with validation, confidentiality checks, browser checks, and a static export. See `explainers/README.md`. |
| `.cursor/skills/unified-explainer/` | The Cursor skill that routes an explainer request to the right engine and writes the page. |
| `requirements/Explainers/` | The audit, gap analysis, and design behind the kit and the skill. |
| `requirements/Unified_Explainer_Audit_And_Build_Prompt.md` | The prompt that started the work. |

## Quick start

```bash
cd explainers
npm ci
npm run dev        # http://localhost:3000
npm run validate   # metadata, freshness, and confidentiality checks
npm test           # unit tests
npm run check      # browser checks (Playwright); see below
```

Inside Cursor, Playwright looks for browsers in a sandbox cache. Point it at the real cache before
running browser checks:

```bash
PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright" npm run check
```

## Notes

- The skill's `quick` route delegates to the `visual-explainer` skill, which is not in this repo.
- Both explainers in `explainers/content/` are drafts. Drafts are left out of production and static builds.
- `npm run build:pages` writes a static site to `explainers/docs/`, which is gitignored.
