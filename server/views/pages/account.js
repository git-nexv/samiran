/** /account — local profile + order history (stored in the visitor's browser, see public/js/account.js). */
import { breadcrumbSchema } from '../../lib/seo.js';
import { layout } from '../layout.js';
import { pageHead } from '../partials.js';
import { icon } from '../icons.js';

export function accountPage() {
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'حساب کاربری', path: '/account' }];
  const content = `
${pageHead({ title: '<strong>حساب</strong> کاربری', crumbs })}
<section class="container account" aria-label="حساب کاربری" data-account-page>
  <div class="account__hello card-form">
    <span class="account__avatar" id="acc-avatar" aria-hidden="true">${icon('user')}</span>
    <div>
      <h2 id="acc-hello">سلام، خوش آمدید</h2>
      <p class="muted">اطلاعات و سفارش‌های شما فقط روی همین دستگاه نگه‌داری می‌شود تا خرید بعدی سریع‌تر باشد.</p>
    </div>
  </div>
  <div class="account__grid">
    <form class="card-form" id="account-form" novalidate>
      <h2>اطلاعات من</h2>
      <div class="form-grid">
        <div class="field"><label for="a-name">نام و نام خانوادگی</label><input id="a-name" name="name" maxlength="80" autocomplete="name"></div>
        <div class="field"><label for="a-phone">شماره موبایل</label><input id="a-phone" name="phone" inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel"></div>
        <div class="field"><label for="a-city">شهر</label><input id="a-city" name="city" maxlength="40" autocomplete="address-level2"></div>
        <div class="field field--full"><label for="a-address">نشانی کامل</label><textarea id="a-address" name="address" rows="3" maxlength="300" autocomplete="street-address"></textarea></div>
      </div>
      <div class="account__actions">
        <button class="btn btn--primary" type="submit">${icon('check')}<span>ذخیره اطلاعات</span></button>
        <button class="btn btn--ghost" type="button" id="account-clear">${icon('trash')}<span>پاک کردن از این دستگاه</span></button>
      </div>
      <p class="form-msg" id="account-msg" role="status"></p>
    </form>
    <div class="account__side">
      <div class="card-form">
        <h2>سفارش‌های من</h2>
        <ul class="order-list" id="order-list"></ul>
        <p class="muted" id="order-empty">هنوز سفارشی ثبت نکرده‌اید.</p>
      </div>
      <nav class="card-form account__links" aria-label="میانبرهای حساب">
        <a href="/cart">${icon('cart')}<span>سبد خرید</span><b class="dock-badge" data-cart-count hidden>0</b></a>
        <a href="/products">${icon('sofa')}<span>همه محصولات</span></a>
        <a href="/assistant">${icon('sparkles')}<span>دستیار هوشمند</span></a>
        <a href="/contact">${icon('phone')}<span>پیگیری سفارش و پشتیبانی</span></a>
      </nav>
    </div>
  </div>
</section>
`;
  return layout({
    title: 'حساب کاربری', description: 'اطلاعات ارسال و سفارش‌های شما در گالری سامیران.',
    path: '/account', nav: 'account', noindex: true, content,
    scripts: ['/js/account.js'], jsonLd: [breadcrumbSchema(crumbs)],
  });
}
