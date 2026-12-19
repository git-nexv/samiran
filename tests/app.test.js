/**
 * End-to-end tests for pages, SEO files and the API.
 * Gemini is replaced by a small local mock server, so no real API key or internet is needed.
 * Run with: npm test
 */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/* ---------- mock Gemini ---------- */
const PNG_1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const calls = [];
const mock = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => {
    const json = JSON.parse(body || '{}');
    calls.push({ url: req.url, key: req.headers['x-goog-api-key'], body: json });
    res.setHeader('Content-Type', 'application/json');
    if (req.url.includes('image')) {
      return res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'done' }, { inlineData: { mimeType: 'image/png', data: PNG_1x1 } }] } }] }));
    }
    return res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'سلام! **مبل سه‌نفره آرام** گزینه خوبی است.' }] } }] }));
  });
});

let server, base, tmp, config;

before(async () => {
  await new Promise(r => mock.listen(0, '127.0.0.1', r));
  tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'samiran-test-'));
  Object.assign(process.env, {
    GEMINI_API_KEY: 'test-key',
    GEMINI_API_BASE: `http://127.0.0.1:${mock.address().port}/v1beta`,
    RECORDS_DIR: tmp,
    SITE_URL: 'https://example.test',
    FORM_RATE_LIMIT: '100',
    AI_RATE_LIMIT: '100',
  });
  ({ config } = await import('../server/config.js'));
  const { createApp } = await import('../server/index.js');
  server = createApp().listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  mock.close();
  await fs.rm(tmp, { recursive: true, force: true });
});

const get = (p, headers = {}) => fetch(base + p, { redirect: 'manual', headers });
const postJson = (p, body) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/* ---------- pages & SEO ---------- */
const PAGES = ['/', '/products', '/products/sofa-aram-3-seater', '/categories', '/categories/beds', '/assistant', '/about', '/contact', '/cart', '/checkout'];

describe('pages', () => {
  test('all pages return 200 with RTL Persian markup', async () => {
    for (const p of PAGES) {
      const res = await get(p);
      assert.equal(res.status, 200, p);
      const html = await res.text();
      assert.match(html, /<html lang="fa" dir="rtl">/, p);
      assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `exactly one h1 on ${p}`);
      assert.ok(!/<img(?![^>]*\balt=)[^>]*>/.test(html), `every img has alt on ${p}`);
    }
  });

  test('titles, descriptions and canonicals are unique', async () => {
    const titles = new Set(), descs = new Set(), canon = new Set();
    for (const p of PAGES) {
      const html = await (await get(p)).text();
      titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
      descs.add(html.match(/<meta name="description" content="(.*?)">/)[1]);
      canon.add(html.match(/<link rel="canonical" href="(.*?)">/)[1]);
      assert.match(html, /<meta property="og:title"/);
      assert.match(html, /<meta property="og:image" content="https:\/\/example\.test\//);
    }
    assert.equal(titles.size, PAGES.length);
    assert.equal(descs.size, PAGES.length);
    assert.equal(canon.size, PAGES.length);
  });

  test('product page has Product + BreadcrumbList + Organization schema', async () => {
    const html = await (await get('/products/sofa-aram-3-seater')).text();
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
    const types = blocks.map(b => b['@type']);
    assert.ok(types.includes('Product'));
    assert.ok(types.includes('BreadcrumbList'));
    assert.ok(types.includes('FurnitureStore'));
    const product = blocks.find(b => b['@type'] === 'Product');
    assert.equal(product.offers.priceCurrency, 'IRR');
  });

  test('no inline executable scripts (CSP-safe) and API key never in HTML', async () => {
    for (const p of PAGES) {
      const html = await (await get(p)).text();
      const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)].map(m => m[1]);
      assert.ok(inline.every(a => /type="application\/(ld\+)?json"/.test(a)), `inline script on ${p}`);
      assert.ok(!html.includes('test-key'), `key leaked on ${p}`);
    }
  });

  test('server-side filtering works without JavaScript', async () => {
    const html = await (await get('/products?q=%D8%AA%D8%AE%D8%AA')).text(); // q=تخت
    const visible = [...html.matchAll(/<article class="product-card[^"]*" data-product-card data-slug="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(visible.sort(), ['bed-roya-double', 'bed-shabnam-wooden']);
    assert.match(html, /<meta name="robots" content="noindex, follow">/);
  });

  test('404, trailing slash redirect, robots and sitemap', async () => {
    assert.equal((await get('/nope')).status, 404);
    assert.equal((await get('/products/not-a-product')).status, 404);
    const r = await get('/products/');
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('location'), '/products');
    const robots = await (await get('/robots.txt')).text();
    assert.match(robots, /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
    const sm = await (await get('/sitemap.xml')).text();
    assert.ok(sm.includes('<loc>https://example.test/products/bed-roya-double</loc>'));
    assert.equal((sm.match(/<url>/g) || []).length, 3 + 6 + 12 + 3);
  });

  test('security headers are set', async () => {
    const res = await get('/');
    assert.match(res.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
  });
});

