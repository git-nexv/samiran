/**
 * JSON API: catalog, AI chat, AI try-on (image), contact form and demo orders.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { config } from '../config.js';
import { getCatalog, getStore, getPublicCatalog, getProduct, getCategory } from '../lib/data.js';
import { rateLimit } from '../lib/rateLimit.js';
import { chat, generateRoomImage, AiError, isAiConfigured } from '../lib/ai.js';
import { buildChatSystemPrompt, buildTryOnPrompt } from '../lib/prompts.js';
import { sessionSub, getUser, saveUser, setSession, clearSession, verifyGoogleToken, AuthError } from '../lib/auth.js';
import { cleanText, isIranMobile, normalizePhone, sniffImageType, toLatinDigits } from '../lib/validate.js';

export const api = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.aiRateLimit,
  message: 'تعداد درخواست‌های شما به دستیار زیاد بوده است. لطفاً چند دقیقه دیگر دوباره امتحان کنید.',
});
const tryOnDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: config.tryOnDailyLimit,
  refundOnError: true, // failed attempts don't use up the daily quota
  message: `سهمیه امروز شما برای ساخت تصویر (${config.tryOnDailyLimit.toLocaleString('fa-IR')} تصویر در روز) تمام شده است. لطفاً فردا دوباره امتحان کنید یا برای مشاوره با فروشگاه تماس بگیرید.`,
});
const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.formRateLimit,
  message: 'تعداد ارسال‌ها زیاد بوده است. لطفاً کمی بعد دوباره تلاش کنید.',
});

const upload = multer({
  storage: multer.memoryStorage(), // never written to disk
  limits: { fileSize: config.upload.maxBytes, files: 1, fields: 10 },
  fileFilter: (req, file, cb) => {
    if (config.upload.allowedTypes.includes(file.mimetype)) return cb(null, true);
    const err = new Error('BAD_TYPE');
    err.code = 'BAD_TYPE';
    cb(err);
  },
});

const sendAiError = (res, err) => {
  if (err instanceof AiError) {
    if (err.detail) console.warn('[ai]', err.status, err.detail);
    return res.status(err.status).json({ error: err.message });
  }
  console.error('[ai] unexpected', err);
  return res.status(500).json({ error: 'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.' });
};

/* ---------- health & catalog ---------- */
api.get('/health', (req, res) => res.json({ ok: true, ai: isAiConfigured() }));
api.get('/catalog', (req, res) => res.json(getPublicCatalog()));

/* ---------- AI chat ---------- */
api.post('/chat', aiLimiter, async (req, res) => {
  const raw = Array.isArray(req.body?.messages) ? req.body.messages.slice(-20) : null;
  if (!raw || !raw.length) return res.status(400).json({ error: 'پیامی ارسال نشده است.' });

  // Normalise: valid roles only, trimmed text, merge consecutive same-role turns, start with a user turn.
  const messages = [];
  for (const m of raw) {
    const role = m?.role === 'model' ? 'model' : m?.role === 'user' ? 'user' : null;
    const text = cleanText(m?.text, 1000);
    if (!role || !text) continue;
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.text += '\n' + text;
    else messages.push({ role, text });
  }
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'لطفاً پیام خود را بنویسید.' });
  }

  try {
    const reply = await chat(buildChatSystemPrompt(getStore(), getCatalog()), messages);
    res.json({ reply });
  } catch (err) {
    sendAiError(res, err);
  }
});

/* ---------- AI try-on: place a product into the customer's room photo ---------- */
async function appendReference(images, item) {
  for (const src of item.images) {
    if (!/\.(jpe?g|png|webp)$/i.test(src)) continue;
    const abs = path.resolve(config.publicDir, '.' + (src.startsWith('/') ? src : '/' + src));
    if (!abs.startsWith(config.publicDir + path.sep)) continue;
    try {
      const data = await fs.readFile(abs);
      const mimeType = sniffImageType(data);
      if (!mimeType) continue;
      images.push({ mimeType, data });
      return true;
    } catch { /* Try the next catalog photo. */ }
  }
  return false;
}

