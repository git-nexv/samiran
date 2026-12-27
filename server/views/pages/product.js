import { esc, formatPrice, faDigits, discountPercent } from '../../lib/utils.js';
import { breadcrumbSchema, productSchema } from '../../lib/seo.js';
import { getCatalog, getStore } from '../../lib/data.js';
import { layout } from '../layout.js';
import { productCard, breadcrumb } from '../partials.js';
import { icon } from '../icons.js';

export function productPage(product) {
  const store = getStore();
  const { categories, products } = getCatalog();
  const category = categories.find(c => c.slug === product.category) || null;
  const off = discountPercent(product.price, product.oldPrice);
  const related = products.filter(p => p.category === product.category && p.slug !== product.slug)
    .concat(products.filter(p => p.category !== product.category && p.featured))
    .slice(0, 4);
  const crumbs = [
    { name: 'خانه', path: '/' },
    { name: 'محصولات', path: '/products' },
    ...(category ? [{ name: category.name, path: `/categories/${category.slug}` }] : []),
    { name: product.name, path: `/products/${product.slug}` },
  ];
  const d = product.dimensions;
  const tryHref = `/assistant?product=${encodeURIComponent(product.slug)}#try-on`;

  const content = `
<div class="container">${breadcrumb(crumbs)}</div>

<section class="container pdp" aria-labelledby="product-title">
  <div class="gallery${product.whiteBg ? ' is-whitebg' : ''}" data-gallery>
    <div class="gallery__stage">
      ${product.images.map((src, i) => `<img class="gallery__img${i === 0 ? ' is-active' : ''}" src="${esc(src)}"
        alt="${esc(`${product.name} — تصویر ${faDigits(i + 1)}`)}" width="800" height="600" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${i === 0 ? '' : ' hidden'}>`).join('')}
      ${product.images.length > 1 ? `
      <button class="gallery__nav gallery__nav--prev" type="button" data-gallery-prev aria-label="تصویر قبلی">${icon('arrowRight')}</button>
      <button class="gallery__nav gallery__nav--next" type="button" data-gallery-next aria-label="تصویر بعدی">${icon('arrowLeft')}</button>` : ''}
      ${off ? `<span class="tag tag--sale">${esc(off.toLocaleString('fa-IR'))}٪ تخفیف</span>` : ''}
    </div>
    ${product.images.length > 1 ? `<div class="gallery__thumbs" role="group" aria-label="تصاویر محصول">
      ${product.images.map((src, i) => `<button type="button" class="gallery__thumb" data-gallery-thumb="${i}" aria-label="نمایش تصویر ${faDigits(i + 1)}" aria-pressed="${i === 0}">
        <img src="${esc(src)}" alt="" width="160" height="120" loading="lazy" decoding="async"></button>`).join('')}
    </div>` : ''}
  </div>

  <div class="pdp__info">
    ${category ? `<a class="eyebrow" href="/categories/${esc(category.slug)}">${esc(category.name)}</a>` : ''}
    <h1 class="pdp__title" id="product-title">${esc(product.name)}</h1>
    <p class="pdp__short">${esc(product.shortDescription)}</p>

    <p class="price price--lg">
      <span class="price__now">${esc(formatPrice(product.price, store.currency))}</span>
      ${product.oldPrice ? `<del class="price__old" aria-label="قیمت قبلی">${esc(formatPrice(product.oldPrice, store.currency))}</del>` : ''}
    </p>
    <p class="stock ${product.inStock ? 'stock--in' : 'stock--out'}">${product.inStock ? `${icon('check')} موجود در انبار — آماده ارسال` : 'فعلاً ناموجود؛ برای سفارش تماس بگیرید'}</p>

    <form class="buy" data-buy-form data-slug="${esc(product.slug)}">
      ${product.variants?.length ? `<fieldset class="sizes" id="sizes"><legend>انتخاب سایز</legend>
        ${product.variants.map((v,i) => `<label><input type="radio" name="variant" value="${esc(v.id)}" ${i ? '' : 'checked'} required><span>${esc(v.label)}</span></label>`).join('')}
      </fieldset>` : ''}
      ${product.colors.length ? `<fieldset class="swatches">
        <legend>رنگ: <span data-color-label>${esc(product.colors[0].name)}</span></legend>
        <div class="swatches__list">
          ${product.colors.map((c, i) => `<label class="swatch" style="--c:${esc(c.hex)}">
            <input type="radio" name="color" value="${esc(c.name)}"${i === 0 ? ' checked' : ''}>
            <span class="swatch__dot" aria-hidden="true"></span><span class="visually-hidden">${esc(c.name)}</span>
          </label>`).join('')}
        </div>
      </fieldset>` : ''}

      <div class="buy__row">
        <div class="qty" role="group" aria-label="تعداد">
          <button type="button" class="qty__btn" data-qty-inc aria-label="افزایش تعداد">${icon('plus')}</button>
          <input class="qty__input" type="number" name="qty" value="1" min="1" max="10" inputmode="numeric" aria-label="تعداد">
          <button type="button" class="qty__btn" data-qty-dec aria-label="کاهش تعداد">${icon('minus')}</button>
        </div>
        <button class="btn btn--primary btn--lg buy__add" type="submit"${product.inStock ? '' : ' disabled'}>${icon('cart')}<span>${product.inStock ? 'افزودن به سبد خرید' : 'ناموجود'}</span></button>
      </div>
      <a class="btn btn--try btn--lg" href="${esc(tryHref)}" data-try-link>${icon('sparkles')}<span>امتحان کن در خونه من</span></a>
    </form>

    <ul class="pdp__perks">
      <li>${icon('truck')}<span>ارسال ایمن به سراسر ایران</span></li>
      <li>${icon('shield')}<span>${esc(product.warranty || 'ضمانت کیفیت')}</span></li>
      <li>${icon('phone')}<span>مشاوره خرید: <a href="tel:${esc(String(store.phoneIntl || store.phone).replace(/[^\d+]/g, ''))}" dir="ltr">${esc(faDigits(store.phone))}</a></span></li>
    </ul>
  </div>
</section>

<section class="container pdp-details" aria-label="جزئیات محصول">
  <div class="pdp-details__grid">
    <article class="detail-card">
      <h2>درباره این محصول</h2>
      <p>${esc(product.description)}</p>
      ${product.features.length ? `<h3>ویژگی‌ها</h3>
      <ul class="ticks">${product.features.map(x => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
    </article>
    <article class="detail-card">
      <h2>مشخصات و ابعاد</h2>
      ${d ? `<div class="dims" aria-hidden="true">
        <span class="dims__w">عرض ${esc(faDigits(d.width))}</span>
        <span class="dims__h">ارتفاع ${esc(faDigits(d.height))}</span>
        <span class="dims__d">عمق ${esc(faDigits(d.depth))}</span>
        ${icon('ruler')}
      </div>` : ''}
      <table class="spec">
        <caption class="visually-hidden">مشخصات فنی ${esc(product.name)}</caption>
        <tbody>
          ${d ? `<tr><th scope="row">ابعاد (عرض × عمق × ارتفاع)</th><td>${esc(faDigits(`${d.width} × ${d.depth} × ${d.height}`))} سانتی‌متر</td></tr>` : ''}
          ${product.material ? `<tr><th scope="row">جنس</th><td>${esc(product.material)}</td></tr>` : ''}
          ${product.colors.length ? `<tr><th scope="row">رنگ‌های موجود</th><td>${esc(product.colors.map(c => c.name).join('، '))}</td></tr>` : ''}
          ${product.warranty ? `<tr><th scope="row">ضمانت</th><td>${esc(product.warranty)}</td></tr>` : ''}
          <tr><th scope="row">کد محصول</th><td dir="ltr">${esc(product.id)}</td></tr>
        </tbody>
      </table>
    </article>
  </div>
</section>

${related.length ? `<section class="container section" aria-labelledby="related-title">
  <div class="section__head"><h2 class="section__title" id="related-title"><strong>شاید</strong> این‌ها را هم بپسندید</h2></div>
  <div class="product-grid">${related.map((p, i) => productCard(p, categories.find(c => c.slug === p.category), { index: i })).join('')}</div>
</section>` : ''}`;

  const firstRaster = product.images.find(src => !src.endsWith('.svg'));
  return layout({
    title: `${product.name}${category ? ` | ${category.name}` : ''}`,
    description: `${product.shortDescription}${product.material ? `، جنس: ${product.material}` : ''}. خرید آنلاین از گالری سامیران.`,
    path: `/products/${product.slug}`,
    nav: 'products',
    ogType: 'product',
    ogImage: firstRaster,
    ogImageAlt: product.name,
    content,
    scripts: ['/js/product.js'],
    jsonLd: [breadcrumbSchema(crumbs), productSchema(product, category, store)],
  });
}
