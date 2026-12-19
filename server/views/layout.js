/**
 * Page shell: <head> with SEO tags, the Dynamic-Island header, address ticker,
 * main content, footer and the bottom dock bar.
 */
import { esc, safeJson, telHref, faDigits } from '../lib/utils.js';
import { absUrl, organizationSchema } from '../lib/seo.js';
import { getStore, getPublicCatalog } from '../lib/data.js';
import { icon } from './icons.js';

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
<meta name="theme-color" content="#F6EFE4">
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
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/vazirmatn-arabic-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/noto-naskh-arabic-arabic-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/main.css">
<script src="/js/boot.js"></script>
${jsonLd.map(d => `<script type="application/ld+json">${safeJson(d)}</script>`).join('\n')}
</head>
<body class="${esc(o.bodyClass || '')}">
<a class="skip-link" href="#main">پرش به محتوای اصلی</a>
${header(store, o.nav)}
${ticker(store)}
<main id="main" tabindex="-1">
${o.content}
</main>
${footer(store)}
${dock(o.nav)}
<div id="smrBg" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><span class="blob b4"></span></div>
${addressDialog(store)}
<div class="toast-region" id="toast-region" role="status" aria-live="polite" aria-atomic="true"></div>
<script type="application/json" id="catalog-data">${safeJson({ ...getPublicCatalog(), store: { name: store.name, phone: store.phone, currency: store.currency, freeShippingThreshold: store.freeShippingThreshold, shippingCost: store.shippingCost } })}</script>
${scripts.map(s => `<script type="module" src="${esc(s)}"></script>`).join('\n')}
</body>
</html>`;
}

/* ---------- Dynamic Island header ---------- */
function header(store, active) {
  return `<header class="island-wrap">
  <div class="island" id="island" data-expanded="false">
    <div class="island__bar">
      <a class="island__brand" href="/" aria-label="${esc(store.fullName)} — صفحه اصلی">
        <span class="island__logo" aria-hidden="true">س</span>
        <span class="island__name"><b>${esc(store.name)}</b><i dir="ltr">SAMIRAN</i></span>
      </a>
      <a class="island__phone" href="${esc(telHref(store.phoneIntl || store.phone))}" aria-label="تماس تلفنی با فروشگاه: ${esc(faDigits(store.phone))}">
        <span class="island__pulse" aria-hidden="true">${icon('phone')}</span>
        <span class="island__phone-num" dir="ltr">${esc(faDigits(store.phone))}</span>
      </a>
      <a class="island__icon-btn" href="/cart" aria-label="سبد خرید">
        ${icon('cart')}<span class="cart-badge" data-cart-count hidden>۰</span>
      </a>
      <button class="island__icon-btn island__toggle" type="button" aria-expanded="false" aria-controls="island-panel" aria-label="باز کردن منو">
        <span class="island__toggle-open">${icon('menu')}</span><span class="island__toggle-close">${icon('close')}</span>
      </button>
    </div>
    <div class="island__panel" id="island-panel">
      <div class="island__panel-inner">
      <nav aria-label="منوی سایت">
        <ul class="island__links">
          ${NAV.map(n => `<li><a href="${n.href}"${n.key === active ? ' aria-current="page"' : ''}>${icon(n.icon)}<span>${n.label}</span></a></li>`).join('')}
          <li><a href="/about"${active === 'about' ? ' aria-current="page"' : ''}>${icon('award')}<span>درباره ما</span></a></li>
          <li><a href="/cart"${active === 'cart' ? ' aria-current="page"' : ''}>${icon('cart')}<span>سبد خرید</span></a></li>
        </ul>
      </nav>
      <div class="island__panel-foot">
        <a class="island__ai" href="/assistant">${icon('sparkles')}<span>مبل را در خانه خودت ببین</span></a>
        <span class="island__hours">${icon('clock')} ${esc(store.hours[0].days)}: ${esc(store.hours[0].time)}</span>
      </div>
      </div>
    </div>
  </div>
</header>`;
}

/* ---------- Address ticker ---------- */
function ticker(store) {
  const items = [
    `${icon('pin')}<span>${esc(store.address.full)}</span>`,
    `${icon('clock')}<span>${store.hours.map(h => `${esc(h.days)}: ${esc(h.time)}`).join(' — ')}</span>`,
    `${icon('phone')}<span dir="ltr">${esc(faDigits(store.phone))}</span>`,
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
  { key: 'products', href: '/products', label: 'محصولات', icon: 'sofa' },
  { key: 'assistant', href: '/assistant', label: 'دستیار', icon: 'sparkles' },
  { key: 'categories', href: '/categories', label: 'دسته‌ها', icon: 'grid' },
  { key: 'cart', href: '/cart', label: 'سبد', icon: 'cart' },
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
      <a class="site-footer__logo" href="/"><span class="island__logo" aria-hidden="true">س</span>${esc(store.fullName)}</a>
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
        <a href="mailto:${esc(store.email)}">${esc(store.email)}</a><br>
        <button type="button" class="link-btn" data-open-address>${esc(store.address.short)}</button>
      </address>
    </div>
  </div>
  <div class="container site-footer__bottom">
    <p>© ${esc(year)} ${esc(store.fullName)} — همه حقوق محفوظ است.</p>
  </div>
</footer>`;
}
