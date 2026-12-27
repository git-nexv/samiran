import { esc, telHref, faDigits } from '../../lib/utils.js';
import { websiteSchema, itemListSchema } from '../../lib/seo.js';
import { getStore, getCatalog } from '../../lib/data.js';
import { layout } from '../layout.js';
import { productCard, categoryCard } from '../partials.js';
import { icon } from '../icons.js';

export function homePage() {
  const store = getStore();
  const { categories, products } = getCatalog();
  const catMap = Object.fromEntries(categories.map(c => [c.slug, c]));
  const featured = (products.filter(p => p.featured).length ? products.filter(p => p.featured) : products).slice(0, 8);
  const heroProduct = products.find(p => p.slug === 'baroque-l') || featured[0];
  const countBy = slug => products.filter(p => p.category === slug).length;

  const content = `
<section class="hero container">
  <div class="hero__text">
    <p class="eyebrow reveal">مبلمان و تخت‌خواب · ساخت ایران</p>
    <h1 class="hero__title reveal">خانه‌ای <em>گرم</em>،<br>با مبلمانی که <em>می‌ماند</em></h1>
    <p class="hero__lead reveal">${esc(store.description)}</p>
    <div class="hero__actions reveal">
      <a class="btn btn--primary btn--lg" href="/products">${icon('sofa')}<span>دیدن محصولات</span></a>
      <a class="btn btn--ghost btn--lg" href="/assistant">${icon('sparkles')}<span>امتحان در خانه من</span></a>
    </div>
    <ul class="hero__trust reveal">
      <li>${icon('truck')}<span>ارسال به سراسر ایران</span></li>
      <li>${icon('shield')}<span>تا ۵ سال ضمانت</span></li>
      <li>${icon('leaf')}<span>چوب و پارچه مرغوب</span></li>
    </ul>
  </div>
  <figure class="hero__media hero-showroom reveal">
    <img src="${esc(heroProduct?.images[0] || '/images/catalog/baroque-l-0.jpg')}" alt="${esc(heroProduct?.name || 'مبل ال باروک')}" width="800" height="600" fetchpriority="high">
    ${heroProduct ? `<figcaption class="hero__card">
      <span class="hero__card-eyebrow">پیشنهاد فصل</span>
      <a href="/products/${esc(heroProduct.slug)}">${esc(heroProduct.name)} ${icon('arrowLeft')}</a>
    </figcaption>` : ''}
  </figure>
</section>

<section class="section container" aria-labelledby="cats-title">
  <div class="section__head">
    <div>
      <p class="eyebrow">دسته‌بندی‌ها</p>
      <h2 class="section__title" id="cats-title"><strong>برای هر گوشه</strong> از خانه</h2>
    </div>
    <a class="link-arrow" href="/categories">همه دسته‌ها ${icon('arrowLeft')}</a>
  </div>
  <div class="cat-mosaic home-categories">
    ${categories.map((c, i) => categoryCard(c, countBy(c.slug), { large: i === 0 })).join('')}
  </div>
</section>

<section class="section container" aria-labelledby="featured-title">
  <div class="section__head">
    <div>
      <p class="eyebrow">منتخب سامیران</p>
      <h2 class="section__title" id="featured-title"><strong>محبوب‌ترین</strong> محصولات</h2>
    </div>
    <a class="link-arrow" href="/products">همه محصولات ${icon('arrowLeft')}</a>
  </div>
  <div class="product-grid">
    ${featured.slice(0, 4).map((p, i) => productCard(p, catMap[p.category], { index: i })).join('')}
  </div>
</section>

<section class="band" aria-labelledby="tryon-title">
  <div class="container band__grid">
    <div class="band__text reveal">
      <p class="eyebrow eyebrow--light">قبل از خرید، ببین</p>
      <h2 class="band__title" id="tryon-title">مبل را <em>داخل خانه خودت</em> ببین</h2>
      <p>یک عکس از اتاقت بفرست، محصول را انتخاب کن و دستیار هوشمند سامیران آن را با نور و زاویه درست در همان فضا می‌چیند. رنگ و جای مبل را عوض کن، تصویر را دانلود کن و از همان‌جا سفارش بده.</p>
      <ol class="band__steps">
        <li><span>۱</span>عکس اتاق را آپلود کن</li>
        <li><span>۲</span>محصول و رنگ را انتخاب کن</li>
        <li><span>۳</span>نتیجه را ببین و سفارش بده</li>
      </ol>
      <a class="btn btn--light btn--lg" href="/assistant">${icon('sparkles')}<span>شروع کن</span></a>
    </div>
    <div class="band__visual reveal" aria-hidden="true">
      <div class="band__frame band__frame--before"><img src="/images/photos/sofa-aram-3-seater-2.jpg" alt="" width="800" height="600" loading="lazy"><span>عکس شما</span></div>
      ${featured[0] ? `<div class="band__frame band__frame--after"><img src="${esc(featured[0].images[0])}" alt="" width="800" height="600" loading="lazy"><span>با ${esc(featured[0].name)}</span></div>` : ''}
    </div>
  </div>
</section>

<section class="ring3d" data-ring3d aria-labelledby="ring-title">
  <div class="container ring3d__head">
    <p class="eyebrow">نمایش سه‌بعدی</p>
    <h2 class="section__title" id="ring-title">محصولات را بچرخانید</h2>
    <p class="muted">بکشید تا بچرخد؛ روی هر محصول بزنید تا باز شود.</p>
  </div>
  <div class="ring3d__stage" role="region" aria-label="گالری سه‌بعدی محصولات"><div class="ring3d__ring"></div><template data-ring-src>${featured.map((p, i) => productCard(p, catMap[p.category], { index: i })).join('')}</template><div class="ring3d__floor"></div></div>
  <div class="ring3d__nav"><button type="button" data-ring-prev aria-label="چرخش به راست">›</button><button type="button" data-ring-next aria-label="چرخش به چپ">‹</button></div>
</section>

<section class="section container" aria-labelledby="values-title">
  <div class="section__head section__head--center">
    <p class="eyebrow">چرا سامیران</p>
    <h2 class="section__title" id="values-title"><strong>ساده، گرم</strong> و ماندگار</h2>
  </div>
  <div class="values">
    <article class="value reveal">
      <span class="value__icon">${icon('award')}</span>
      <h3>ساخت دقیق</h3>
      <p>اسکلت از چوب خشک‌شده و دوخت‌های دستی؛ هر قطعه پیش از ارسال بازبینی می‌شود.</p>
    </article>
    <article class="value reveal">
      <span class="value__icon">${icon('shield')}</span>
      <h3>ضمانت واقعی</h3>
      <p>تا پنج سال ضمانت اسکلت و خدمات پس از فروش در تمام شهرها.</p>
    </article>
    <article class="value reveal">
      <span class="value__icon">${icon('truck')}</span>
      <h3>ارسال و نصب</h3>
      <p>ارسال ایمن و نصب رایگان در تهران؛ ارسال به سراسر ایران با بسته‌بندی چندلایه.</p>
    </article>
  </div>
</section>

<section class="section container" aria-labelledby="visit-title">
  <div class="visit reveal">
    <div class="visit__text">
      <p class="eyebrow">گالری ما</p>
      <h2 class="section__title" id="visit-title"><strong>از نزدیک</strong> ببینید و لمس کنید</h2>
      <p>${esc(store.address.full)}</p>
    </div>
    <div class="visit__actions">
      <a class="btn btn--primary" href="${esc(telHref(store.phoneIntl || store.phone))}">${icon('phone')}<span dir="ltr">${esc(faDigits(store.phone))}</span></a>
      <a class="btn btn--ghost" href="${esc(store.social?.whatsapp || '/contact')}" target="_blank" rel="noopener">${icon('whatsapp')}<span>واتس‌اپ</span></a>
      <button class="btn btn--ghost" type="button" data-open-address>${icon('route')}<span>مسیریابی</span></button>
    </div>
  </div>
</section>`;

  return layout({
    titleFull: `${store.fullName} | خرید آنلاین مبل راحتی و تخت‌خواب`,
    title: `${store.fullName} — خرید آنلاین مبل و تخت‌خواب`,
    description: store.description,
    path: '/',
    nav: 'home',
    content,
    jsonLd: [websiteSchema(store), itemListSchema(featured, 'محصولات منتخب')],
  });
}
