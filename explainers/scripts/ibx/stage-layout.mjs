// The IBX stage layout (public/kit/ibx/stage.css + stage.js) for page sources
// that opt in with <html data-layout="stage">.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STAGE_DIR = path.join(ROOT, "public/kit/ibx");
const STAGE_LAYOUT = /<html\b[^>]*\bdata-layout\s*=\s*["']stage["']/i;

// A source on <html data-layout="stage"> gets the IBX stage layout inlined
// before the kit renders it, so the renderer's own browser check sees it.
export function withStageLayout(html) {
  if (!STAGE_LAYOUT.test(html)) return html;
  const css = fs.readFileSync(path.join(STAGE_DIR, "stage.css"), "utf8");
  const js = fs
    .readFileSync(path.join(STAGE_DIR, "stage.js"), "utf8")
    .replace(/<\/script/gi, "<\\/script");
  return html
    .replace(/<\/head>/i, () => `<style data-ibx-stage>\n${css}</style>\n</head>`)
    .replace(/<\/body>(?![\s\S]*<\/body>)/i, () => `<script data-ibx-stage>\n${js}</script>\n</body>`);
}
