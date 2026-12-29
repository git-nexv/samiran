/** /checkout — validates the form and sends an order for support follow-up to /api/orders. */
import * as cart from './lib/cart.js';
import { escapeHtml, faNum } from './lib/catalog.js';
import { postJson, showFieldErrors, isIranMobile, toLatinDigits } from './lib/ui.js';
import { renderSummary } from './lib/summary.js';
import { profile, saveProfile, addOrder } from './lib/account-store.js';

const form = document.getElementById('checkout-form');
const itemsEl = document.getElementById('checkout-items');
const msg = document.getElementById('checkout-msg');
const submit = document.getElementById('checkout-submit');
const success = document.getElementById('checkout-success');
const side = document.querySelector('.checkout__side');
let done = false;
// سبد در localStorage می‌ماند و بعد از ورود به همین صفحه برمی‌گردیم
const toLogin = () => location.replace('/account?next=checkout');

function render() {
  if (done) return;
  const items = cart.getItems();
  itemsEl.innerHTML = items.map(({ product: p, color, qty }) => `<li>
    <img src="${escapeHtml(p.image)}" alt="" width="56" height="42" loading="lazy">
    <span>${escapeHtml(p.name)}${color ? ` <small class="muted">(${escapeHtml(color)})</small>` : ''}</span>
    <span class="muted">×${faNum(qty)}</span></li>`).join('');
  renderSummary(items);
  if (!items.length) {
    msg.innerHTML = 'سبد خرید شما خالی است. <a href="/products">دیدن محصولات</a>';
    msg.className = 'form-msg is-error';
    submit.disabled = true;
  } else if (items.some(i => !i.product.inStock)) {
    msg.innerHTML = 'یک یا چند کالای سبد ناموجود است. <a href="/cart">ویرایش سبد</a>';
    msg.className = 'form-msg is-error';
    submit.disabled = true;
  } else {
    if (submit.disabled) { msg.textContent = ''; msg.className = 'form-msg'; }
    submit.disabled = false;
  }
}

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'نام را کامل وارد کنید.';
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'ایمیل معتبر نیست.';
  if (!isIranMobile(v.phone)) e.phone = 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).';
  if (v.city.trim().length < 2) e.city = 'شهر را وارد کنید.';
  if (v.address.trim().length < 10) e.address = 'نشانی را کامل‌تر بنویسید.';
  if (v.postalCode && !/^\d{10}$/.test(toLatinDigits(v.postalCode).trim())) e.postalCode = 'کد پستی باید ۱۰ رقم باشد.';
  return e;
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(form));
  const errors = validate(v);
  msg.textContent = '';
  msg.className = 'form-msg';
  if (showFieldErrors(form, errors)) return;

  submit.disabled = true;
  submit.setAttribute('aria-busy', 'true');
  const items = cart.getItems().map(({ slug, color, qty, variant }) => ({ slug, color, qty, variant }));
  const { ok, status, data } = await postJson('/api/orders', { items, customer: v });
  submit.removeAttribute('aria-busy');
  if (status === 401) return toLogin();
  if (!ok) {
    submit.disabled = false;
    if (data.errors) showFieldErrors(form, data.errors);
    msg.textContent = data.error || 'ثبت سفارش ناموفق بود.';
    msg.className = 'form-msg is-error';
    return;
  }
  const t = cart.totals();
  addOrder({ id: data.orderId, date: Date.now(), count: items.reduce((n, i) => n + i.qty, 0), total: t.total });
  saveProfile(v);
  done = true;
  cart.clear();
  form.hidden = true;
  side.hidden = true;
  document.getElementById('order-id').textContent = data.orderId;
  success.hidden = false;
  success.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Clear an error as soon as the user edits that field.
form.addEventListener('input', e => {
  const field = e.target.closest('.field');
  if (e.target.getAttribute('aria-invalid') === 'true') {
    e.target.removeAttribute('aria-invalid');
    const err = field?.querySelector('.field__error');
    if (err) err.textContent = '';
  }
});

document.addEventListener('cart:change', render);
render();

// Prefill from the saved account profile.
for (const [k, val] of Object.entries(profile())) if (form.elements[k] && !form.elements[k].value) form.elements[k].value = val;
// Signed-in customers: prefill from the server profile (overrides nothing the user already typed).
fetch('/api/me', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).then(me => {
  if (me?.loginRequired && !me.user && cart.getItems().length) return toLogin();
  if (me?.user?.email && !form.elements.email.value) form.elements.email.value = me.user.email;
  if (me?.user?.name && !form.elements.name.value && !me.profile?.name) form.elements.name.value = me.user.name;
  for (const [k, val] of Object.entries(me?.profile || {})) if (val && form.elements[k] && !form.elements[k].value) form.elements[k].value = val;
}).catch(() => {});
