import { catalogEntry, sortCatalog } from '../public/kit/catalog.js';

// Hrefs are relative to the site base so the static build and sub-path
// hosting resolve them the same way.
export function buildCatalog({ explainers, pages }) {
  return sortCatalog([
    ...explainers.map((ex) => catalogEntry({
      key: ex.slug, title: ex.title, href: `e/${ex.slug}/`,
      group: ex.group, level: ex.level, color: ex.color, order: ex.order,
    })),
    ...pages.map((page) => catalogEntry({
      key: page.slug ?? page.file, title: page.title, href: `pages/${page.file}`,
      group: page.group, level: page.level, color: page.color, order: page.order,
    })),
  ]);
}
