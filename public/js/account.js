/** /account — profile and order history kept in this browser (localStorage); no server-side account yet. */
import { escapeHtml, faNum } from './lib/catalog.js';
import { profile, saveProfile, clearProfile, orders } from './lib/account-store.js';

const form = document.getElementById('account-form');
const msg = document.getElementById('account-msg');
const hello = document.getElementById('acc-hello');
const list = document.getElementById('order-list');
const empty = document.getElementById('order-empty');
const T = s => (window.smrI18n ? window.smrI18n.t(s) : s);

function fill() {
  const p = profile();
  for (const k of ['name', 'phone', 'city', 'address']) form.elements[k].value = p[k] || '';
  hello.textContent = p.name ? T('سلام') + '، ' + p.name.split(' ')[0] : T('سلام، خوش آمدید');
}
function renderOrders() {
  const o = orders();
  empty.hidden = o.length > 0;
  list.innerHTML = o.map(x => `<li class="order">
    <div><strong dir="ltr">${escapeHtml(x.id)}</strong><span class="muted">${escapeHtml(new Date(x.date).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'fa-IR'))}</span></div>
    <div><span>${faNum(x.count)} ${T('کالا')}</span><b>${faNum(x.total)} ${T('تومان')}</b></div>
  </li>`).join('');
}
form.addEventListener('submit', e => {
  e.preventDefault();
  saveProfile(Object.fromEntries(new FormData(form)));
  msg.textContent = T('اطلاعات ذخیره شد؛ در تسویه‌حساب خودکار پر می‌شود.');
  msg.className = 'form-msg is-success';
  fill();
});
document.getElementById('account-clear').addEventListener('click', () => {
  clearProfile(); fill(); renderOrders();
  msg.textContent = T('اطلاعات از این دستگاه پاک شد.');
  msg.className = 'form-msg';
});
fill();
renderOrders();
