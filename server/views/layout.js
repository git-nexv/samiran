/**
 * Page shell: <head> with SEO tags, the Dynamic-Island header, address ticker,
 * main content, footer and the bottom dock bar.
 */
import { esc, safeJson, telHref, faDigits } from '../lib/utils.js';
import { absUrl, organizationSchema } from '../lib/seo.js';
import { getStore, getPublicCatalog } from '../lib/data.js';
import { icon } from './icons.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const ASSET_V = (() => {
  try {
    const h = createHash('md5');
    for (const f of ['css/main.css', 'js/main.js', 'js/boot.js', 'js/i18n.js', 'js/fx3d.js']) h.update(readFileSync(new URL(`../../public/${f}`, import.meta.url)));
    return h.digest('hex').slice(0, 10);
  } catch { return String(Date.now()); }
})();

const NAV = [
  { key: 'home', href: '/', label: 'خانه', icon: 'home' },
  { key: 'products', href: '/products', label: 'محصولات', icon: 'sofa' },
  { key: 'categories', href: '/categories', label: 'دسته‌بندی‌ها', icon: 'grid' },
  { key: 'assistant', href: '/assistant', label: 'دستیار هوشمند', icon: 'sparkles' },
  { key: 'contact', href: '/contact', label: 'تماس', icon: 'phone' },
];

/**
 * @param {object} o
 * @param {string} o.title        unique page title (store name is appended)
 * @param {string} o.description  unique meta description
 * @param {string} o.path         canonical path, e.g. /products/sofa-aram
 * @param {string} o.content      main HTML
 * @param {string} [o.nav]        active dock item key
 * @param {string} [o.ogImage]
 * @param {string} [o.ogType]
 * @param {object[]} [o.jsonLd]   extra structured data blocks
 * @param {string[]} [o.scripts]  page-specific JS modules
 * @param {boolean} [o.noindex]
 */
