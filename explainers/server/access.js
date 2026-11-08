import crypto from 'node:crypto';

// Every page, API route and kit asset passes through this middleware.
// With no SITE_PASSWORD it lets everything through. With one, it asks for
// it via the browser's built-in sign-in prompt (HTTP Basic, any username).
// To add real login later, authenticate here (e.g. Passport with an
// AUTH_PROVIDER setting). Embedded views can't show most providers' login
// pages, or the Basic prompt, inside a cross-site frame, so offer
// "sign in in a new tab".
const digest = (value) => crypto.createHash('sha256').update(value).digest();

export function createAccess({ password = '' } = {}) {
  if (!password) return (_req, _res, next) => next();
  const expected = digest(password);
  return (req, res, next) => {
    const [scheme, encoded = ''] = (req.get('authorization') ?? '').split(' ');
    if (scheme === 'Basic') {
      const decoded = Buffer.from(encoded, 'base64').toString('utf8');
      const given = decoded.slice(decoded.indexOf(':') + 1);
      if (crypto.timingSafeEqual(digest(given), expected)) return next();
    }
    res.set('WWW-Authenticate', 'Basic realm="Explainers", charset="UTF-8"');
    res.status(401).type('text').send('Sign in to view these explainers.');
  };
}
