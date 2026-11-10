import { Router } from 'express';
import { summarize } from '../content.js';
import { buildCatalog } from '../catalog.js';

export function apiRouter({ store, siteConfig }) {
  const router = Router();

  router.get('/config', (_req, res) => {
    res.json({ brand: siteConfig.brand, home: siteConfig.home, variants: siteConfig.variants });
  });

  router.get(['/explainers', '/explainers.json'], (_req, res) => {
    res.json(store.list().map(summarize));
  });

  router.get(['/catalog', '/catalog.json'], (_req, res) => {
    res.json(buildCatalog({ explainers: store.list(), pages: siteConfig.pages }));
  });

  router.get('/explainers/:slug', (req, res) => {
    const ex = store.get(req.params.slug);
    if (!ex) return res.status(404).json({ error: 'not_found' });
    const { file, ...publicFields } = ex;
    res.json(publicFields);
  });

  router.use((_req, res) => res.status(404).json({ error: 'not_found' }));
  return router;
}
