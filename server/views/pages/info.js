/** About, Contact and 404 pages. */
import { esc, telHref, faDigits } from '../../lib/utils.js';
import { breadcrumbSchema } from '../../lib/seo.js';
import { getStore, getCatalog } from '../../lib/data.js';
import { layout } from '../layout.js';
import { pageHead } from '../partials.js';
import { icon } from '../icons.js';

export function aboutPage() {
  const store = getStore();
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'درباره ما', path: '/about' }];
  const content = `
${pageHead({ eyebrow: 'درباره ما', title: '<strong>داستان</strong> سامیران', lead: store.tagline, crumbs })}

<section class="container about" aria-labelledby="story-title">
  <figure class="about__media reveal">
    <img src="/images/photos/sofa-aram-3-seater-2.jpg" alt="نشیمن روشن با مبل خاکستری و میز جلومبلی" width="800" height="600" loading="lazy" decoding="async">
  </figure>
  <div class="about__text reveal">
    <h2 class="section__title" id="story-title"><strong>از یک کارگاه کوچک</strong> تا خانه‌های شما</h2>
    <p>سامیران از یک کارگاه کوچک نجاری شروع شد؛ با این باور که مبلمان خوب باید سال‌ها بماند، راحت باشد و خانه را گرم‌تر کند. امروز هم همان دقت را در انتخاب چوب، فوم و پارچه حفظ کرده‌ایم.</p>
    <p>طراحی‌های ما ترکیبی از اصالت کلاسیک و سادگی مدرن است: خطوط آرام، رنگ‌های گرم و جزئیاتی که از نزدیک دیده می‌شوند.</p>
  </div>
</section>

<section class="container section" aria-labelledby="timeline-title">
  <div class="section__head section__head--center">
    <p class="eyebrow">مسیر ما</p>
    <h2 class="section__title" id="timeline-title"><strong>سال‌ها</strong> تجربه</h2>
  </div>
  <ol class="timeline">
    <li class="reveal"><span class="timeline__year">۱۳۸۸</span><h3>شروع در کارگاه</h3><p>ساخت اولین مبل‌های سفارشی برای خانواده و دوستان.</p></li>
    <li class="reveal"><span class="timeline__year">۱۳۹۶</span><h3>افتتاح گالری</h3><p>گالری سامیران در تهران درهای خود را به روی مشتریان باز کرد.</p></li>
    <li class="reveal"><span class="timeline__year">۱۴۰۵</span><h3>فروشگاه آنلاین</h3><p>خرید آنلاین با دستیار هوشمند و ارسال به سراسر ایران.</p></li>
  </ol>
</section>

<section class="container section" aria-labelledby="about-values">
  <h2 class="visually-hidden" id="about-values">ارزش‌های ما</h2>
  <div class="values">
    <article class="value reveal"><span class="value__icon">${icon('leaf')}</span><h3>مواد مرغوب</h3><p>چوب خشک‌شده، فوم سرد و پارچه‌های بادوام و ضدلک.</p></article>
    <article class="value reveal"><span class="value__icon">${icon('award')}</span><h3>ساخت دست</h3><p>دوخت و مونتاژ به دست استادکاران باتجربه.</p></article>
    <article class="value reveal"><span class="value__icon">${icon('chat')}</span><h3>مشاوره صادقانه</h3><p>کمک می‌کنیم چیزی را بخرید که واقعاً به خانه‌تان می‌آید.</p></article>
  </div>
  <div class="center-cta"><a class="btn btn--primary btn--lg" href="/contact">${icon('phone')}<span>با ما در تماس باشید</span></a></div>
</section>`;
  return layout({
    title: 'درباره ما — داستان گالری مبلمان سامیران',
    description: 'آشنایی با گالری سامیران: از کارگاه کوچک نجاری تا فروشگاه آنلاین مبلمان و تخت‌خواب با طراحی کلاسیک گرم و مینیمال، مواد مرغوب و ساخت دست.',
    path: '/about',
    nav: 'about',
    content,
    jsonLd: [breadcrumbSchema(crumbs)],
  });
}

export function contactPage(query = {}) {
  const notice = query.sent === '1' ? 'پیام شما دریافت شد. به‌زودی با شما تماس می‌گیریم.' : query.error === '1' ? 'لطفاً همه فیلدهای ستاره‌دار را درست پر کنید.' : '';
  const store = getStore();
  const { lat, lng } = store.address;
  const d = 0.006;
  const osm = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d}%2C${lat - d}%2C${lng + d}%2C${lat + d}&layer=mapnik&marker=${lat}%2C${lng}`;
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'تماس با ما', path: '/contact' }];
  const content = `
${pageHead({ eyebrow: 'تماس با ما', title: '<strong>خوشحال می‌شویم</strong> صدایتان را بشنویم', lead: 'برای مشاوره خرید، سفارش اختصاصی یا پیگیری سفارش با ما در ارتباط باشید.', crumbs })}