api.post('/try-on', aiLimiter, tryOnDailyLimiter, (req, res) => {
  upload.single('photo')(req, res, async (uploadErr) => {
    const maxMb = Math.round(config.upload.maxBytes / 1024 / 1024);
    if (uploadErr) {
      if (uploadErr.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `حجم عکس بیشتر از ${maxMb.toLocaleString('fa-IR')} مگابایت است. لطفاً عکس کوچک‌تری انتخاب کنید.` });
      if (uploadErr.code === 'BAD_TYPE') return res.status(415).json({ error: 'فقط عکس با فرمت JPG، PNG یا WebP پذیرفته می‌شود.' });
      return res.status(400).json({ error: 'بارگذاری عکس ناموفق بود. لطفاً دوباره تلاش کنید.' });
    }
    if (!req.file) return res.status(400).json({ error: 'لطفاً ابتدا عکس اتاق خود را انتخاب کنید.' });

    const realType = sniffImageType(req.file.buffer);
    if (!realType) return res.status(415).json({ error: 'فایل انتخاب‌شده یک عکس معتبر JPG، PNG یا WebP نیست.' });

    const product = getProduct(String(req.body.product || ''));
    if (!product) return res.status(400).json({ error: 'محصول انتخاب‌شده پیدا نشد. لطفاً یک محصول از فهرست انتخاب کنید.' });
    const color = product.colors.find(c => c.name === req.body.color) || product.colors[0] || null;
    const position = String(req.body.position || 'auto');
    const notes = cleanText(req.body.notes, 300);

    // Send the product photo as a visual reference when it is a raster image the model can read.
    const images = [{ mimeType: realType, data: req.file.buffer }];
    const cushion = req.body.cushion ? getProduct(String(req.body.cushion)) : null;
    if (req.body.cushion && (cushion?.category !== 'cushions' || !['sofa-beds', 'sectionals', 'lounge'].includes(product.category))) {
      return res.status(400).json({ error: 'برای مبل یک کوسن از فهرست انتخاب کنید.' });
    }
    const hasProductImage = await appendReference(images, product);
    const hasCushionImage = cushion && await appendReference(images, cushion);

    try {
      const prompt = buildTryOnPrompt({
        product,
        categoryName: getCategory(product.category)?.name || '',
        color, position, notes,
        hasProductImage, cushion, hasCushionImage,
      });
      const out = await generateRoomImage(prompt, images);
      res.json({
        image: `data:${out.mimeType};base64,${out.base64}`,
        product: { slug: product.slug, name: product.name },
        color: color?.name || null,
        limit: config.tryOnDailyLimit,
        remaining: res.locals.rateLimitRemaining,
      });
    } catch (err) {
      sendAiError(res, err);
    }
  });
});

/* ---------- Contact form ---------- */
async function saveRecord(dir, record) {
  const folder = path.join(config.recordsDir, dir);
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, `${record.id}.json`), JSON.stringify(record, null, 2));
}

