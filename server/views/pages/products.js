import { esc } from '../../lib/utils.js';
import { breadcrumbSchema, itemListSchema } from '../../lib/seo.js';
import { getCatalog } from '../../lib/data.js';
import { parseFilters, applyFilters, SORTS, PRICE_RANGES } from '../../lib/filter.js';
import { layout } from '../layout.js';
import { productCard, pageHead } from '../partials.js';
import { icon } from '../icons.js';

export function productsPage(query) {
  const { categories, products } = getCatalog();
  const catMap = Object.fromEntries(categories.map(c => [c.slug, c]));
  const f = parseFilters(query);
  const visible = applyFilters(products, f, categories);
  const visibleSet = new Set(visible.map(p => p.slug));
  // Render every product (in the filtered order first) so client-side filtering can show/hide without refetching.
  const ordered = [...visible, ...products.filter(p => !visibleSet.has(p.slug))];
  const hasFilters = Boolean(f.q || f.category || f.price || f.stock);
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'محصولات', path: '/products' }];

  const content = `
${pageHead({ eyebrow: 'فروشگاه', title: '<strong>همه</strong> محصولات', lead: 'مبل، تخت‌خواب، میز و دکور؛ جستجو کنید، فیلتر بزنید و محصول دلخواهتان را پیدا کنید.', crumbs })}

<section class="container shop" aria-label="فهرست محصولات">
  <form class="filters" id="filters" action="/products" method="get" role="search" aria-label="جستجو و فیلتر محصولات">
    <div class="field field--search">
      <label for="f-q" class="visually-hidden">جستجو در محصولات</label>
      ${icon('search')}
      <input id="f-q" name="q" type="search" value="${esc(f.q)}" placeholder="جستجو: مبل ال، تخت چوبی…" autocomplete="off" maxlength="80">
    </div>
    <div class="field">
      <label for="f-category">دسته‌بندی</label>
      <select id="f-category" name="category">
        <option value="">همه دسته‌ها</option>
        ${categories.map(c => `<option value="${esc(c.slug)}"${c.slug === f.category ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <label for="f-price">محدوده قیمت</label>
      <select id="f-price" name="price">
        ${PRICE_RANGES.map(r => `<option value="${r.value}"${r.value === f.price ? ' selected' : ''}>${esc(r.label)}</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <label for="f-sort">مرتب‌سازی</label>
      <select id="f-sort" name="sort">
        ${SORTS.map(s => `<option value="${s.value}"${s.value === f.sort ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
      </select>
    </div>
    <label class="check">
      <input type="checkbox" name="stock" value="1"${f.stock ? ' checked' : ''}>
      <span>فقط موجود</span>
    </label>
    <div class="filters__actions">
      <button class="btn btn--primary btn--sm js-hide" type="submit">${icon('filter')}<span>اعمال</span></button>
      <a class="btn btn--ghost btn--sm" href="/products" id="f-reset"${hasFilters ? '' : ' hidden'}>پاک کردن فیلترها</a>
    </div>
  </form>

  <p class="shop__count" id="result-count" aria-live="polite">${visible.length.toLocaleString('fa-IR')} محصول</p>

  <div class="product-grid" id="product-grid">
    ${ordered.map((p, i) => {
      const card = productCard(p, catMap[p.category], { eager: i < 2, index: products.indexOf(p), headingLevel: 2 });
      return visibleSet.has(p.slug) ? card : card.replace('<article ', '<article hidden ');
    }).join('')}
  </div>

  <div class="empty" id="empty-state"${visible.length ? ' hidden' : ''}>
    <span class="empty__icon">${icon('search')}</span>
    <h2>محصولی با این مشخصات پیدا نشد</h2>
    <p>عبارت دیگری جستجو کنید یا فیلترها را پاک کنید. می‌توانید از دستیار هوشمند هم کمک بگیرید.</p>
    <div class="empty__actions">
      <a class="btn btn--ghost" href="/products">نمایش همه محصولات</a>
      <a class="btn btn--primary" href="/assistant#chat">${icon('sparkles')}<span>پرسیدن از دستیار</span></a>
    </div>
  </div>
</section>`;

  return layout({
    title: hasFilters && f.q ? `جستجوی «${f.q}» در محصولات` : 'محصولات — خرید مبل، تخت‌خواب، میز و دکور',
    description: 'فهرست کامل محصولات گالری سامیران: مبل راحتی، مبل ال، تخت‌خواب دونفره، میز ناهارخوری، صندلی، کنسول و آباژور با بهترین قیمت و ضمانت.',
    path: '/products',
    nav: 'products',
    noindex: hasFilters, // filtered variants shouldn't compete with the main listing
    content,
    scripts: ['/js/products.js'],
    jsonLd: [breadcrumbSchema(crumbs), itemListSchema(visible, 'محصولات سامیران')],
  });
}
