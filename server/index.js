/**
 * Samiran furniture store — Express server.
 *  - Server-side rendered pages with clean URLs (good for SEO)
 *  - Static assets from /public
 *  - JSON API under /api (Gemini proxy keeps the API key on the server)
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { config } from './config.js';
import { api } from './routes/api.js';
import { getCatalog, getCategory, getProduct, getStore } from './lib/data.js';
import { absUrl } from './lib/seo.js';
import { homePage } from './views/pages/home.js';
import { productsPage } from './views/pages/products.js';
import { productPage } from './views/pages/product.js';
import { categoriesPage, categoryPage } from './views/pages/categories.js';
import { assistantPage } from './views/pages/assistant.js';
import { aboutPage, contactPage, notFoundPage } from './views/pages/info.js';
import { cartPage, checkoutPage } from './views/pages/cart.js';
import { accountPage } from './views/pages/account.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? true : Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  /* Security headers (a small, dependency-free subset of what helmet sets). */
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', [
      "default-src 'self'",
      "script-src 'self' https://accounts.google.com/gsi/client",
      "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
      "img-src 'self' data: blob: https://*.googleusercontent.com",
      "font-src 'self'",
      "connect-src 'self' https://accounts.google.com/gsi/",
      'frame-src https://www.openstreetmap.org https://accounts.google.com/gsi/',
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '));
    next();
  });

  /* Remove trailing slashes: /products/ → /products (one canonical URL per page). */
  app.use((req, res, next) => {
    if (req.method === 'GET' && req.path.length > 1 && req.path.endsWith('/')) {
      const q = req.url.slice(req.path.length);
      return res.redirect(301, req.path.replace(/\/+$/, '') + q);
    }
    next();
  });

  /* Static files */
  const day = 24 * 60 * 60;
  app.use(express.static(config.publicDir, {
    index: false,
    setHeaders(res, filePath) {
      if (/\.(woff2|svg|jpe?g|png|webp|avif)$/.test(filePath)) res.setHeader('Cache-Control', `public, max-age=${7 * day}`);
      else res.setHeader('Cache-Control', 'no-cache');
    },
  }));
  // The filter module is shared verbatim between server and browser.
  app.get('/js/shared/filter.js', (req, res) => {
    res.type('application/javascript').sendFile(path.join(config.root, 'server/lib/filter.js'));
  });

  /* API */
  app.use('/api', express.json({ limit: '100kb' }), express.urlencoded({ extended: false, limit: '50kb' }), api);

  /* Pages */
  const html = (res, body, status = 200) => res.status(status).type('html').set('Cache-Control', 'no-cache').send(body);

  app.get('/', (req, res) => html(res, homePage()));
  app.get('/products', (req, res) => html(res, productsPage(req.query)));
  app.get('/products/:slug', (req, res, next) => {
    const product = getProduct(req.params.slug);
    return product ? html(res, productPage(product)) : next();
  });
  app.get('/categories', (req, res) => html(res, categoriesPage()));
  app.get('/categories/:slug', (req, res, next) => {
    const category = getCategory(req.params.slug);
    return category ? html(res, categoryPage(category)) : next();
  });
  app.get('/assistant', (req, res) => html(res, assistantPage(req.query)));
  app.get('/about', (req, res) => html(res, aboutPage()));
  app.get('/contact', (req, res) => html(res, contactPage(req.query)));
  app.get('/cart', (req, res) => html(res, cartPage()));
  app.get('/checkout', (req, res) => html(res, checkoutPage()));
  app.get('/account', (req, res) => html(res, accountPage()));

  /* SEO files */
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /cart\nDisallow: /checkout\n\nSitemap: ${absUrl('/sitemap.xml')}\n`);
  });
  app.get('/sitemap.xml', (req, res) => {
    const { categories, products } = getCatalog();
    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: '/', priority: '1.0', freq: 'weekly' },
      { loc: '/products', priority: '0.9', freq: 'daily' },
      { loc: '/categories', priority: '0.8', freq: 'weekly' },
      ...categories.map(c => ({ loc: `/categories/${c.slug}`, priority: '0.8', freq: 'weekly' })),
      ...products.map(p => ({ loc: `/products/${p.slug}`, priority: '0.7', freq: 'weekly', images: p.images })),
      { loc: '/assistant', priority: '0.6', freq: 'monthly' },
      { loc: '/about', priority: '0.5', freq: 'yearly' },
      { loc: '/contact', priority: '0.5', freq: 'yearly' },
    ];
    const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(u => `  <url>
    <loc>${xmlEsc(absUrl(u.loc))}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.priority}</priority>${(u.images || []).map(i => `
    <image:image><image:loc>${xmlEsc(absUrl(i))}</image:loc></image:image>`).join('')}
  </url>`).join('\n')}
</urlset>`);
  });
  app.get('/site.webmanifest', (req, res) => {
    const store = getStore();
    res.type('application/manifest+json').json({
      name: store.fullName, short_name: store.name, lang: 'fa', dir: 'rtl', start_url: '/',
      display: 'standalone', background_color: '#F6EFE4', theme_color: '#F6EFE4',
      icons: [{ src: '/images/logo.png', sizes: '512x512', type: 'image/png' }, { src: '/images/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    });
  });

  /* 404 */
  app.use((req, res) => {
    if (req.accepts(['html', 'json']) === 'json') return res.status(404).json({ error: 'پیدا نشد' });
    html(res, notFoundPage(), 404);
  });

  /* Errors */
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'حجم درخواست بیش از حد مجاز است.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'درخواست نامعتبر است.' });
    console.error('[server]', err);
    if (req.path.startsWith('/api/')) return res.status(500).json({ error: 'خطای سرور. لطفاً دوباره تلاش کنید.' });
    res.status(500).type('html').send('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>خطای سرور</title><body style="font-family:sans-serif;text-align:center;padding:4rem">متأسفیم، خطایی رخ داد. <a href="/">بازگشت به خانه</a></body></html>');
  });

  return app;
}

/* Start the server when run directly (not when imported by tests). */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`\n  سامیران آماده است → http://localhost:${config.port}`);
    console.log(`  دستیار هوشمند: ${config.openai.apiKey ? 'فعال ✔' : 'غیرفعال — OPENAI_API_KEY را در .env قرار دهید'}\n`);
  });
}