api.post('/contact', formLimiter, async (req, res) => {
  const wantsHtml = req.is('application/x-www-form-urlencoded');
  const b = req.body || {};
  if (b.website) return wantsHtml ? res.redirect(303, '/contact?sent=1') : res.json({ ok: true }); // honeypot
  const data = {
    name: cleanText(b.name, 80),
    phone: normalizePhone(b.phone),
    subject: cleanText(b.subject, 60),
    message: cleanText(b.message, 2000),
  };
  const errors = {};
  if (data.name.length < 2) errors.name = 'نام را کامل وارد کنید.';
  if (!isIranMobile(data.phone)) errors.phone = 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).';
  if (data.message.length < 5) errors.message = 'متن پیام خیلی کوتاه است.';
  if (Object.keys(errors).length) {
    return wantsHtml ? res.redirect(303, '/contact?error=1') : res.status(422).json({ error: 'لطفاً خطاهای فرم را برطرف کنید.', errors });
  }
  const id = `MSG-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  try {
    await saveRecord('messages', { id, createdAt: new Date().toISOString(), ...data });
  } catch (err) {
    console.error('[contact] save failed', err);
    return res.status(500).json({ error: 'ذخیره پیام ناموفق بود. لطفاً تماس بگیرید.' });
  }
  wantsHtml ? res.redirect(303, '/contact?sent=1') : res.json({ ok: true, message: 'پیام شما دریافت شد. به‌زودی با شما تماس می‌گیریم.' });
});

/* ---------- Demo orders (no payment gateway yet) ---------- */
api.post('/orders', formLimiter, async (req, res) => {
  const store = getStore();
  const b = req.body || {};
  const c = b.customer || {};
  const customer = {
    name: cleanText(c.name, 80),
    phone: normalizePhone(c.phone),
    city: cleanText(c.city, 40),
    postalCode: toLatinDigits(cleanText(c.postalCode, 10)),
    address: cleanText(c.address, 400),
    notes: cleanText(c.notes, 500),
    payment: c.payment ?? 'support',
    email: cleanText(c.email, 254),
  };
  const errors = {};
  if (customer.payment !== 'support') errors.payment = 'روش پرداخت معتبر نیست.';
  if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) errors.email = 'ایمیل معتبر نیست.';
  if (customer.name.length < 2) errors.name = 'نام را کامل وارد کنید.';
  if (!isIranMobile(customer.phone)) errors.phone = 'شماره موبایل معتبر نیست.';
  if (customer.city.length < 2) errors.city = 'شهر را وارد کنید.';
  if (customer.address.length < 10) errors.address = 'نشانی را کامل‌تر بنویسید.';
  if (customer.postalCode && !/^\d{10}$/.test(customer.postalCode)) errors.postalCode = 'کد پستی باید ۱۰ رقم باشد.';
  if (Object.keys(errors).length) return res.status(422).json({ error: 'لطفاً خطاهای فرم را برطرف کنید.', errors });

  // Prices are always recalculated on the server — never trust prices sent by the browser.
  const items = [];
  for (const it of (Array.isArray(b.items) ? b.items.slice(0, 50) : [])) {
    const p = getProduct(String(it?.slug || ''));
    const qty = Math.min(10, Math.max(1, Number.parseInt(it?.qty, 10) || 1));
    if (!p) continue;
    if (!p.inStock) return res.status(409).json({ error: `«${p.name}» در حال حاضر ناموجود است. لطفاً آن را از سبد حذف کنید.` });
    const color = p.colors.find(x => x.name === it.color)?.name || p.colors[0]?.name || null;
    const option = p.variants.find(v => v.id === it.variant);
    if (p.variants.length && !option) return res.status(409).json({ error: 'سایز محصول را دوباره انتخاب کنید.' });
    const price = option ? option.price : p.price;
    items.push({ slug: p.slug, name: option ? p.name + ' — ' + option.label : p.name,
      variant: option?.id || null, color, qty, unitPrice: price, lineTotal: price ? price * qty : null });
  }
  if (!items.length) return res.status(400).json({ error: 'سبد خرید خالی است.' });

  const subtotal = items.some(i => !i.unitPrice) ? null : items.reduce((s, i) => s + i.lineTotal, 0);
  const shipping = subtotal === null ? null : subtotal >= store.freeShippingThreshold ? 0 : store.shippingCost;
  const id = `SM-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const sub = sessionSub(req);
  const order = { id, createdAt: new Date().toISOString(), status: 'pending', customer, items, subtotal, shipping, total: subtotal === null ? null : subtotal + shipping, ...(sub ? { userSub: sub } : {}) };
  try {
    await saveRecord('orders', order);
  } catch (err) {
    console.error('[orders] save failed', err);
    return res.status(500).json({ error: 'ثبت سفارش ناموفق بود. لطفاً دوباره تلاش کنید.' });
  }
  if (sub) {
    const user = await getUser(sub);
    if (user) { const { notes, payment, ...profile } = customer; await saveUser({ ...user, profile }).catch(() => {}); }
  }
  res.status(201).json({ ok: true, orderId: id, total: order.total });
});

