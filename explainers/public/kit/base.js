// The site can live under a sub-path (e.g. /pages/me/explainers/). The server
// or static build writes it into <meta name="ek-base">; it always ends in "/".
export const BASE = document.querySelector('meta[name="ek-base"]')?.content || '/';

export const explainerPath = (slug) => `${BASE}e/${encodeURIComponent(slug)}/`;
