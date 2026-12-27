/**
 * /account — "Sign in with Google" (server session) + shipping details + order history with status.
 * Not signed in: details and orders stay in this browser (localStorage) like before.
 */
import { escapeHtml, faNum } from './lib/catalog.js';
import { profile as localProfile, saveProfile as saveLocal, clearProfile, orders as localOrders } from './lib/account-store.js';

const $ = id => document.getElementById(id);
const form = $('account-form'), msg = $('account-msg'), list = $('order-list'), empty = $('order-empty');
const T = s => (window.smrI18n ? window.smrI18n.t(s) : s);
const en = () => document.documentElement.classList.contains('lang-en');
const KEYS = ['name', 'phone', 'city', 'postalCode', 'address'];
let me = { user: null, profile: null, orders: [], googleClientId: null };

const say = (text, cls = '') => { msg.textContent = T(text); msg.className = 'form-msg' + (cls ? ' ' + cls : ''); };
const post = (url, body) => fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'x-smr': '1' }, body: JSON.stringify(body || {}) })
  .then(async r => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

function fill() {
  const p = me.user ? (me.profile || {}) : localProfile();
  for (const k of KEYS) if (form.elements[k]) form.elements[k].value = p[k] || '';
  if (me.user && !form.elements.name.value) form.elements.name.value = me.user.name || '';
}

function head() {
  const u = me.user;
  const name = u ? (me.profile?.name || u.name || '') : (localProfile().name || '');
  $('acc-hello').textContent = name ? T('سلام') + '، ' + name.split(' ')[0] : T('سلام، خوش آمدید');
  $('acc-sub').textContent = u ? (u.email || me.phone || '') : T('برای پیگیری سفارش‌ها و ذخیره نشانی روی همه دستگاه‌ها، با گوگل وارد شوید.');
  $('acc-sub').dir = u ? 'ltr' : '';
  $('acc-avatar').innerHTML = u?.picture ? `<img src="${escapeHtml(u.picture)}" alt="" referrerpolicy="no-referrer" width="56" height="56">` : $('acc-avatar').innerHTML;
  $('acc-logout').hidden = !u;
  $('acc-login').hidden = !!u;
  $('account-clear').hidden = !!u;
}

function renderOrders() {
  const o = me.user ? me.orders : localOrders();
  empty.hidden = o.length > 0;
  const st = $('acc-stats');
  st.hidden = !o.length;
  $('st-orders').textContent = faNum(o.length);
  $('st-open').textContent = faNum(o.filter(x => !['done', 'canceled'].includes(x.status || 'pending')).length);
  $('st-total').textContent = faNum(o.filter(x => x.status !== 'canceled').reduce((s, x) => s + (Number(x.total) || 0), 0));
  list.innerHTML = o.map(x => {
    const items = (x.items || []).map(i => `<li>${escapeHtml(T(i.name))}${i.color ? ` · ${escapeHtml(T(i.color))}` : ''} × ${faNum(i.qty)}</li>`).join('');
    const status = x.status ? `<span class="chip chip--${escapeHtml(x.status)}">${escapeHtml(T(x.statusLabel || ''))}</span>` : '';
    return `<li class="order">
    <div><strong dir="ltr">${escapeHtml(x.id)}</strong>${status}<span class="muted">${escapeHtml(new Date(x.date).toLocaleDateString(en() ? 'en-GB' : 'fa-IR'))}</span></div>
    <div><span>${faNum(x.count)} ${T('کالا')}</span><b>${x.total ? faNum(x.total) + ' ' + T('تومان') : 'استعلام قیمت'}</b></div>
    ${items ? `<ul class="order__items">${items}</ul>` : ''}
  </li>`;
  }).join('');
}

function render() { head(); fill(); renderOrders(); }

/* از تسویه‌حساب آمده: بعد از ورود برگرد همان‌جا */
const toCheckout = new URLSearchParams(location.search).get('next') === 'checkout';
function backToCheckout() {
  if (!toCheckout) return false;
  if (me.user) { location.replace('/checkout'); return true; }
  say('برای ثبت سفارش وارد شوید. سبد خرید شما محفوظ است.');
  return false;
}

function googleNote(text) { const n = $('g-note'); n.textContent = T(text); n.hidden = !text; }

/* ورود با کد پیامکی (فقط وقتی سرور otpEnabled بدهد) */
const otp = $('otp-form');
let codeSent = false;
const otpSay = (text, cls = '') => { const m = $('o-msg'); m.textContent = T(text); m.className = 'form-msg' + (cls ? ' ' + cls : ''); };
function otpStep(sent) {
  codeSent = sent;
  $('o-code-field').hidden = !sent;
  $('o-again').hidden = !sent;
  $('o-phone').readOnly = sent;
  $('o-submit').textContent = T(sent ? 'ورود' : 'دریافت کد');
  $('o-code').value = '';
}
if (otp) {
  $('o-again').addEventListener('click', () => { otpStep(false); otpSay(''); });
  otp.addEventListener('submit', async e => {
    e.preventDefault();
    const phone = $('o-phone').value.trim();
    $('o-submit').disabled = true;
    const r = await post(codeSent ? '/api/auth/otp/verify' : '/api/auth/otp/send', { phone, code: $('o-code').value }).catch(() => null);
    $('o-submit').disabled = false;
    if (!r || !r.ok) return otpSay(r?.data?.error || 'ارتباط برقرار نشد. دوباره تلاش کنید.', 'is-error');
    if (!codeSent) { otpStep(true); $('o-code').focus(); return otpSay('کد برای شما پیامک شد.', 'is-success'); }
    me = r.data;
    otpStep(false); otpSay('');
    if (backToCheckout()) return;
    render();
    say('با موفقیت وارد شدید.', 'is-success');
  });
}

function setupGoogle() {
  if (otp) otp.hidden = !me.otpEnabled;
  if (me.user) return;
  if (!me.googleClientId) { if (!me.otpEnabled) googleNote('ورود با گوگل به‌زودی فعال می‌شود. فعلاً اطلاعات شما روی همین دستگاه ذخیره می‌شود.'); return; }
  const start = () => {
    try {
      window.google.accounts.id.initialize({ client_id: me.googleClientId, callback: onCredential, ux_mode: 'popup', context: 'signin' });
      window.google.accounts.id.renderButton($('g-btn'), { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: en() ? 'en' : 'fa', width: 280 });
      googleNote('');
    } catch { googleNote('بارگذاری ورود با گوگل ناموفق بود؛ اگر در ایران هستید ممکن است به فیلترشکن نیاز باشد.'); }
  };
  if (window.google?.accounts?.id) return start();
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = start;
  s.onerror = () => googleNote('بارگذاری ورود با گوگل ناموفق بود؛ اگر در ایران هستید ممکن است به فیلترشکن نیاز باشد.');
  document.head.appendChild(s);
}

async function onCredential(resp) {
  googleNote('در حال ورود…');
  const r = await post('/api/auth/google', { credential: resp.credential }).catch(() => null);
  if (!r || !r.ok) { googleNote(r?.data?.error || 'ورود ناموفق بود. لطفاً دوباره تلاش کنید.'); return; }
  me = r.data;
  // First sign-in: carry over details typed on this device.
  if (!me.profile) {
    const lp = localProfile();
    if (Object.keys(lp).length) { const s = await post('/api/me/profile', lp).catch(() => null); if (s?.ok) me.profile = s.data.profile; }
  }
  if (backToCheckout()) return;
  render();
  say('با موفقیت وارد شدید.', 'is-success');
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  form.querySelectorAll('.field__error').forEach(el => { el.textContent = ''; });
  const data = Object.fromEntries(new FormData(form));
  if (!me.user) {
    saveLocal(data); head();
    return say('اطلاعات ذخیره شد؛ در تسویه‌حساب خودکار پر می‌شود.', 'is-success');
  }
  const r = await post('/api/me/profile', data).catch(() => null);
  if (!r) return say('ارتباط برقرار نشد. دوباره تلاش کنید.', 'is-error');
  if (r.status === 401) { me.user = null; render(); setupGoogle(); return say(r.data.error, 'is-error'); }
  if (!r.ok) {
    for (const [k, v] of Object.entries(r.data.errors || {})) { const el = form.querySelector(`[data-error-for="${k}"]`); if (el) el.textContent = T(v); }
    return say(r.data.error || 'ذخیره نشد.', 'is-error');
  }
  me.profile = r.data.profile;
  saveLocal(me.profile);
  head(); fill();
  say('اطلاعات ذخیره شد؛ در تسویه‌حساب خودکار پر می‌شود.', 'is-success');
});

$('account-clear').addEventListener('click', () => {
  clearProfile(); render();
  say('اطلاعات از این دستگاه پاک شد.');
});

$('acc-logout').addEventListener('click', async () => {
  await post('/api/auth/logout').catch(() => null);
  try { window.google?.accounts?.id?.disableAutoSelect(); } catch { /* ignore */ }
  me = { ...me, user: null, profile: null, orders: [] };
  render(); setupGoogle();
  say('از حساب خارج شدید.');
});

render();
fetch('/api/me', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).then(d => {
  if (d) me = d;
  if (backToCheckout()) return;
  render(); setupGoogle();
}).catch(() => setupGoogle());
