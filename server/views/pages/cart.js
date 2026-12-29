/** Cart and checkout pages. Their contents are rendered in the browser from localStorage (see public/js/cart-page.js). */
import { breadcrumbSchema } from '../../lib/seo.js';
import { layout } from '../layout.js';
import { pageHead } from '../partials.js';
import { icon } from '../icons.js';

const summary = (withButton) => `
<aside class="summary" aria-labelledby="summary-title">
  <h2 id="summary-title">خلاصه سفارش</h2>
  <dl>
    <div><dt>جمع کالاها</dt><dd data-sum-subtotal>—</dd></div>
    <div><dt>هزینه ارسال</dt><dd data-sum-shipping>—</dd></div>
    <div class="summary__total"><dt>مبلغ قابل پرداخت</dt><dd data-sum-total>—</dd></div>
  </dl>
  <p class="summary__note" data-sum-note></p>
  ${withButton ? `<a class="btn btn--primary btn--lg btn--block" href="/checkout" data-checkout-btn>${icon('check')}<span>ادامه و تسویه‌حساب</span></a>` : ''}
</aside>`;

export function cartPage() {
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'سبد خرید', path: '/cart' }];
  const content = `
${pageHead({ title: '<strong>سبد</strong> خرید', crumbs })}
<section class="container cart" aria-label="سبد خرید" data-cart-page>
  <div class="cart__items">
    <ul class="cart-list" id="cart-list" aria-live="polite"></ul>
    <div class="empty" id="cart-empty" hidden>
      <span class="empty__icon">${icon('cart')}</span>
      <h2>سبد خرید شما خالی است</h2>
      <p>محصولات را ببینید یا با دستیار هوشمند، مبل را در خانه خودتان امتحان کنید.</p>
      <div class="empty__actions">
        <a class="btn btn--primary" href="/products">${icon('sofa')}<span>دیدن محصولات</span></a>
        <a class="btn btn--ghost" href="/assistant">${icon('sparkles')}<span>دستیار هوشمند</span></a>
      </div>
    </div>
  </div>
  ${summary(true)}
</section>`;
  return layout({
    title: 'سبد خرید',
    description: 'سبد خرید شما در گالری سامیران؛ بررسی محصولات، تعداد و مبلغ نهایی پیش از تسویه‌حساب.',
    path: '/cart',
    nav: 'cart',
    noindex: true,
    content,
    scripts: ['/js/cart-page.js'],
    jsonLd: [breadcrumbSchema(crumbs)],
  });
}

export function checkoutPage() {
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'سبد خرید', path: '/cart' }, { name: 'تسویه‌حساب', path: '/checkout' }];
  const content = `
${pageHead({ title: '<strong>تسویه</strong>‌حساب', lead: 'اطلاعات گیرنده و نشانی ارسال را وارد کنید.', crumbs })}
<section class="container checkout" aria-label="تسویه‌حساب" data-checkout-page>
  <form class="card-form" id="checkout-form" novalidate>
    <h2>اطلاعات گیرنده</h2>
    <div class="form-grid">
      <div class="field">
        <label for="o-name">نام و نام خانوادگی <span aria-hidden="true">*</span></label>
        <input id="o-name" name="name" required minlength="2" maxlength="80" autocomplete="name">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-email">ایمیل (اختیاری)</label>
        <input id="o-email" name="email" type="email" maxlength="254" autocomplete="email" dir="ltr" placeholder="name@example.com">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-phone">شماره موبایل <span aria-hidden="true">*</span></label>
        <input id="o-phone" name="phone" required inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-city">شهر <span aria-hidden="true">*</span></label>
        <input id="o-city" name="city" required minlength="2" maxlength="40" autocomplete="address-level2">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-postal">کد پستی</label>
        <input id="o-postal" name="postalCode" inputmode="numeric" dir="ltr" maxlength="10" placeholder="۱۰ رقم" autocomplete="postal-code">
        <p class="field__error"></p>
      </div>
      <div class="field field--full">
        <label for="o-address">نشانی کامل <span aria-hidden="true">*</span></label>
        <textarea id="o-address" name="address" rows="3" required minlength="10" maxlength="400" autocomplete="street-address"></textarea>
        <p class="field__error"></p>
      </div>
      <div class="field field--full">
        <label for="o-notes">توضیحات سفارش</label>
        <textarea id="o-notes" name="notes" rows="2" maxlength="500" placeholder="مثلاً: طبقه سوم، آسانسور دارد"></textarea>
      </div>
      <fieldset class="field field--full payment-method">
        <legend>روش پرداخت</legend>
        <input type="hidden" name="payment" value="support">
        <strong>هماهنگی پرداخت با پشتیبانی</strong>
        <p>پس از ثبت سفارش، فروشگاه برای تأیید مبلغ و روش پرداخت با شما تماس می‌گیرد. در این مرحله مبلغی از حساب شما کسر نمی‌شود.</p>
      </fieldset>
    </div>
    <button class="btn btn--primary btn--lg btn--block" type="submit" id="checkout-submit">${icon('check')}<span>ثبت سفارش</span></button>
    <p class="form-msg" id="checkout-msg" role="alert"></p>
  </form>
  <div class="checkout__side">
    <ul class="mini-list" id="checkout-items"></ul>
    ${summary(false)}
  </div>
  <div class="success" id="checkout-success" hidden tabindex="-1">
    <span class="success__icon">${icon('check')}</span>
    <h2>سفارش شما ثبت شد</h2>
    <p>شماره سفارش: <strong id="order-id" dir="ltr"></strong></p>
    <p>پشتیبانی برای تأیید مبلغ، پرداخت و ارسال با شما تماس می‌گیرد.</p>
    <a class="btn btn--primary" href="/products">ادامه خرید</a>
  </div>
</section>`;
  return layout({
    title: 'تسویه‌حساب',
    description: 'ثبت اطلاعات ارسال و نهایی کردن سفارش در گالری سامیران.',
    path: '/checkout',
    nav: 'cart',
    noindex: true,
    content,
    scripts: ['/js/checkout.js'],
    jsonLd: [breadcrumbSchema(crumbs)],
  });
}