/* ---------- Customer account (Google sign-in) ---------- */
const ORDER_STATUS = { pending: 'در انتظار تماس', confirmed: 'تأیید شده', shipped: 'ارسال شده', done: 'تحویل شده', canceled: 'لغو شده' };
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: 'تعداد تلاش‌ها زیاد بوده است. کمی بعد دوباره امتحان کنید.' });
// state-changing account calls must come from our own scripts (a custom header can't be sent cross-site without CORS)
const sameSite = (req, res, next) => (req.get('x-smr') === '1' ? next() : res.status(403).json({ error: 'درخواست نامعتبر.' }));

async function userOrders(sub) {
  const dir = path.join(config.recordsDir, 'orders');
  let files = [];
  try { files = (await fs.readdir(dir)).filter(f => f.endsWith('.json')); } catch { return []; }
  const out = [];
  for (const f of files) {
    try {
      const o = JSON.parse(await fs.readFile(path.join(dir, f), 'utf8'));
      if (o.userSub !== sub) continue;
      out.push({ id: o.id, date: o.createdAt, total: o.total, count: o.items.reduce((s, i) => s + i.qty, 0), status: o.status || 'pending', statusLabel: ORDER_STATUS[o.status] || ORDER_STATUS.pending, items: o.items.map(i => ({ name: i.name, qty: i.qty, color: i.color, slug: i.slug })) });
    } catch { /* skip broken file */ }
  }
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 50);
}

async function meResponse(req, sub = sessionSub(req)) {
  const user = await getUser(sub);
  return {
    googleClientId: config.google.clientId || null,
    user: user ? { name: user.name, email: user.email, picture: user.picture, since: user.createdAt } : null,
    profile: user?.profile || null,
    orders: user ? await userOrders(user.sub) : [],
  };
}

api.get('/me', async (req, res) => { res.set('Cache-Control', 'no-store'); res.json(await meResponse(req)); });

api.post('/auth/google', authLimiter, sameSite, async (req, res) => {
  try {
    const g = await verifyGoogleToken(req.body?.credential);
    const old = await getUser(g.sub);
    await saveUser({ ...(old || { createdAt: new Date().toISOString() }), ...g, lastLogin: new Date().toISOString() });
    setSession(res, g.sub);
    res.json(await meResponse(req, g.sub));
  } catch (err) {
    if (err instanceof AuthError) return res.status(err.status).json({ error: err.message });
    console.error('[auth] google', err);
    res.status(500).json({ error: 'ورود ناموفق بود. لطفاً دوباره تلاش کنید.' });
  }
});

api.post('/auth/logout', sameSite, (req, res) => { clearSession(res); res.json({ ok: true }); });

api.post('/me/profile', formLimiter, sameSite, async (req, res) => {
  const user = await getUser(sessionSub(req));
  if (!user) return res.status(401).json({ error: 'ابتدا وارد حساب شوید.' });
  const b = req.body || {};
  const profile = { name: cleanText(b.name, 80), phone: normalizePhone(b.phone), city: cleanText(b.city, 40), postalCode: toLatinDigits(cleanText(b.postalCode, 10)), address: cleanText(b.address, 400) };
  const errors = {};
  if (profile.phone && !isIranMobile(profile.phone)) errors.phone = 'شماره موبایل معتبر نیست.';
  if (profile.postalCode && !/^\d{10}$/.test(profile.postalCode)) errors.postalCode = 'کد پستی باید ۱۰ رقم باشد.';
  if (Object.keys(errors).length) return res.status(422).json({ error: 'لطفاً خطاهای فرم را برطرف کنید.', errors });
  await saveUser({ ...user, profile });
  res.json({ ok: true, profile });
});

api.use((req, res) => res.status(404).json({ error: 'مسیر API پیدا نشد.' }));
