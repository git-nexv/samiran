/** /contact — sends the form with fetch (falls back to a normal POST without JS). */
import { postJson, showFieldErrors, isIranMobile } from './lib/ui.js';

const form = document.getElementById('contact-form');
const msg = document.getElementById('contact-msg');

if (form) {
  const btn = form.querySelector('[type=submit]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    const errors = {};
    if (String(v.name).trim().length < 2) errors.name = 'نام را کامل وارد کنید.';
    if (!isIranMobile(v.phone)) errors.phone = 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).';
    if (String(v.message).trim().length < 5) errors.message = 'متن پیام خیلی کوتاه است.';
    msg.textContent = '';
    msg.className = 'form-msg';
    if (showFieldErrors(form, errors)) return;

    btn.disabled = true;
    const { ok, data } = await postJson('/api/contact', v);
    btn.disabled = false;
    if (ok) {
      form.reset();
      msg.textContent = data.message || 'پیام شما دریافت شد.';
      msg.className = 'form-msg is-success';
    } else {
      if (data.errors) showFieldErrors(form, data.errors);
      msg.textContent = data.error || 'ارسال پیام ناموفق بود.';
      msg.className = 'form-msg is-error';
    }
  });
  form.addEventListener('input', e => {
    if (e.target.getAttribute('aria-invalid') === 'true') {
      e.target.removeAttribute('aria-invalid');
      const err = e.target.closest('.field')?.querySelector('.field__error');
      if (err) err.textContent = '';
    }
  });
}
