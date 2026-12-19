/** /account — Google sign-in, shipping details and order history with status (see public/js/account.js). */
import { breadcrumbSchema } from '../../lib/seo.js';
import { layout } from '../layout.js';
import { pageHead } from '../partials.js';
import { icon } from '../icons.js';

export function accountPage() {
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'حساب کاربری', path: '/account' }];
  const content = `
${pageHead({ title: '<strong>حساب</strong> کاربری', crumbs })}
<section class="container account" aria-label="حساب کاربری" data-account-page>
  <div class="account__hello card-form" id="acc-head">
    <span class="account__avatar" id="acc-avatar" aria-hidden="true">${icon('user')}</span>
    <div class="account__who">
      <h2 id="acc-hello">سلام، خوش آمدید</h2>
      <p class="muted" id="acc-sub">برای پیگیری سفارش‌ها و ذخیره نشانی روی همه دستگاه‌ها، با گوگل وارد شوید.</p>
    </div>
    <button class="btn btn--ghost btn--sm account__logout" type="button" id="acc-logout" hidden>${icon('logout')}<span>خروج</span></button>
  </div>

  <div class="account__login card-form" id="acc-login">
    <div class="account__login-text">
      <h2>ورود یا ثبت‌نام با یک کلیک</h2>
      <ul class="account__perks">
        <li>${icon('truck')}<span>پیگیری وضعیت سفارش‌ها</span></li>
        <li>${icon('pin')}<span>نشانی ذخیره‌شده برای خرید سریع‌تر</span></li>
        <li>${icon('shield')}<span>دسترسی از هر دستگاه، بدون رمز عبور</span></li>
      </ul>
    </div>
    <div class="account__login-action">
      <div id="g-btn" class="account__gbtn"></div>
      <p class="muted account__gnote" id="g-note" hidden></p>
    </div>
  </div>

  <div class="account__stats" id="acc-stats" hidden>
    <div class="stat"><b id="st-orders">۰</b><span>سفارش</span></div>
    <div class="stat"><b id="st-open">۰</b><span>در جریان</span></div>
    <div class="stat"><b id="st-total">۰</b><span>مجموع خرید (تومان)</span></div>
  </div>

  <div class="account__grid">
    <form class="card-form" id="account-form" novalidate>
      <h2>${icon('pin')}<span>اطلاعات ارسال</span></h2>
      <div class="form-grid">
        <div class="field"><label for="a-name">نام و نام خانوادگی</label><input id="a-name" name="name" maxlength="80" autocomplete="name"></div>
        <div class="field"><label for="a-phone">شماره موبایل</label><input id="a-phone" name="phone" inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel"><small class="field__error" data-error-for="phone"></small></div>
        <div class="field"><label for="a-city">شهر</label><input id="a-city" name="city" maxlength="40" autocomplete="address-level2"></div>
        <div class="field"><label for="a-postal">کد پستی</label><input id="a-postal" name="postalCode" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="postal-code"><small class="field__error" data-error-for="postalCode"></small></div>
        <div class="field field--full"><label for="a-address">نشانی کامل</label><textarea id="a-address" name="address" rows="3" maxlength="400" autocomplete="street-address"></textarea></div>
      </div>
      <div class="account__actions">
        <button class="btn btn--primary" type="submit">${icon('check')}<span>ذخیره اطلاعات</span></button>
        <button class="btn btn--ghost" type="button" id="account-clear">${icon('trash')}<span>پاک کردن از این دستگاه</span></button>
      </div>
      <p class="form-msg" id="account-msg" role="status"></p>
    </form>
    <div class="account__side">
      <div class="card-form">
        <h2>${icon('cart')}<span>سفارش‌های من</span></h2>
        <ul class="order-list" id="order-list"></ul>
        <div class="account__empty" id="order-empty">
          <p class="muted">هنوز سفارشی ثبت نکرده‌اید.</p>
          <a class="btn btn--primary btn--sm" href="/products">${icon('sofa')}<span>دیدن محصولات</span></a>
        </div>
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
