# Explainer Kit

Interactive, step-by-step explainers for any project. Each explainer is one Markdown file. The kit turns it into a page where every step has its own visual, either a 3D scene or a Mermaid diagram, that changes as the reader scrolls. The pages are served by a small Express app on Heroku and can be embedded in Confluence.

The kit is a template: copy it once per project, replace the content, and deploy.

- **Content as files.** Explainers live in `content/explainers/*.md`. A new explainer needs no code changes.
- **Written with your agent.** The bundled skill in `.agents/skills/project-explainer/` researches, writes, checks and (after you approve) ships explainers.
- **No build step.** Vanilla ES modules. three.js and Mermaid load from a CDN or from this app.
- **Light and dark themes** that follow the reader's system setting, with layouts for phone, tablet and desktop.
- **Embeddable.** `?embed=1` gives a compact view for an iframe, and `FRAME_ANCESTORS` controls which sites may frame it.
- **No login yet.** Every request passes through one middleware, so login can be added in one place later. Until then, everything on the site is public.

## Quick start

You need Node.js 22.9 or later.

```bash
npm install
npm run init        # set the name, tagline and accent colour; optionally remove the samples
npm run dev         # http://localhost:3000
```

`npm run init` asks a few questions. To skip them:

```bash
npm run init -- --name "Order Platform" --tagline "How orders flow" --accent "#0f766e" --yes
```

Add `--keep-samples` to keep the three sample explainers.

## Writing an explainer

The easiest way is to ask your agent: "Make an explainer on how order sync works, for new developers." The skill asks what it needs, researches the project, shows you an outline, writes the file, and checks it in a browser.

To write one yourself:

```bash
npm run new -- "How order sync works" --scene     # 3D scene
npm run new -- "Choosing a sync mode" --diagram   # Mermaid diagrams
```

A file looks like this:

````markdown
---
title: How order sync works
slug: order-sync
summary: How an order travels from the storefront to the warehouse.
scene:
  nodes:
    - { id: web, label: Storefront, pos: [-5, 0, 0], group: 1 }
    - { id: api, label: Order API, pos: [0, 0, 0], group: 2 }
    - { id: db, label: Orders DB, pos: [5, 0, 0], shape: cylinder, group: 3 }
  edges: [[web, api], [api, db]]
---

Who this is for and what it covers.

## The storefront sends the order {#send}

Plain-language explanation of this step.

```stage
focus: [web, api]
highlight: [api]
packets: [[web, api]]
```

## The API saves it {#save}

```stage
focus: [api, db]
highlight: [db]
```
````

Each `## ` heading is a step, and `{#id}` gives it a stable id for links. A `stage` block says what the 3D scene shows for that step. A `mermaid` block holds a 2D diagram. The full format, including variants (different examples for different readers), is in [`.agents/skills/project-explainer/references/content-format.md`](.agents/skills/project-explainer/references/content-format.md).

Then check it:

```bash
npm run validate                    # schema and reference checks
npm run check -- --only order-sync  # real browser, every step, screenshots in .check/
```

Add `draft: true` to the frontmatter to hide an explainer in production while you work on it.

## Writing an HTML page (visual-explainer style)

Standalone pages under "More pages" are long-form documents with hand-drawn figures, built with the visual-explainer kit in `../.cursor/skills/visual-explainer/`.

```bash
npm run new:page -- "How duplicate checks work" --slug duplicate-checks
# edit content/pages-src/duplicate-checks.src.html
npm run render:page -- duplicate-checks   # writes content/pages/duplicate-checks.html
npm run validate
```