export function layout(o) {
  const store = getStore();
  const fullTitle = o.titleFull || `${o.title} | ${store.fullName}`;
  const canonical = absUrl(o.path || '/');
  const ogImage = absUrl(o.ogImage || '/images/og-image.jpg');
  const jsonLd = [organizationSchema(store), ...(o.jsonLd || [])];
  const scripts = ['/js/main.js', ...(o.scripts || [])];

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${esc(canonical)}">
${o.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta name="theme-color" content="#FFFFFF">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="سامیران">
<meta property="og:site_name" content="${esc(store.fullName)}">
<meta property="og:locale" content="fa_IR">
<meta property="og:type" content="${esc(o.ogType || 'website')}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:image:alt" content="${esc(o.ogImageAlt || store.fullName)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
<link rel="icon" href="/images/favicon-64.png" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="/images/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/vazirmatn-arabic-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/noto-naskh-arabic-arabic-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/main.css?v=${ASSET_V}">
<script src="/js/boot.js?v=${ASSET_V}"></script>
<script src="/js/i18n.js?v=${ASSET_V}" defer></script>
<script src="/js/fx3d.js?v=${ASSET_V}" defer></script>
${jsonLd.map(d => `<script type="application/ld+json">${safeJson(d)}</script>`).join('\n')}
</head>
<body class="${esc(o.bodyClass || '')}">
<a class="skip-link" href="#main">پرش به محتوای اصلی</a>
${header(store, o.nav)}
<main id="main" tabindex="-1">
${o.content}
</main>
${footer(store)}
${dock(o.nav)}
<div id="smrBg" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><span class="blob b4"></span></div>
${addressDialog(store)}
<div class="toast-region" id="toast-region" role="status" aria-live="polite" aria-atomic="true"></div>
<script type="application/json" id="catalog-data">${safeJson({ ...getPublicCatalog(), store: { name: store.name, phone: store.phone, currency: store.currency, freeShippingThreshold: store.freeShippingThreshold, shippingCost: store.shippingCost } })}</script>
${scripts.map(s => `<script type="module" src="${esc(s)}?v=${ASSET_V}"></script>`).join('\n')}
</body>
</html>`;
}

/* ---------- Top bar (ported from site-apple #nexvStickyTop) ---------- */
const TB_PHONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z"/></svg>`;
const TB_WA = `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.23.6 4.320 1.65 6.12L4 29l8.02-1.6a12 12 0 0 0 4.02.7c6.640 0 12.04-5.4 12.04-12.06C28.08 8.4 22.68 3 16.04 3zm0 21.86c-1.9 0-3.68-.5-5.23-1.4l-.37-.22-4.76.95.95-4.64-.24-.38a9.86 9.86 0 0 1-1.5-5.13c0-5.46 4.44-9.9 9.9-9.9a9.86 9.86 0 0 1 6.99 2.9 9.83 9.83 0 0 1 2.9 6.99c0 5.46-4.44 9.830-9.64 9.83zm5.42-7.4c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.650-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.6-.91-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47s1.06 2.86 1.21 3.06c.15.2 2.09 3.2 5.08 4.48.7.3 1.26.49 1.68.62.7.22 1.35.19 1.85.12.57-.09 1.75-.71 2-1.4.24-.68.24-1.27.17-1.4-.08-.13-.28-.2-.58-.35z"/></svg>`;
const TB_IG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/></svg>`;
function header(store) {
  const so = store.social || {};
  return `<div id="nexvStickyTop"><div id="nexvTopRow"><div id="nexvTopbar"><div class="nexv-topbar-inner">
  <a class="nexv-topbar-item" href="${esc(telHref(store.phoneIntl || store.phone))}">${TB_PHONE}<span><span class="nexv-tb-label">تماس با ما: </span><span dir="ltr">${esc(faDigits(store.phone))}</span></span></a>
  ${so.whatsapp ? `<a class="nexv-topbar-item" href="${esc(so.whatsapp)}" target="_blank" rel="noopener">${TB_WA}<span>واتساپ</span></a>` : ''}
  ${so.telegram ? `<a class="nexv-topbar-item" href="${esc(so.telegram)}" target="_blank" rel="noopener" aria-label="تلگرام">${icon('telegram')}<span>تلگرام</span></a>` : ''}
  ${so.instagram ? `<a class="nexv-topbar-item" href="${esc(so.instagram)}" target="_blank" rel="noopener">${TB_IG}<span>اینستاگرام</span></a>` : ''}
</div></div><button type="button" id="nexvLangBtn" class="nexv-lang-btn nexv-round-btn" lang="en" aria-label="تغییر زبان به انگلیسی" aria-pressed="false">EN</button></div>${ticker(store)}</div>`;
}

/* ---------- Address ticker ---------- */
function ticker(store) {
  const items = [
    `${icon('pin')}<span>${esc(store.address.full)}</span>`,
    `${icon('clock')}<span>${store.hours.map(h => `${esc(h.days)}: ${esc(h.time)}`).join(' — ')}</span>`,
  ];
  const run = items.map(i => `<span class="ticker__item">${i}</span>`).join('');
  return `<div class="ticker">
  <button class="ticker__btn" type="button" data-open-address aria-haspopup="dialog" aria-label="نمایش آدرس کامل فروشگاه: ${esc(store.address.full)}">
    <span class="ticker__label">${icon('pin')}<span>آدرس ما</span></span>
    <span class="ticker__viewport" aria-hidden="true">
      <span class="ticker__track"><span class="ticker__run">${run}</span><span class="ticker__run">${run}</span></span>
    </span>
  </button>
</div>`;
}

function addressDialog(store) {
  return `<dialog class="sheet" id="address-dialog" aria-labelledby="address-dialog-title">
  <div class="sheet__inner">
    <button class="sheet__close" type="button" data-close-dialog aria-label="بستن">${icon('close')}</button>
    <span class="sheet__badge">${icon('pin')}</span>
    <h2 class="sheet__title" id="address-dialog-title">نشانی گالری ${esc(store.name)}</h2>
    <p class="sheet__address" id="address-text">${esc(store.address.full)}</p>
    <ul class="sheet__meta">
      ${store.hours.map(h => `<li><span>${esc(h.days)}</span><span>${esc(h.time)}</span></li>`).join('')}
    </ul>
    <div class="sheet__actions">
      <a class="btn btn--primary" href="${esc(store.mapUrl)}" target="_blank" rel="noopener">${icon('route')}<span>مسیریابی</span></a>
      <button class="btn btn--ghost" type="button" data-copy="${esc(store.address.full)}">${icon('copy')}<span>کپی آدرس</span></button>
    </div>
    ${store.neshanUrl ? `<a class="sheet__alt" href="${esc(store.neshanUrl)}" target="_blank" rel="noopener">مسیریابی با نشان</a>` : ''}
  </div>
</dialog>`;
}

/* ---------- Bottom dock (liquid glass, draggable lens) ---------- */
const DOCK = [
  { key: 'home', href: '/', label: 'خانه', icon: 'home' },
  { key: 'categories', href: '/categories', label: 'دسته‌ها', icon: 'grid' },
  { key: 'assistant', href: '/assistant', label: 'دستیار', icon: 'sparkles' },
  { key: 'cart', href: '/cart', label: 'سبد', icon: 'cart' },
  { key: 'account', href: '/account', label: 'حساب', icon: 'user' },
];
function dock(active) {
  return `<div class="nexv-dock" id="nexvDock">
  <nav class="dock-pill dock-glass" id="dockPill" aria-label="ناوبری اصلی">
    <span class="dock-thumb" id="dockThumb" aria-hidden="true"></span>
    ${DOCK.map(n => `<a class="dock-item" data-key="${n.key}" href="${n.href}"${n.key === active ? ' aria-current="page"' : ''} draggable="false">${icon(n.icon)}<span>${n.label}</span>${n.key === 'cart' ? '<b class="dock-badge" data-cart-count hidden>0</b>' : ''}</a>`).join('')}
    <button type="button" class="dock-mini" id="dockMini" aria-label="بستن جستجو"></button>
  </nav>
  <form class="dock-search dock-glass" id="dockSearch" action="/products" method="get" role="search">
    <button type="button" class="dock-search-btn" id="dockSearchBtn" aria-label="جستجو"></button>
    ${icon('search', 'dock-search-ic')}
    <input type="search" name="q" id="dockSearchInput" placeholder="جستجوی مبل، تخت، رنگ…" autocomplete="off" enterkeyhint="search" aria-label="جستجوی محصول" tabindex="-1">
  </form>
  <button type="button" class="dock-close dock-glass" id="dockSearchClose" aria-label="بستن جستجو" tabindex="-1">${icon('close')}</button>
</div>`;
}

/* ---------- Footer ---------- */
function footer(store) {
  const year = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' }).format(new Date());
  return `<footer class="site-footer">
  <div class="container site-footer__grid">
    <div class="site-footer__brand">
      <a class="site-footer__logo" href="/"><img class="site-logo" src="/images/logo.png" alt="" width="56" height="56" loading="lazy">${esc(store.fullName)}</a>
      <p>${esc(store.tagline)}</p>
      <div class="site-footer__social">
        ${store.social?.instagram ? `<a href="${esc(store.social.instagram)}" target="_blank" rel="noopener" aria-label="اینستاگرام">${icon('instagram')}</a>` : ''}
        ${store.social?.telegram ? `<a href="${esc(store.social.telegram)}" target="_blank" rel="noopener" aria-label="تلگرام">${icon('telegram')}</a>` : ''}
        ${store.social?.whatsapp ? `<a href="${esc(store.social.whatsapp)}" target="_blank" rel="noopener" aria-label="واتس‌اپ">${icon('whatsapp')}</a>` : ''}
      </div>
    </div>
    <div>
      <h2 class="site-footer__title">فروشگاه</h2>
      <ul>
        <li><a href="/products">همه محصولات</a></li>
        <li><a href="/categories">دسته‌بندی‌ها</a></li>
        <li><a href="/assistant">دستیار هوشمند</a></li>
        <li><a href="/cart">سبد خرید</a></li>
      </ul>
    </div>
    <div>
      <h2 class="site-footer__title">سامیران</h2>
      <ul>
        <li><a href="/about">درباره ما</a></li>
        <li><a href="/contact">تماس با ما</a></li>
      </ul>
    </div>
    <div>
      <h2 class="site-footer__title">ارتباط</h2>
      <address>
        <a href="${esc(telHref(store.phoneIntl || store.phone))}" dir="ltr">${esc(faDigits(store.phone))}</a><br>
        ${store.email && !store.email.endsWith('.example') ? `<a href="mailto:${esc(store.email)}">${esc(store.email)}</a><br>` : ''}
        <button type="button" class="link-btn" data-open-address>${esc(store.address.short)}</button>
      </address>
    </div>
  </div>
  <div class="container site-footer__bottom">
    <p>© ${esc(year)} ${esc(store.fullName)} — همه حقوق محفوظ است.</p><p><a href="/images/photos/credits.html">اعتبار عکس‌ها</a></p><div class="smr-mode" id="smrMode" role="group" aria-label="حالت نمایش"><button type="button" data-mode="light" aria-pressed="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span>روشن</span></button><button type="button" data-mode="dark" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg><span>تیره</span></button></div>
  </div>
</footer>`;
}