<section class="container contact" aria-label="راه‌های ارتباطی">
  <div class="contact__cards">
    <a class="info-card reveal" href="${esc(telHref(store.phoneIntl || store.phone))}">
      <span class="info-card__icon">${icon('phone')}</span>
      <span class="info-card__title">تماس تلفنی</span>
      <span class="info-card__value" dir="ltr">${esc(faDigits(store.phone))}</span>
    </a>
    ${store.social?.whatsapp ? `<a class="info-card reveal" href="${esc(store.social.whatsapp)}" target="_blank" rel="noopener">
      <span class="info-card__icon">${icon('whatsapp')}</span>
      <span class="info-card__title">واتس‌اپ</span>
      <span class="info-card__value" dir="ltr">${esc(faDigits(store.phone))}</span>
    </a>` : ''}
    ${store.social?.telegram ? `<a class="info-card reveal" href="${esc(store.social.telegram)}" target="_blank" rel="noopener">
      <span class="info-card__icon">${icon('telegram')}</span>
      <span class="info-card__title">تلگرام</span>
      <span class="info-card__value" dir="ltr">${esc(faDigits(store.phone))}</span>
    </a>` : ''}
    ${store.email && !store.email.endsWith('.example') ? `<a class="info-card reveal" href="mailto:${esc(store.email)}">
      <span class="info-card__icon">${icon('mail')}</span>
      <span class="info-card__title">ایمیل</span>
      <span class="info-card__value">${esc(store.email)}</span>
    </a>` : ''}
    <button class="info-card reveal" type="button" data-open-address>
      <span class="info-card__icon">${icon('pin')}</span>
      <span class="info-card__title">آدرس گالری</span>
      <span class="info-card__value">${esc(store.address.short)}</span>
    </button>
  </div>

  <div class="contact__grid">
    <form class="card-form reveal" id="contact-form" action="/api/contact" method="post" novalidate>
      <h2>ارسال پیام</h2>
      <div class="form-grid">
        <div class="field">
          <label for="c-name">نام و نام خانوادگی <span aria-hidden="true">*</span></label>
          <input id="c-name" name="name" required minlength="2" maxlength="80" autocomplete="name">
          <p class="field__error" id="c-name-err"></p>
        </div>
        <div class="field">
          <label for="c-phone">شماره موبایل <span aria-hidden="true">*</span></label>
          <input id="c-phone" name="phone" required inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel">
          <p class="field__error" id="c-phone-err"></p>
        </div>
        <div class="field field--full">
          <label for="c-subject">موضوع</label>
          <select id="c-subject" name="subject">
            <option>مشاوره خرید</option>
            <option>سفارش اختصاصی</option>
            <option>پیگیری سفارش</option>
            <option>خدمات پس از فروش</option>
            <option>سایر</option>
          </select>
        </div>
        <div class="field field--full">
          <label for="c-message">پیام <span aria-hidden="true">*</span></label>
          <textarea id="c-message" name="message" rows="5" required minlength="5" maxlength="2000"></textarea>
          <p class="field__error" id="c-message-err"></p>
        </div>
        <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      </div>
      <button class="btn btn--primary btn--lg" type="submit">${icon('send')}<span>ارسال پیام</span></button>
      <p class="form-msg${query.sent === '1' ? ' is-success' : query.error === '1' ? ' is-error' : ''}" id="contact-msg" role="status" aria-live="polite">${esc(notice)}</p>
    </form>

    <div class="contact__side reveal">
      <div class="map-frame">
        <iframe title="نقشه موقعیت گالری ${esc(store.name)}" src="${esc(osm)}" loading="lazy" referrerpolicy="no-referrer"></iframe>
      </div>
      <div class="hours-card">
        <h2>${icon('clock')} ساعات کاری</h2>
        <ul>${store.hours.map(h => `<li><span>${esc(h.days)}</span><span>${esc(h.time)}</span></li>`).join('')}</ul>
        <address>${esc(store.address.full)}</address>
        <a class="btn btn--ghost btn--sm" href="${esc(store.mapUrl)}" target="_blank" rel="noopener">${icon('route')}<span>مسیریابی</span></a>
      </div>
    </div>
  </div>
</section>`;
  return layout({
    title: 'تماس با ما — آدرس، تلفن و ساعات کاری',
    description: `راه‌های تماس با گالری سامیران: تلفن ${store.phone}، واتس‌اپ، ایمیل و آدرس گالری در ${store.address.city}. فرم تماس برای مشاوره خرید و سفارش اختصاصی.`,
    path: '/contact',
    nav: 'contact',
    content,
    scripts: ['/js/contact.js'],
    jsonLd: [breadcrumbSchema(crumbs)],
  });
}

export function notFoundPage() {
  const { categories } = getCatalog();
  const content = `
<section class="container notfound">
  <p class="notfound__code" aria-hidden="true">۴۰۴</p>
  <h1 class="page-head__title"><strong>این صفحه</strong> پیدا نشد</h1>
  <p class="page-head__lead">شاید آدرس اشتباه تایپ شده یا این محصول دیگر موجود نیست. از اینجا ادامه دهید:</p>
  <form class="notfound__search" action="/products" method="get" role="search">
    <label for="nf-q" class="visually-hidden">جستجو در محصولات</label>
    <input id="nf-q" name="q" type="search" placeholder="جستجو در محصولات…">
    <button class="btn btn--primary" type="submit">${icon('search')}<span>جستجو</span></button>
  </form>
  <nav class="chips chips--center" aria-label="دسته‌بندی‌ها">
    ${categories.map(c => `<a class="chip" href="/categories/${esc(c.slug)}">${esc(c.name)}</a>`).join('')}
  </nav>
  <a class="btn btn--ghost" href="/">${icon('home')}<span>بازگشت به خانه</span></a>
</section>`;
  return layout({
    title: 'صفحه پیدا نشد (۴۰۴)',
    description: 'صفحه مورد نظر پیدا نشد. از جستجو یا دسته‌بندی‌های گالری سامیران استفاده کنید.',
    path: '/404',
    noindex: true,
    content,
  });
}