- Edit only the `.src.html`; the rendered page in `content/pages/` is generated. `npm run render:page -- --all` re-renders every source.
- The paired `content/page-metadata/<slug>.json` has `"engine": "visual-explainer"`, and its `steps` list the `data-step` sections in page order.
- The renderer checks figure layout in a real browser and moves its contact sheets to `.check/render/<slug>/`. To run that check, install the renderer's browser driver once: `npm install --no-save --prefix ../.cursor/skills/visual-explainer playwright-core`.
- The server stamps its per-request CSP nonce on the page's inline kit script. Don't add other inline scripts or `onclick=` handlers; the CSP blocks them.
- Put spaces between SVG path commands (`M10 20 H80`); the confidentiality scanner reads long alphanumeric runs as Salesforce Ids.
- `--page-kit` (and `--simulation`) still scaffold the older scroll-stage layout.

The authoring contract is in `../.cursor/skills/unified-explainer/references/page-anatomy.md`.

## Configuration

### Site: `content/explainer.config.json`

| Field | What it does |
| --- | --- |
| `brand.name`, `brand.tagline` | Site name in the top bar, page titles and home page |
| `brand.accent` | Accent colour, any CSS colour. Light and dark shades are derived from it. |
| `brand.logo` | Optional image path, such as `/assets/logo.svg` (put the file in `content/assets/`). Without it, the initials are shown. |
| `brand.credit` | Footer text |
| `home.eyebrow`, `home.title`, `home.subtitle` | Home page heading |
| `variants` | Optional list of `{ id, label }` for the reader picker |
| `pages` | Optional list of `{ file, title, summary, eyebrow, icon }` for standalone HTML pages in `content/pages/`. They appear under "More pages" on the home page and are served as-is at `pages/<file>`. `icon` picks the card's topic icon: membership, transform, preferences, mail, identity, mapping, segment, database, contact, search, engagement, compare, fields, agent, household. |

### Environment

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3000` | Set by Heroku. |
| `NODE_ENV` | `development` | `production` turns off hot reload and hides drafts. |
| `FRAME_ANCESTORS` | empty | Space-separated origins allowed to show the site in an iframe, such as `https://customer.atlassian.net`. Empty means only the site itself. |
| `BASE_PATH` | `/` | Serve the site under a sub-path, such as `/explainers/`. |
| `SITE_PASSWORD` | empty | When set, visitors must enter this password (any username) before seeing anything. Stops Confluence embeds from working. |
| `ASSET_SOURCE` | `cdn` | `cdn` loads three.js and Mermaid from jsDelivr. `local` serves the same pinned versions from this app, for networks that block CDNs. |

For local development, copy `.env.example` to `.env` (`npm run init` does this for you).

## Hosting as a static site (GitHub Enterprise Pages)

`npm run build` exports the whole site as plain files, with three.js and Mermaid bundled, so any static host can serve it. Pass the URL path the site will live under:

```bash
npm run build -- --base /pages/<owner>/<repo>/ --out docs
git add docs && git commit -m "Build site" && git push
```

Then, in the repo's **Settings → Pages**, publish from the `main` branch, `/docs` folder. Rebuild and push after every content change.

