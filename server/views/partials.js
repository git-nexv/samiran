/** Reusable HTML fragments. */
import { esc, formatPrice, discountPercent } from '../lib/utils.js';
import { icon } from './icons.js';

/** Product card used in grids. `eager` disables lazy loading for above-the-fold cards. */
export function productCard(p, category, { eager = false, index = 0, headingLevel = 3 } = {}) {
  const off = discountPercent(p.price, p.oldPrice);
  const h = `h${headingLevel}`;
  return `<article class="product-card reveal${p.whiteBg ? ' is-whitebg' : ''}" data-product-card data-slug="${esc(p.slug)}"
    data-name="${esc(p.name + ' ' + p.shortDescription + ' ' + (category?.name || ''))}"
    data-category="${esc(p.category)}" data-price="${p.price}" data-stock="${p.inStock ? 1 : 0}"
    data-featured="${p.featured ? 1 : 0}" data-index="${index}">
  <a class="product-card__media" href="/products/${esc(p.slug)}" tabindex="-1" aria-hidden="true">
    <img src="${esc(p.images[0])}" alt="${esc(p.name)}" width="800" height="600" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    ${p.images[1] ? `<img class="product-card__alt" src="${esc(p.images[1])}" alt="" width="800" height="600" loading="lazy" decoding="async">` : ''}
    ${off ? `<span class="tag tag--sale">${esc(off.toLocaleString('fa-IR'))}٪ تخفیف</span>` : ''}
    ${!p.inStock ? '<span class="tag tag--muted">ناموجود</span>' : ''}
  </a>
  <div class="product-card__body">
    ${category ? `<a class="product-card__cat" href="/categories/${esc(category.slug)}">${esc(category.name)}</a>` : ''}
    <${h} class="product-card__title"><a href="/products/${esc(p.slug)}">${esc(p.name)}</a></${h}>
    <p class="product-card__desc">${esc(p.shortDescription)}</p>
    <div class="product-card__foot">
      <p class="price">
        <span class="price__now">${esc(formatPrice(p.price))}</span>
        ${p.oldPrice ? `<del class="price__old" aria-label="قیمت قبلی">${esc(formatPrice(p.oldPrice))}</del>` : ''}
      </p>
      ${p.inStock
        ? `<button class="icon-btn" type="button" data-add-to-cart="${esc(p.slug)}" aria-label="افزودن ${esc(p.name)} به سبد خرید">${icon('plus')}</button>`
        : ''}
    </div>
  </div>
</article>`;
}

/** Visible breadcrumb; pair it with breadcrumbSchema() for JSON-LD. */
export function breadcrumb(items) {
  return `<nav class="breadcrumb" aria-label="مسیر صفحه">
  <ol>
    ${items.map((it, i) => i === items.length - 1
      ? `<li><span aria-current="page">${esc(it.name)}</span></li>`
      : `<li><a href="${esc(it.path)}">${esc(it.name)}</a></li>`).join('')}
  </ol>
</nav>`;
}

export function pageHead({ eyebrow, title, lead, crumbs }) {
  return `<section class="page-head container">
  ${crumbs ? breadcrumb(crumbs) : ''}
  ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
  <h1 class="page-head__title">${title}</h1>
  ${lead ? `<p class="page-head__lead">${esc(lead)}</p>` : ''}
</section>`;
}

export function categoryCard(c, count, { large = false } = {}) {
  return `<a class="cat-card reveal${large ? ' cat-card--lg' : ''}" href="/categories/${esc(c.slug)}">
  <img src="${esc(c.image)}" alt="${esc('دسته‌بندی ' + c.name)}" width="800" height="600" loading="lazy" decoding="async">
  <span class="cat-card__body">
    <span class="cat-card__title">${esc(c.name)}</span>
    <span class="cat-card__meta">${esc(count.toLocaleString('fa-IR'))} محصول ${icon('arrowLeft')}</span>
  </span>
</a>`;
}