/* ---------- API ---------- */
describe('api', () => {
  test('health and public catalog', async () => {
    assert.deepEqual(await (await get('/api/health')).json(), { ok: true, ai: true });
    const cat = await (await get('/api/catalog')).json();
    assert.equal(cat.categories.length, 6);
    assert.equal(cat.products.length, 12);
  });

  test('chat proxies to Gemini with the key in a header and the store system prompt', async () => {
    calls.length = 0;
    const res = await postJson('/api/chat', { messages: [{ role: 'model', text: 'hi' }, { role: 'user', text: 'یک مبل می‌خواهم' }] });
    assert.equal(res.status, 200);
    assert.match((await res.json()).reply, /مبل سه‌نفره آرام/);
    assert.equal(calls[0].key, 'test-key');
    assert.equal(calls[0].body.contents[0].role, 'user', 'leading model turn dropped');
    assert.match(calls[0].body.systemInstruction.parts[0].text, /مبل سه‌نفره آرام/);
  });

  test('chat validation', async () => {
    assert.equal((await postJson('/api/chat', {})).status, 400);
    assert.equal((await postJson('/api/chat', { messages: [{ role: 'user', text: '   ' }] })).status, 400);
  });

  test('chat returns 503 with a Persian message when the key is missing', async () => {
    const saved = config.gemini.apiKey;
    config.gemini.apiKey = '';
    try {
      const res = await postJson('/api/chat', { messages: [{ role: 'user', text: 'سلام' }] });
      assert.equal(res.status, 503);
      assert.match((await res.json()).error, /راه‌اندازی نشده/);
    } finally {
      config.gemini.apiKey = saved;
    }
  });

  const photoForm = (buf, type = 'image/png', name = 'room.png', product = 'sofa-aram-3-seater') => {
    const fd = new FormData();
    fd.append('photo', new Blob([buf], { type }), name);
    fd.append('product', product);
    fd.append('color', 'کرم');
    fd.append('position', 'wall');
    return fd;
  };
  const png = Buffer.from(PNG_1x1, 'base64');

  test('try-on returns a generated image', async () => {
    calls.length = 0;
    const res = await fetch(base + '/api/try-on', { method: 'POST', body: photoForm(png) });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.match(data.image, /^data:image\/png;base64,/);
    assert.equal(data.product.slug, 'sofa-aram-3-seater');
    const parts = calls[0].body.contents[0].parts;
    assert.ok(parts[1].inlineData, 'room photo sent');
    assert.match(parts[0].text, /against the back wall|wall/i);
  });

  test('try-on rejects missing file, wrong type, fake image, unknown product and big files', async () => {
    const noFile = new FormData();
    noFile.append('product', 'sofa-aram-3-seater');
    assert.equal((await fetch(base + '/api/try-on', { method: 'POST', body: noFile })).status, 400);
    assert.equal((await fetch(base + '/api/try-on', { method: 'POST', body: photoForm(Buffer.from('hello'), 'text/plain', 'a.txt') })).status, 415);
    assert.equal((await fetch(base + '/api/try-on', { method: 'POST', body: photoForm(Buffer.from('not really a png file'), 'image/png') })).status, 415);
    assert.equal((await fetch(base + '/api/try-on', { method: 'POST', body: photoForm(png, 'image/png', 'r.png', 'nope') })).status, 400);
    const big = Buffer.concat([png, Buffer.alloc(config.upload.maxBytes + 10)]);
    assert.equal((await fetch(base + '/api/try-on', { method: 'POST', body: photoForm(big) })).status, 413);
  });

  test('contact form validates and saves', async () => {
    const bad = await postJson('/api/contact', { name: 'a', phone: '123', message: '' });
    assert.equal(bad.status, 422);
    assert.deepEqual(Object.keys((await bad.json()).errors).sort(), ['message', 'name', 'phone']);
    const good = await postJson('/api/contact', { name: 'مریم', phone: '۰۹۱۲۱۲۳۴۵۶۷', message: 'سلام، قیمت تخت رویا؟' });
    assert.equal(good.status, 200);
    const files = await fs.readdir(path.join(tmp, 'messages'));
    assert.equal(files.length, 1);
    const saved = JSON.parse(await fs.readFile(path.join(tmp, 'messages', files[0]), 'utf8'));
    assert.equal(saved.phone, '09121234567');
  });

  test('contact form works without JavaScript (urlencoded → redirect)', async () => {
    const res = await fetch(base + '/api/contact', {
      method: 'POST', redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ name: 'رضا', phone: '09351234567', message: 'پیام آزمایشی' }),
    });
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/contact?sent=1');
  });

  test('orders: server recalculates prices, rejects out-of-stock and invalid data', async () => {
    const customer = { name: 'علی', phone: '09121234567', city: 'تهران', address: 'خیابان نمونه، پلاک ۱۲', payment: 'cod' };
    const res = await postJson('/api/orders', { items: [{ slug: 'sofa-aram-3-seater', qty: 2, price: 1 }], customer });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.match(data.orderId, /^SM-\d{6}-[0-9A-F]{4}$/);
    const catalog = await (await get('/api/catalog')).json();
    const price = catalog.products.find(p => p.slug === 'sofa-aram-3-seater').price;
    assert.equal(data.total, price * 2, 'free shipping above threshold, browser price ignored');

    assert.equal((await postJson('/api/orders', { items: [{ slug: 'tv-stand-dena', qty: 1 }], customer })).status, 409);
    assert.equal((await postJson('/api/orders', { items: [], customer })).status, 400);
    assert.equal((await postJson('/api/orders', { items: [{ slug: 'sofa-aram-3-seater' }], customer: { ...customer, phone: '12' } })).status, 422);
  });

  test('unknown API route returns JSON 404; malformed JSON returns 400', async () => {
    const r = await get('/api/nope');
    assert.equal(r.status, 404);
    assert.ok((await r.json()).error);
    const bad = await fetch(base + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
    assert.equal(bad.status, 400);
  });
});
