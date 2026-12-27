/** Small shared helpers for server-side rendering. */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for safe insertion into HTML (content and attributes). */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ESC[ch]);
}

const faNumber = new Intl.NumberFormat('fa-IR');

/** 68500000 → «۶۸٬۵۰۰٬۰۰۰ تومان» */
export function formatPrice(value, currency = 'تومان') {
  if (!Number(value)) return 'استعلام قیمت';
  return `${faNumber.format(Math.round(Number(value) || 0))} ${currency}`;
}

/** Convert Latin digits in a string to Persian digits. */
export function faDigits(value) {
  return String(value ?? '').replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

/** Phone number for tel: links (keeps + and digits only). */
export function telHref(phone) {
  return 'tel:' + String(phone || '').replace(/[^\d+]/g, '');
}

/** Serialize data for a <script type="application/ld+json"> or inline JSON without breaking out of the tag. */
export function safeJson(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function discountPercent(price, oldPrice) {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round((1 - price / oldPrice) * 100);
}