The static site has no server, so a few features are off: the embed button and `?embed=1`, `?step=` links (use `#<step-id>` instead), `SITE_PASSWORD` (the host's own login protects it) and hot reload.

## Deploying to Heroku

```bash
heroku create my-explainers
heroku config:set NODE_ENV=production
heroku config:set SITE_PASSWORD="choose-a-password"   # optional, keeps it private
git push heroku main
```

Or use the Heroku button flow with `app.json`. The app has a health check at `/healthz`.

To change content later, commit and push again. Content is loaded when the app starts.

## Embedding in Confluence

1. **Allow the site.** Set `FRAME_ANCESTORS` to the customer's Confluence address. Include `https://`, and use spaces to separate more than one:

   ```bash
   heroku config:set FRAME_ANCESTORS="https://customer.atlassian.net"
   ```

2. **Copy the link.** On any explainer, choose **Copy embed link** in the top bar. You get a link ending in `?embed=1` and ready-made iframe code. Tick **Start at the current step** to open on the step you're looking at.

3. **Add it to the page.**
   - **Confluence Cloud:** while editing, type `/iframe`, choose the **iFrame** macro, paste the link, and set the height to about 640 pixels.
   - **Confluence Data Center:** use the **HTML** macro with the iframe code. It's turned off by default, so a Confluence administrator has to turn it on first (under **Manage apps**, in the system app *Confluence HTML Macros*). Some sites use a Marketplace iframe app instead. The built-in Widget Connector only supports a fixed list of services and can't show an explainer.

4. **If embedding isn't possible,** paste the full-page link with a screenshot of the first step. Embedded pages also show an **Open full page** link.

A blank frame almost always means the Confluence address isn't in `FRAME_ANCESTORS`, or doesn't match exactly.

The embedded page sends `{ type: "explainer-kit:resize", slug, step, height }` to the parent window with `postMessage`, for hosts that want to resize the frame.

## Reusing the kit for another project

1. Create a new repo from this one ("Use this template" on GitHub, or clone it).
2. Run `npm run init`, then write explainers.
3. Deploy to a new Heroku app.

The kit code (`server/`, `public/kit/`, `schema/`, `scripts/`, `.agents/`) is kept apart from your project's `content/`. To pull in later kit improvements:

```bash
git remote add upstream <url of the kit repo>
git pull upstream main
```

Conflicts are rare because kit updates don't touch `content/`. If the samples changed upstream and you deleted them, keep your deletion.

## Adding login later

All pages, API routes and assets pass through the middleware from `createAccess` in `server/access.js`. Without `SITE_PASSWORD` it lets everything through. With it, the browser asks for the password (any username works). `/healthz` always stays open. Basic sign-in doesn't work inside a Confluence iframe, so turn it off or replace it before embedding. To add real login, check the session there and redirect or return 401 when there isn't one. For example, use Passport with your identity provider and keep the provider choice in an environment variable.

Most identity providers refuse to show their sign-in page inside an iframe. For embedded views, show a "Sign in" button that opens a new tab.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local server with reload on changes |
| `npm start` | Production server |
| `npm run init` | Set the brand and reset the sample content |
| `npm run new -- "Title" [--scene \| --diagram] [--slug x]` | New explainer from a template |
| `npm run new:page -- "Title" [--slug x] [--page-kit \| --simulation]` | New standalone HTML page (visual-explainer source by default) |
| `npm run render:page -- <slug> \| --all [--no-check]` | Render `content/pages-src/*.src.html` into `content/pages/` |
| `npm run validate` | Check every explainer against the schema |
| `npm run check` | Browser check: every step of every explainer at phone, tablet and desktop sizes in both themes, accessibility (axe), layout, and the embed view. Screenshots and `report.json` go to `.check/`. Options: `--only <slug>`, `--quick`, `--cdn`. |
| `npm test` | Unit tests for the parser, server headers and colour contrast |

`npm run check` needs a browser. It uses Playwright's Chromium if you've run `npx playwright install chromium`, and otherwise your installed Google Chrome.

## Project structure

```
content/
  explainer.config.json   site name, colour, home text, variants
  explainers/*.md         one file per explainer
  assets/                 images and cover art (frontmatter `cover`), served at /assets
  pages/                  standalone HTML pages listed in the config's "pages"
server/
  index.js                Express app, security headers, routes
  access.js               optional site password; where login goes later
  content.js              Markdown parser, validation, content cache
  render.js               server-side HTML for every page
public/kit/               browser code and styles (no build step)
  tokens.css, theme.css, layout.css
  story.js                steps, scrolling, deck mode, deep links
  viewer.js               wires the story to the stage
  render/scene3d.js       three.js stage
  render/mermaid.js       Mermaid diagrams and the 3D fallback
schema/explainer.schema.json
scripts/                  init, new, validate, check-pages
tests/                    node:test unit tests
.agents/skills/project-explainer/   agent skill and references
```

## Browser support

Current Chrome, Edge, Firefox and Safari. Devices without WebGL 2 get the same steps as flat diagrams. Reduced-motion settings are respected.

## License

MIT
