/** Fills the order summary box (cart and checkout pages). */
import * as cart from './cart.js';
import { formatPrice } from './catalog.js';

export function renderSummary(items, extraNote = '') {
  const t = cart.totals(items);
  const set = (sel, v) => document.querySelectorAll(sel).forEach(el => { el.textContent = v; });
  set('[data-sum-subtotal]', items.length ? formatPrice(t.subtotal) : '—');
  set('[data-sum-shipping]', !items.length || t.shipping === null ? '—' : t.shipping ? formatPrice(t.shipping) : 'رایگان');
  set('[data-sum-total]', items.length ? formatPrice(t.total) : '—');
  let note = '';
  if (t.total === null) note = 'مبلغ سفارش و هزینهٔ ارسال پس از تماس فروشگاه مشخص می‌شود.';
  else if (items.length && t.remainingForFree > 0) note = `با ${formatPrice(t.remainingForFree)} خرید بیشتر، ارسال رایگان می‌شود.`;
  else if (items.length) note = 'ارسال این سفارش رایگان است.';
  set('[data-sum-note]', extraNote || note);
}
